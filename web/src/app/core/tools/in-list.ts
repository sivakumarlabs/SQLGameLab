import { isNumberText } from './data-table';

export interface InListOptions {
  column: string;
  /** Quote every value, or only when some value is not a number. */
  alwaysQuote: boolean;
  removeDuplicates: boolean;
  /** Oracle allows 1,000 values in one list. */
  splitForOracle: boolean;
}

export interface InList {
  sql: string;
  count: number;
  duplicates: number;
}

const ORACLE_LIMIT = 1000;

/** One value per line. A single line is split on commas, tabs or semicolons instead. */
export function readValues(text: string): string[] {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  const parts = lines.length === 1 ? lines[0]!.split(/[,;\t]/) : lines;
  return parts
    .map((part) => {
      const value = part.trim().replace(/,$/, '').trim();
      const quoted = /^(['"])(.*)\1$/.exec(value);
      return quoted ? quoted[2]!.replaceAll(quoted[1]! + quoted[1]!, quoted[1]!) : value;
    })
    .filter((value) => value !== '');
}

export function toInList(text: string, options: InListOptions): InList {
  const all = readValues(text);
  const unique = [...new Set(all)];
  const values = options.removeDuplicates ? unique : all;
  const result = { count: values.length, duplicates: all.length - unique.length };
  if (values.length === 0) return { ...result, sql: '' };

  const quote = options.alwaysQuote || !values.every(isNumberText);
  const items = values.map((v) => (quote ? `'${v.replaceAll("'", "''")}'` : v));
  const column = options.column.trim() || 'id';
  const size = options.splitForOracle ? ORACLE_LIMIT : items.length;
  const groups: string[] = [];
  for (let i = 0; i < items.length; i += size) {
    groups.push(`${column} IN (${items.slice(i, i + size).join(', ')})`);
  }
  return { ...result, sql: groups.length > 1 ? `(${groups.join('\n  OR ')})` : groups[0]! };
}
