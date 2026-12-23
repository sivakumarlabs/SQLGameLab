import { DataColumn, ReadOutcome, detectKind } from './data-table';

type Row = Record<string, unknown>;

/** Reads a JSON array of objects, one object, an object that wraps one list, or JSON Lines. */
export function readJson(text: string): ReadOutcome {
  const source = text.replace(/^\uFEFF/, '').trim();
  if (!source) return { kind: 'empty' };

  let data: unknown;
  try {
    data = parse(source);
  } catch (e) {
    const lines = parseLines(source);
    if (!lines) {
      return { kind: 'failed', message: `This is not valid JSON. ${(e as Error).message}` };
    }
    data = lines;
  }

  const rows = toRows(data);
  if (rows.length === 0) {
    return { kind: 'failed', message: 'There are no rows in this JSON. The list is empty.' };
  }
  const names = new Set(rows.flatMap((row) => Object.keys(row)));
  if (names.size === 0) {
    return { kind: 'failed', message: 'The objects in this JSON have no fields.' };
  }
  return {
    kind: 'table',
    columns: [...names].map((name) =>
      toColumn(
        name,
        rows.map((row) => (Object.hasOwn(row, name) ? row[name] : null)),
      ),
    ),
    rowCount: rows.length,
    warning: null,
  };
}

function toRows(data: unknown): Row[] {
  if (Array.isArray(data)) return data.map((item) => (isObject(item) ? item : { value: item }));
  if (!isObject(data)) return [{ value: data }];
  // Many APIs wrap the list, as in {"users": [...]}.
  const lists = Object.values(data).filter((v) => Array.isArray(v) && v.some(isObject));
  return lists.length === 1 ? toRows(lists[0]) : [data];
}

function toColumn(name: string, raw: unknown[]): DataColumn {
  const present = raw.filter((v) => v !== null && v !== undefined);
  if (present.some((v) => typeof v === 'object')) {
    return { name, kind: 'json', values: raw.map((v) => (v == null ? null : stringify(v))) };
  }
  const values = raw.map((v) => (v == null ? null : String(v)));
  const types = new Set(present.map((v) => (typeof v === 'bigint' ? 'number' : typeof v)));
  if (types.size !== 1) return { name, kind: 'text', values };
  const kind = detectKind(values);
  // "42" in quotes was text in the file, so it stays text. Dates are always in quotes.
  const isDate = kind === 'date' || kind === 'timestamp' || kind === 'timestamptz';
  return { name, kind: types.has('string') && !isDate ? 'text' : kind, values };
}

function isObject(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseLines(source: string): unknown[] | null {
  const lines = source.split('\n').filter((line) => line.trim());
  if (lines.length < 2) return null;
  try {
    return lines.map((line) => parse(line));
  } catch {
    return null;
  }
}

/** Like JSON.parse, but keeps whole numbers too large for JavaScript exact where it can. */
function parse(source: string): unknown {
  const reviver = (_key: string, value: unknown, context?: { source?: string }) =>
    typeof value === 'number' &&
    !Number.isSafeInteger(value) &&
    /^-?\d+$/.test(context?.source ?? '')
      ? BigInt(context!.source!)
      : value;
  return JSON.parse(source, reviver);
}

function stringify(value: unknown): string {
  const raw = (JSON as { rawJSON?: (text: string) => unknown }).rawJSON;
  return JSON.stringify(value, (_key, v: unknown) =>
    typeof v === 'bigint' ? (raw ? raw(String(v)) : Number(v)) : v,
  );
}
