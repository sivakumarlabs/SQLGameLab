import Papa from 'papaparse';
import type { Cell, QueryResult } from '../sql/sql-types';

/** PostgreSQL's ids for column types, as reported with each result. */
const NUMBER_TYPES = new Set([20, 21, 23, 26, 700, 701, 1700]);
const JSON_TYPES = new Set([114, 3802]);
const DATE = 1082;
const TIMESTAMP = 1114;

/** The most characters Excel allows in one cell. */
const EXCEL_CELL_LIMIT = 32_767;

export function toCsv(result: QueryResult): string {
  return Papa.unparse({ fields: result.columns, data: result.rows }, { newline: '\n' }) + '\n';
}

/** A list of objects, one per row. Numbers keep every digit PostgreSQL gave. */
export function toJson(result: QueryResult): string {
  const keys = uniqueNames(result.columns).map((name) => JSON.stringify(name));
  const rows = result.rows.map((row) => {
    const fields = row.map((cell, i) => `${keys[i]}: ${jsonValue(cell, result.typeIds?.[i])}`);
    return `  {${fields.join(', ')}}`;
  });
  return rows.length ? `[\n${rows.join(',\n')}\n]\n` : '[]\n';
}

function jsonValue(cell: Cell, type: number | undefined): string {
  if (typeof cell === 'string' && type !== undefined) {
    if (NUMBER_TYPES.has(type) && /^-?\d+(\.\d+)?$/.test(cell)) return cell;
    if (JSON_TYPES.has(type) && /^[[{]/.test(cell)) return cell;
  }
  // NaN and Infinity are numbers in PostgreSQL, but JSON has no way to write them.
  if (typeof cell === 'number' && !Number.isFinite(cell)) return JSON.stringify(String(cell));
  return JSON.stringify(cell);
}

/** An .xlsx workbook with one sheet. Numbers and dates stay real numbers and dates. */
export async function toExcel(result: QueryResult, worker = true): Promise<Blob> {
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  const header = result.columns.map((name) => ({
    value: name.slice(0, EXCEL_CELL_LIMIT),
    type: String,
    fontWeight: 'bold' as const,
  }));
  const rows = result.rows.map((row) => row.map((cell, i) => excelCell(cell, result.typeIds?.[i])));
  return writeExcelFile([header, ...rows], { stickyRowsCount: 1 }, { worker }).toBlob();
}

function excelCell(cell: Cell, type: number | undefined) {
  if (cell === null || cell === '') return null;
  if (typeof cell === 'boolean') return { value: cell, type: Boolean };
  const text = String(cell);
  const isNumber = typeof cell === 'number' || (type !== undefined && NUMBER_TYPES.has(type));
  // Excel keeps 15 digits, so longer numbers stay text rather than change.
  if (isNumber && Number.isFinite(Number(text)) && digits(text) <= 15) {
    return { value: Number(text), type: Number };
  }
  // Excel's calendar is wrong before March 1900, and it has no earlier dates.
  if (type === DATE && /^\d{4}-\d{2}-\d{2}$/.test(text) && text >= '1900-03-01') {
    return { value: new Date(`${text}T00:00:00Z`), type: Date, format: 'yyyy-mm-dd' };
  }
  if (type === TIMESTAMP && /^\d{4}-\d{2}-\d{2} [\d:.]+$/.test(text) && text >= '1900-03-01') {
    const value = new Date(`${text.replace(' ', 'T').slice(0, 23)}Z`);
    return { value, type: Date, format: 'yyyy-mm-dd hh:mm:ss' };
  }
  // Control characters are not allowed in the file and would stop Excel from opening it.
  const safe = text.replace(/[^\P{Cc}\t\n\r]/gu, '').slice(0, EXCEL_CELL_LIMIT);
  return { value: safe, type: String };
}

function digits(text: string): number {
  return text.replace(/e.*$/i, '').replace(/\D/g, '').replace(/^0+/, '').length;
}

/** A join can return two columns with one name, but an object needs a key for each. */
function uniqueNames(names: readonly string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    let unique = name;
    for (let n = 2; used.has(unique); n++) unique = `${name}_${n}`;
    used.add(unique);
    return unique;
  });
}
