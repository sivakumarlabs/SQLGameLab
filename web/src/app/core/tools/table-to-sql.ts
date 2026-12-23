import { ColumnKind, DataColumn, isNumberText } from './data-table';

export const SQL_TARGETS = [
  { id: 'postgresql', label: 'PostgreSQL' },
  { id: 'mysql', label: 'MySQL or MariaDB' },
  { id: 'sqlite', label: 'SQLite' },
  { id: 'sqlserver', label: 'SQL Server' },
] as const;

export type SqlTarget = (typeof SQL_TARGETS)[number]['id'];

export interface SqlOptions {
  target: SqlTarget;
  tableName: string;
  createTable: boolean;
  /** Position of the primary key column, or null for none. */
  primaryKey: number | null;
}

/** SQL Server accepts at most 1,000 rows in one INSERT. Smaller groups are also easier to read. */
const ROWS_PER_INSERT = 500;
/** Longer text gets an unlimited type, which cannot be a key in MySQL or SQL Server. */
const MAX_KEY_LENGTH = 255;

export function createTableSql(
  columns: readonly DataColumn[],
  tableName: string,
  target: SqlTarget,
  primaryKey: number | null = null,
): string {
  const names = columnNames(columns);
  const lines = columns.map((column, i) => {
    const key = primaryKey === i ? ' PRIMARY KEY' : '';
    return `  ${quoteName(names[i]!, target)} ${typeName(column, target)}${key}`;
  });
  return `CREATE TABLE ${quoteName(tableName, target)} (\n${lines.join(',\n')}\n);`;
}

export function tableToSql(columns: readonly DataColumn[], options: SqlOptions): string {
  const { target } = options;
  const names = columnNames(columns);
  const tableName = cleanName(options.tableName) || 'my_table';
  const table = quoteName(tableName, target);
  const parts: string[] = [];

  if (options.createTable) {
    parts.push(createTableSql(columns, tableName, target, options.primaryKey));
  }

  const columnList = names.map((name) => quoteName(name, target)).join(', ');
  const rowCount = columns[0]?.values.length ?? 0;
  for (let start = 0; start < rowCount; start += ROWS_PER_INSERT) {
    const rows: string[] = [];
    for (let row = start; row < Math.min(start + ROWS_PER_INSERT, rowCount); row++) {
      rows.push(`  (${columns.map((c) => literal(c.values[row]!, c.kind, target)).join(', ')})`);
    }
    parts.push(`INSERT INTO ${table} (${columnList}) VALUES\n${rows.join(',\n')};`);
  }
  return parts.join('\n\n') + '\n';
}

/** Turns "Order Date" into order_date. Letters from any alphabet are kept. */
export function cleanName(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}_]+/gu, '_')
    .replace(/^_+|_+$/g, '');
  // Databases cap names at about 63 bytes, and a letter can take up to four.
  let short = '';
  for (const letter of cleaned) {
    if (new TextEncoder().encode(short + letter).length > 60) break;
    short += letter;
  }
  return short;
}

/** Clean, unique names in the order of the columns. */
export function columnNames(columns: readonly Pick<DataColumn, 'name'>[]): string[] {
  const used = new Set<string>();
  return columns.map((column, i) => {
    const base = cleanName(column.name) || `column_${i + 1}`;
    let name = base;
    for (let n = 2; used.has(name); n++) name = `${base}_${n}`;
    used.add(name);
    return name;
  });
}

/** Whether every row has its own value, so the column can identify a row. */
export function canBeKey(column: DataColumn): boolean {
  if (column.kind === 'json' || column.kind === 'boolean') return false;
  const seen = new Set<string>();
  for (const value of column.values) {
    // Some databases ignore upper and lower case, or spaces at the end, when comparing keys.
    const compared = value?.trimEnd().toLowerCase();
    if (compared === undefined || compared.length > MAX_KEY_LENGTH || seen.has(compared)) {
      return false;
    }
    seen.add(compared);
  }
  return true;
}

export function quoteName(name: string, target: SqlTarget): string {
  switch (target) {
    case 'mysql':
      return `\`${name}\``;
    case 'sqlserver':
      return `[${name}]`;
    case 'sqlite':
      return `"${name}"`;
    case 'postgresql':
      return /^[a-z_][a-z0-9_]*$/.test(name) && !POSTGRES_RESERVED.has(name) ? name : `"${name}"`;
  }
}

function typeName(column: DataColumn, target: SqlTarget): string {
  const { kind, values } = column;
  switch (target) {
    case 'postgresql':
      return { ...PLAIN_TYPES, decimal: 'numeric', json: 'jsonb' }[kind];
    case 'sqlite':
      return { ...PLAIN_TYPES, bigint: 'integer', boolean: 'integer', decimal: 'numeric' }[
        kind
      ].replace(/^(date|timestamp|timestamptz|json)$/, 'text');
    case 'mysql':
      if (kind === 'decimal') return decimalType(values, 'double');
      if (kind === 'text' || kind === 'timestamptz')
        return sizedText(values, 'varchar', 'longtext');
      return kind === 'timestamp' ? 'datetime(6)' : PLAIN_TYPES[kind];
    case 'sqlserver':
      if (kind === 'decimal') return decimalType(values, 'float');
      if (kind === 'text') return sizedText(values, 'nvarchar', 'nvarchar(max)');
      return {
        ...PLAIN_TYPES,
        boolean: 'bit',
        timestamp: 'datetime2',
        timestamptz: 'datetimeoffset',
        json: 'nvarchar(max)',
      }[kind];
  }
}

const PLAIN_TYPES: Record<ColumnKind, string> = {
  integer: 'integer',
  bigint: 'bigint',
  decimal: 'decimal',
  boolean: 'boolean',
  date: 'date',
  timestamp: 'timestamp',
  timestamptz: 'timestamptz',
  json: 'json',
  text: 'text',
};

function sizedText(values: readonly (string | null)[], sized: string, unlimited: string): string {
  const longest = values.reduce((max, v) => Math.max(max, v?.length ?? 0), 0);
  return longest > MAX_KEY_LENGTH ? unlimited : `${sized}(${longest <= 100 ? 100 : 255})`;
}

/** Room for every value, plus two spare digits before the point. */
function decimalType(values: readonly (string | null)[], approximate: string): string {
  let whole = 1;
  let fraction = 0;
  for (const value of values) {
    if (value === null || !isNumberText(value)) continue;
    if (/e/i.test(value)) return approximate;
    const [w, f = ''] = value.replace('-', '').split('.');
    whole = Math.max(whole, w!.length);
    fraction = Math.max(fraction, f.length);
  }
  if (fraction > 30 || whole + fraction > 38) return approximate;
  return `decimal(${Math.min(38, whole + fraction + 2)}, ${fraction})`;
}

function literal(value: string | null, kind: ColumnKind, target: SqlTarget): string {
  if (value === null) return 'NULL';
  const isNumber = kind === 'integer' || kind === 'bigint' || kind === 'decimal';
  // Anything that does not fit the chosen type stays quoted, so the database reports it.
  if (isNumber && isNumberText(value)) return value;
  if (kind === 'boolean' && /^(true|false)$/i.test(value)) {
    const yes = value.toLowerCase() === 'true';
    if (target === 'sqlite' || target === 'sqlserver') return yes ? '1' : '0';
    return yes ? 'TRUE' : 'FALSE';
  }
  let text = value.replaceAll("'", "''");
  if (target === 'mysql') {
    text = text.replaceAll('\\', '\\\\');
    if (kind === 'timestamp') text = text.replace('T', ' ');
  }
  return target === 'sqlserver' ? `N'${text}'` : `'${text}'`;
}

/** Words PostgreSQL only accepts as a name in quotes. A test compares this with PostgreSQL. */
export const POSTGRES_RESERVED: ReadonlySet<string> = new Set(
  `all analyse analyze and any array as asc asymmetric authorization binary both case cast check
  collate collation column concurrently constraint create cross current_catalog current_date
  current_role current_schema current_time current_timestamp current_user default deferrable desc
  distinct do else end except false fetch for foreign freeze from full grant group having ilike in
  initially inner intersect into is isnull join lateral leading left like limit localtime
  localtimestamp natural not notnull null offset on only or order outer overlaps placing primary
  references returning right select session_user similar some symmetric system_user table
  tablesample then to trailing true union unique user using variadic verbose when where window
  with`.split(/\s+/),
);
