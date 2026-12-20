import type { PGlite, PGliteOptions } from '@electric-sql/pglite';
import type { Cell, QueryResult, RunOutcome, SqlError } from './sql-types';

/** The most rows sent back to the UI for one query. */
export const MAX_ROWS = 500;

/** Keep dates, times and timestamps as Postgres text so learners see what Postgres shows. */
const TEXT_TYPES = [1082, 1083, 1114, 1184, 1186, 1266];

export const pgliteParsers: NonNullable<PGliteOptions['parsers']> = Object.fromEntries(
  TEXT_TYPES.map((oid) => [oid, (value: string) => value]),
);

type Db = Pick<PGlite, 'exec'>;

/** Drops everything the learner or a previous level created, then loads a level's seed SQL. */
export async function resetDatabase(db: Db, seedSql: string): Promise<void> {
  await db.exec('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
  if (seedSql.trim()) {
    await db.exec(seedSql);
  }
}

/**
 * Runs learner SQL and returns the last statement's result. By default it runs inside a
 * transaction that is always rolled back, so a level's data never changes between attempts.
 * With `persist`, changes are kept (used by the schema playground).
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
    const results = await db.exec(sql, { rowMode: 'array' });
    const durationMs = Math.round(performance.now() - started);
    const last = results.at(-1);
    if (!last) {
      return { ok: false, error: { message: 'That query did not contain a statement.' } };
    }
    const allRows = (last.rows as unknown as unknown[][]) ?? [];
    const columns = last.fields.map((f) => f.name);
    const result: QueryResult = {
      columns,
      rows: allRows.slice(0, maxRows).map((row) => row.map(toCell)),
      rowCount: allRows.length,
      truncated: allRows.length > maxRows,
      durationMs,
    };
    if (columns.length === 0) {
      result.command = commandName(sql);
    }
    return { ok: true, result };
  } catch (err) {
    return { ok: false, error: toSqlError(err) };
  } finally {
    if (!persist) await db.exec('ROLLBACK');
  }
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

function commandName(sql: string): string {
  const statements = sql.split(';').filter((s) => s.trim());
  return statements.at(-1)?.trim().split(/\s+/)[0]?.toUpperCase() ?? 'OK';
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
