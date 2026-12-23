import { ColumnKind, DataColumn, ReadOutcome, detectKind } from './data-table';

export type SheetCell = string | number | boolean | Date | null;

export interface WorkbookSheet {
  name: string;
  rows: SheetCell[][];
}

/** What Excel stores in a cell when its formula failed. */
const FORMULA_ERRORS = new Set([
  '#NULL!',
  '#DIV/0!',
  '#VALUE!',
  '#REF!',
  '#NAME?',
  '#NUM!',
  '#N/A',
  '#SPILL!',
  '#CALC!',
]);

/**
 * Reads every sheet that holds something. Throws with a message for the visitor when it can't.
 * The reader is large, so it is only fetched when a workbook is opened.
 */
export async function readWorkbook(file: Blob, worker = true): Promise<WorkbookSheet[]> {
  const start = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  // Old .xls files and password-protected workbooks share this container format.
  if (start[0] === 0xd0 && start[1] === 0xcf) {
    throw new Error(
      'This is an older .xls file or has a password. In Excel, save it as .xlsx without a password.',
    );
  }
  const { default: readExcelFile } = await import('read-excel-file/browser');
  let sheets: { sheet: string; data: SheetCell[][] }[];
  try {
    sheets = (await readExcelFile(file, { trim: false, worker })) as typeof sheets;
  } catch {
    throw new Error('This workbook could not be read. It may be damaged, or not an .xlsx file.');
  }
  const filled = sheets
    .map(({ sheet, data }) => ({ name: sheet, rows: data }))
    .filter(({ rows }) => rows.some((row) => !isBlank(row)));
  if (filled.length === 0) throw new Error('This workbook has no cells with data in them.');
  return filled;
}

/** Turns the cells of one sheet into typed columns. Blank rows are skipped. */
export function readSheet(rows: readonly SheetCell[][], hasHeader: boolean): ReadOutcome {
  const filled = rows.filter((row) => !isBlank(row));
  if (filled.length === 0) return { kind: 'empty' };
  const body = hasHeader ? filled.slice(1) : filled;
  if (body.length === 0) {
    return { kind: 'failed', message: 'There is only a header row. Add at least one row of data.' };
  }
  const header = hasHeader ? filled[0]! : [];
  const width = filled.reduce((max, row) => Math.max(max, row.length), 0);
  const columns: DataColumn[] = [];
  let failed = 0;
  for (let i = 0; i < width; i++) {
    const cells = body.map((row) => {
      const cell = row[i] ?? null;
      if (typeof cell !== 'string') return cell;
      if (!FORMULA_ERRORS.has(cell)) return cell === '' ? null : cell;
      failed++;
      return null;
    });
    const title = header[i] ?? null;
    // Cells that are only coloured or bordered make empty columns.
    if (title === null && cells.every((cell) => cell === null)) continue;
    const name = title === null ? '' : toText(title).trim();
    columns.push({ name: name || `column_${i + 1}`, ...toValues(cells) });
  }
  return {
    kind: 'table',
    columns,
    rowCount: body.length,
    warning: failed
      ? `${failed} ${failed === 1 ? 'cell holds' : 'cells hold'} a formula error such as #N/A. They become NULL.`
      : null,
  };
}

function toValues(cells: SheetCell[]): { kind: ColumnKind; values: (string | null)[] } {
  const present = cells.filter((cell) => cell !== null);
  const values = cells.map((cell) => (cell === null ? null : toText(cell)));
  const types = new Set(present.map((cell) => (cell instanceof Date ? 'date' : typeof cell)));
  // Numbers typed as text, such as product codes, stay text.
  if (types.size !== 1 || types.has('string')) return { kind: 'text', values };
  if (types.has('date') && values.some((v) => v !== null && v.includes(' '))) {
    const timed = values.map((v) => (v?.length === 10 ? `${v} 00:00:00` : v));
    return { kind: detectKind(timed), values: timed };
  }
  return { kind: detectKind(values), values };
}

function toText(cell: Exclude<SheetCell, null>): string {
  // Excel shows 15 digits. The rest is rounding noise, as in 0.30000000000000004.
  if (typeof cell === 'number') return String(Number(cell.toPrecision(15)));
  if (!(cell instanceof Date)) return String(cell);
  // Times are stored as fractions of a day, so they can be off by a millisecond.
  const iso = new Date(Math.round(cell.getTime() / 1000) * 1000).toISOString();
  const [date, time] = [iso.slice(0, 10), iso.slice(11, 19)];
  // A time with no date is stored on the day before 1900 began.
  if (cell.getUTCFullYear() < 1900) return time;
  return time === '00:00:00' ? date : `${date} ${time}`;
}

function isBlank(row: readonly SheetCell[]): boolean {
  return row.every((cell) => cell === null || cell === undefined || cell === '');
}
