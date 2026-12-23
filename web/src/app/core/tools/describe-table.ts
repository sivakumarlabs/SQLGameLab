import { ColumnKind, DataColumn } from './data-table';
import { columnNames, quoteName } from './table-to-sql';

export interface ColumnSummary {
  /** The name as written in SQL. */
  sql: string;
  /** The same name without quotes. */
  name: string;
  kind: ColumnKind;
  empty: number;
  distinct: number;
  /** Lowest and highest value, for numbers and dates. */
  range: [string, string] | null;
}

export interface TableSummary {
  sql: string;
  name: string;
  rowCount: number;
  columns: ColumnSummary[];
}

export interface StarterQuery {
  label: string;
  sql: string;
}

const NUMBERS: readonly ColumnKind[] = ['integer', 'bigint', 'decimal'];
const DATES: readonly ColumnKind[] = ['date', 'timestamp', 'timestamptz'];
/** Numbers that name something, so adding them up means nothing. */
const LABEL_NUMBER = /(^|_)(id|no|nr|number|code|zip|postcode|phone|year|month|day|lat|lng|lon)$/;
const MAX_GROUPS = 50;

export function describeTable(
  name: string,
  columns: readonly DataColumn[],
  rowCount: number,
): TableSummary {
  const names = columnNames(columns);
  return {
    name,
    sql: quoteName(name, 'postgresql'),
    rowCount,
    columns: columns.map((column, i) => describeColumn(names[i]!, column)),
  };
}

function describeColumn(name: string, { kind, values }: DataColumn): ColumnSummary {
  const seen = new Set<string>();
  let empty = 0;
  for (const value of values) {
    if (value === null) empty++;
    else seen.add(value);
  }
  const order = NUMBERS.includes(kind) ? Number : DATES.includes(kind) ? Date.parse : null;
  let range: ColumnSummary['range'] = null;
  if (order) {
    let [low, high] = [Infinity, -Infinity];
    for (const value of seen) {
      const at = order(value);
      if (!range) range = [value, value];
      if (at < low) [low, range[0]] = [at, value];
      if (at > high) [high, range[1]] = [at, value];
    }
  }
  return {
    name,
    sql: quoteName(name, 'postgresql'),
    kind,
    empty,
    distinct: seen.size,
    range,
  };
}

export function showRows(table: TableSummary): string {
  return `SELECT *\nFROM ${table.sql};`;
}

/** Queries worth running first, written from the columns of one table and its links to others. */
export function starterQueries(table: TableSummary, all: readonly TableSummary[]): StarterQuery[] {
  const { columns, rowCount } = table;
  const queries: StarterQuery[] = [];
  const group = columns.find(
    (c) =>
      (c.kind === 'text' || c.kind === 'boolean') &&
      c.distinct > 1 &&
      c.distinct <= Math.min(MAX_GROUPS, rowCount / 2),
  );
  const amounts = columns.filter(
    (c) => NUMBERS.includes(c.kind) && c.distinct > 1 && !LABEL_NUMBER.test(c.name),
  );
  const amount = amounts.find((c) => c.kind === 'decimal') ?? amounts[0];
  const date = columns.find((c) => DATES.includes(c.kind) && c.distinct > 1);
  const gap = columns.find((c) => c.empty > 0 && c.empty < rowCount);

  if (group) {
    queries.push({
      label: `Count rows by ${group.name}`,
      sql: `SELECT ${group.sql}, count(*) AS row_count\nFROM ${table.sql}\nGROUP BY ${group.sql}\nORDER BY row_count DESC;`,
    });
  }
  if (group && amount) {
    queries.push({
      label: `Total ${amount.name} by ${group.name}`,
      sql: `SELECT ${group.sql}, sum(${amount.sql}) AS total\nFROM ${table.sql}\nGROUP BY ${group.sql}\nORDER BY total DESC NULLS LAST;`,
    });
  }
  if (amount) {
    queries.push({
      label: `Top 10 by ${amount.name}`,
      sql: `SELECT *\nFROM ${table.sql}\nORDER BY ${amount.sql} DESC NULLS LAST\nLIMIT 10;`,
    });
  }
  if (date) {
    queries.push({
      label: `Count rows by month of ${date.name}`,
      sql: `SELECT date_trunc('month', ${date.sql})::date AS month, count(*) AS row_count\nFROM ${table.sql}\nGROUP BY month\nORDER BY month;`,
    });
  }
  if (gap) {
    queries.push({
      label: `Rows with no ${gap.name}`,
      sql: `SELECT *\nFROM ${table.sql}\nWHERE ${gap.sql} IS NULL;`,
    });
  }
  for (const other of all) {
    if (other === table) continue;
    const link = findLink(table, other) ?? findLink(other, table);
    if (!link) continue;
    queries.push({
      label: `Join ${table.name} with ${other.name}`,
      sql: `SELECT *\nFROM ${link.from.sql}\nJOIN ${link.to.sql} ON ${link.to.sql}.${link.key.sql} = ${link.from.sql}.${link.column.sql};`,
    });
  }
  return queries;
}

/** Finds a column in one table that points at a unique column in the other, by their names. */
function findLink(from: TableSummary, to: TableSummary) {
  for (const key of to.columns) {
    if (key.empty > 0 || key.distinct !== to.rowCount) continue;
    const column = from.columns.find(
      (c) =>
        sameFamily(c.kind, key.kind) &&
        (key.name === 'id'
          ? singular(to.name).some((name) => c.name === `${name}_id`)
          : c.name === key.name),
    );
    if (column) return { from, to, key, column };
  }
  return null;
}

function sameFamily(a: ColumnKind, b: ColumnKind): boolean {
  return (a === b && a !== 'json') || (NUMBERS.includes(a) && NUMBERS.includes(b));
}

function singular(name: string): string[] {
  return [name, name.replace(/s$/, ''), name.replace(/es$/, ''), name.replace(/ies$/, 'y')];
}
