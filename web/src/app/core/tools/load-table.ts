import type { SqlEngine } from '../sql/sql-engine';
import type { SqlError } from '../sql/sql-types';
import { DataColumn } from './data-table';
import { createTableSql, quoteName } from './table-to-sql';

/** Creates a table in the browser's PostgreSQL and fills it. Much faster than INSERT statements. */
export async function loadTable(
  engine: Pick<SqlEngine, 'importTable'>,
  name: string,
  columns: readonly DataColumn[],
): Promise<SqlError | null> {
  const table = quoteName(name, 'postgresql');
  const load = (typed: readonly DataColumn[]) =>
    engine.importTable(table, createTableSql(typed, name, 'postgresql'), toCopyRows(columns));
  const error = await load(columns);
  if (!error) return null;
  // A value PostgreSQL won't accept for its type, such as the year 0. As text it always fits.
  return load(columns.map((column) => ({ ...column, kind: 'text' })));
}

/** CSV as PostgreSQL's COPY reads it: nothing for NULL, and everything else in quotes. */
export function toCopyRows(columns: readonly DataColumn[]): Blob {
  const rowCount = columns[0]?.values.length ?? 0;
  const lines: string[] = [];
  for (let row = 0; row < rowCount; row++) {
    lines.push(
      columns
        .map(({ values }) => {
          const value = values[row] ?? null;
          return value === null ? '' : `"${value.replaceAll('"', '""')}"`;
        })
        .join(','),
    );
  }
  return new Blob([lines.join('\n') + '\n']);
}
