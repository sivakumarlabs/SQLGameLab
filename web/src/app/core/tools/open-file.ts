import { DataColumn, ReadOutcome } from './data-table';
import { readCsv } from './read-csv';
import { readSheet, readWorkbook } from './read-excel';
import { readJson } from './read-json';

export const MAX_FILE_MB = 50;
/** File types the picker offers. */
export const DATA_FILES = '.csv,.tsv,.txt,.json,.jsonl,.ndjson,.xlsx,.xlsm';

export interface OpenedTable {
  /** The file's name without its ending, or the sheet's name in a workbook with several. */
  name: string;
  columns: DataColumn[];
  rowCount: number;
  warning: string | null;
}

/** Reads a CSV, JSON or Excel file. Throws with a message for the visitor when it can't. */
export async function openFile(file: File, hasHeader: boolean): Promise<OpenedTable[]> {
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    throw new Error(`This file is over ${MAX_FILE_MB} MB, which is too large for a browser tab.`);
  }
  const name = file.name.replace(/\.[^.]*$/, '');
  if (/\.xls[xmb]?$/i.test(file.name)) {
    const sheets = await readWorkbook(file);
    return sheets.map((sheet) =>
      toTable(sheets.length === 1 ? name : sheet.name, readSheet(sheet.rows, hasHeader)),
    );
  }
  const text = await file.text();
  if (text.includes('\0')) {
    throw new Error('This is not a CSV, JSON or Excel file.');
  }
  const isJson = /\.(json|jsonl|ndjson)$/i.test(file.name);
  return [toTable(name, isJson ? readJson(text) : readCsv(text, hasHeader))];
}

function toTable(name: string, outcome: ReadOutcome): OpenedTable {
  if (outcome.kind === 'empty') throw new Error('This file is empty.');
  if (outcome.kind === 'failed') throw new Error(outcome.message);
  return { name, ...outcome };
}
