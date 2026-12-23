import Papa from 'papaparse';
import { DataColumn, ReadOutcome, detectKind } from './data-table';

/** Reads CSV, or cells pasted from a spreadsheet. The separator is worked out from the text. */
export function readCsv(text: string, hasHeader: boolean): ReadOutcome {
  const { data, errors } = Papa.parse<string[]>(text.replace(/^\uFEFF/, ''), {
    skipEmptyLines: 'greedy',
    delimitersToGuess: [',', '\t', ';', '|'],
  });
  const quote = errors.find((e) => e.type === 'Quotes');
  if (quote) {
    return {
      kind: 'failed',
      message: `There is a quote that isn't closed, or has text right after it, near row ${(quote.row ?? 0) + 1}.`,
    };
  }
  const rows = hasHeader ? data.slice(1) : data;
  if (data.length === 0) return { kind: 'empty' };
  if (rows.length === 0) {
    return { kind: 'failed', message: 'There is only a header row. Add at least one row of data.' };
  }

  const header = hasHeader ? data[0]! : [];
  const width = rows.reduce((max, row) => Math.max(max, row.length), header.length);
  const uneven = data.filter((row) => row.length !== width).length;
  const columns = Array.from({ length: width }, (_, i): DataColumn => {
    const values = rows.map((row) => row[i]?.trim() || null);
    const kind = detectKind(values);
    return {
      name: header[i]?.trim() || `column_${i + 1}`,
      kind,
      // Text keeps its own spaces; other types only match without them.
      values: kind === 'text' ? rows.map((row) => row[i] || null) : values,
    };
  });
  return {
    kind: 'table',
    columns,
    rowCount: rows.length,
    warning: uneven
      ? `${uneven} ${uneven === 1 ? 'row has' : 'rows have'} fewer cells than the widest row. The missing cells become NULL.`
      : null,
  };
}
