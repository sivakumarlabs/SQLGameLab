/** Column types a file can hold, before they are named for one database. */
export const COLUMN_KINDS = [
  { id: 'integer', label: 'Whole number' },
  { id: 'bigint', label: 'Large whole number' },
  { id: 'decimal', label: 'Decimal number' },
  { id: 'boolean', label: 'True or false' },
  { id: 'date', label: 'Date' },
  { id: 'timestamp', label: 'Date and time' },
  { id: 'timestamptz', label: 'Date and time with zone' },
  { id: 'json', label: 'JSON' },
  { id: 'text', label: 'Text' },
] as const;

export type ColumnKind = (typeof COLUMN_KINDS)[number]['id'];

export interface DataColumn {
  /** The name as written in the file. */
  name: string;
  kind: ColumnKind;
  /** One value per row, as text. Null for a missing value. */
  values: (string | null)[];
}

export type ReadOutcome =
  | { kind: 'empty' }
  | { kind: 'failed'; message: string }
  | { kind: 'table'; columns: DataColumn[]; rowCount: number; warning: string | null };

/** Picks the narrowest type that holds every value. Doubtful values stay text, so nothing is lost. */
export function detectKind(values: readonly (string | null)[]): ColumnKind {
  let found: ColumnKind | null = null;
  for (const value of values) {
    if (value === null) continue;
    const kind = kindOf(value);
    if (found === null || found === kind) found = kind;
    else found = widen(found, kind);
    if (found === 'text') return 'text';
  }
  return found ?? 'text';
}

const NUMBER_ORDER: readonly ColumnKind[] = ['integer', 'bigint', 'decimal'];

function widen(a: ColumnKind, b: ColumnKind): ColumnKind {
  const at = Math.max(NUMBER_ORDER.indexOf(a), NUMBER_ORDER.indexOf(b));
  return NUMBER_ORDER.includes(a) && NUMBER_ORDER.includes(b) ? NUMBER_ORDER[at]! : 'text';
}

export function isNumberText(value: string): boolean {
  // "007" is a code, not a number: storing it as one would drop the zeros.
  return /^-?(0|[1-9]\d*)(\.\d+)?(e[+-]?\d+)?$/i.test(value);
}

function kindOf(value: string): ColumnKind {
  if (/^(true|false)$/i.test(value)) return 'boolean';
  if (isNumberText(value)) {
    // Past 38 digits, databases other than PostgreSQL cannot store the number exactly.
    if (value.replace(/\D/g, '').length > 38) return 'text';
    if (!/^-?\d+$/.test(value)) return 'decimal';
    const n = BigInt(value);
    if (n >= -2147483648n && n <= 2147483647n) return 'integer';
    return n >= -9223372036854775808n && n <= 9223372036854775807n ? 'bigint' : 'decimal';
  }
  const m =
    /^(\d{4}-\d{2}-\d{2})(?:[T ]([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})?)?$/.exec(
      value,
    );
  if (!m || !isRealDate(m[1]!)) return 'text';
  if (!m[2]) return 'date';
  return m[3] ? 'timestamptz' : 'timestamp';
}

function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}
