import type { PGlite, PGliteOptions } from '@electric-sql/pglite';
import { splitStatements } from './split-statements';
import type { Cell, QueryResult, RunOutcome, SqlError } from './sql-types';

/** The most rows sent back to the UI for one query. */
export const MAX_ROWS = 500;

/** Keep dates, times and timestamps as Postgres text so learners see what Postgres shows. */
const TEXT_TYPES = [1082, 1083, 1114, 1184, 1186, 1266];

export const pgliteParsers: NonNullable<PGliteOptions['parsers']> = Object.fromEntries(
  TEXT_TYPES.map((oid) => [oid, (value: string) => value]),
);

type Db = Pick<PGlite, 'exec'>;
type ImportDb = Pick<PGlite, 'exec' | 'query'>;

const DROP_EVERY_SCHEMA = `
DO $$
DECLARE name text;
BEGIN
  FOR name IN
    SELECT nspname FROM pg_namespace
    WHERE nspname NOT LIKE 'pg\\_%' AND nspname <> 'information_schema'
  LOOP
    EXECUTE format('DROP SCHEMA %I CASCADE', name);
  END LOOP;
END $$;
CREATE SCHEMA public;`;

/** Drops everything the learner or a previous level created, then loads a level's seed SQL. */
export async function resetDatabase(db: Db, seedSql: string): Promise<void> {
  // A transaction, role or setting left behind by earlier SQL would otherwise break the reload.
  await db.exec('ROLLBACK');
  await db.exec('DISCARD ALL');
  await db.exec(DROP_EVERY_SCHEMA);
  if (seedSql.trim()) {
    await db.exec(seedSql);
  }
}

/** Creates a table and fills it from CSV rows. Leaves no table behind when a row is refused. */
export async function importTable(
  db: ImportDb,
  table: string,
  createSql: string,
  rows: Blob,
): Promise<void> {
  // Ends a transaction the visitor left open. A failed one would refuse the new table.
  await db.exec('COMMIT');
  await db.exec(createSql);
  try {
    await db.query(`COPY ${table} FROM '/dev/blob' WITH (FORMAT csv)`, [], { blob: rows });
  } catch (err) {
    await db.exec(`DROP TABLE ${table}`);
    throw err;
  }
}

/**
 * Runs learner SQL and returns a result for every statement, plus the last one on its own.
 * By default it runs inside a transaction that is always rolled back, so a level's data never
 * changes between attempts. With `persist`, changes are kept (used by the schema playground).
 */
export async function runQuery(
  db: Db,
  sql: string,
  maxRows = MAX_ROWS,
  persist = false,
): Promise<RunOutcome> {
  if (!sql.trim()) {
    return { ok: false, error: { message: 'Write a query first, then run it.' } };
  }
  const started = performance.now();
  if (!persist) await db.exec('BEGIN');
  try {
    const raw = await db.exec(sql, { rowMode: 'array' });
    const durationMs = Math.round(performance.now() - started);
    if (raw.length === 0) {
      return { ok: false, error: { message: 'That query did not contain a statement.' } };
    }
    const statements = splitStatements(sql);
    const labelled = raw.length > 1 && statements.length === raw.length;
    const results = raw.map((r, i) => {
      const result = toResult(r, maxRows, durationMs, statements[i]);
      if (labelled) result.statement = statements[i];
      return result;
    });
    return { ok: true, result: results[results.length - 1], results };
  } catch (err) {
    return { ok: false, error: toSqlError(err) };
  } finally {
    if (!persist) await db.exec('ROLLBACK');
  }
}

type ExecResult = Awaited<ReturnType<Db['exec']>>[number] & {
  command?: string;
  rowCount?: number;
};

function toResult(
  r: ExecResult,
  maxRows: number,
  durationMs: number,
  statement: string | undefined,
): QueryResult {
  const allRows = (r.rows as unknown as unknown[][]) ?? [];
  const columns = r.fields.map((f) => f.name);
  const result: QueryResult = {
    columns,
    typeIds: r.fields.map((f) => f.dataTypeID),
    rows: allRows.slice(0, maxRows).map((row) => row.map(toCell)),
    rowCount: allRows.length,
    truncated: allRows.length > maxRows,
    durationMs,
  };
  if (columns.length === 0) {
    result.command = r.command?.toUpperCase() || firstWord(statement);
    if (
      r.command &&
      /^(INSERT|UPDATE|DELETE|MERGE)$/i.test(r.command) &&
      r.rowCount !== undefined
    ) {
      result.affectedRows = r.rowCount;
    }
  }
  return result;
}

function toCell(value: unknown): Cell {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Date) return value.toISOString();
  return JSON.stringify(value);
}

function firstWord(statement: string | undefined): string {
  return statement?.trim().split(/\s+/)[0]?.toUpperCase() || 'OK';
}

export function toSqlError(err: unknown): SqlError {
  if (err && typeof err === 'object' && 'message' in err) {
    const e = err as { message: string; position?: string | number; hint?: string };
    const position = e.position !== undefined ? Number(e.position) : undefined;
    return {
      message: e.message,
      ...(position && !Number.isNaN(position) ? { position } : {}),
      ...(e.hint ? { hint: e.hint } : {}),
    };
  }
  return { message: String(err) };
}
