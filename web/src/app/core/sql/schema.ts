import type { TableInfo } from '../../shared/schema-browser';
import type { SchemaMap } from '../../shared/sql-editor';
import type { SqlEngine } from './sql-engine';

/**
 * Reads the learner-visible tables and columns from the current database. Pass `persist` where
 * changes are kept, or this would roll back a transaction the visitor has open.
 */
export async function readSchema(engine: SqlEngine, persist = false): Promise<TableInfo[]> {
  const outcome = await engine.run(
    `
    SELECT table_name, column_name, data_type
    FROM information_schema.columns
    WHERE table_schema = 'public'
    ORDER BY table_name, ordinal_position;`,
    persist,
  );
  if (!outcome.ok) return [];
  const tables = new Map<string, TableInfo>();
  for (const [table, column, type] of outcome.result.rows as string[][]) {
    const entry = tables.get(table!) ?? { name: table!, columns: [] };
    entry.columns.push({ name: column!, type: type! });
    tables.set(table!, entry);
  }
  return [...tables.values()];
}

export function toSchemaMap(tables: TableInfo[]): SchemaMap {
  return Object.fromEntries(tables.map((t) => [t.name, t.columns.map((c) => c.name)]));
}
