import type { Cell, QueryResult } from '../sql/sql-types';

export type RowStatus = 'match' | 'extra';

export interface Verdict {
  correct: boolean;
  /** One plain sentence that says what to fix. */
  message: string;
  /** Status of each row the learner returned, by index. */
  rowStatus: RowStatus[];
  /** Expected rows the learner did not return. */
  missingRows: Cell[][];
}

/** Normalises a value so 5, '5' and '5.00' compare equal, and NULL stays distinct. */
export function normalise(value: Cell): string {
  if (value === null) return '\u0000null';
  if (typeof value === 'boolean') return value ? 't' : 'f';
  const text = String(value).trim();
  if (text !== '' && !Number.isNaN(Number(text))) return String(Number(text));
  return text;
}

const rowKey = (row: Cell[]) => row.map(normalise).join('\u0001');

/**
 * Compares the learner's result to the expected one. Column names are ignored (aliases are fine);
 * column count, values and, when `ordered`, row order must match.
 */
export function checkAnswer(actual: QueryResult, expected: QueryResult, ordered = false): Verdict {
  const expectedCounts = new Map<string, number>();
  for (const row of expected.rows) {
    const key = rowKey(row);
    expectedCounts.set(key, (expectedCounts.get(key) ?? 0) + 1);
  }

  const remaining = new Map(expectedCounts);
  const rowStatus: RowStatus[] = actual.rows.map((row) => {
    const key = rowKey(row);
    const left = remaining.get(key) ?? 0;
    if (left > 0) {
      remaining.set(key, left - 1);
      return 'match';
    }
    return 'extra';
  });

  const missingRows: Cell[][] = [];
  for (const row of expected.rows) {
    const key = rowKey(row);
    const left = remaining.get(key) ?? 0;
    if (left > 0) {
      remaining.set(key, left - 1);
      missingRows.push(row);
    }
  }

  const base = { rowStatus, missingRows };
  const extra = rowStatus.filter((s) => s === 'extra').length;

  if (actual.columns.length !== expected.columns.length) {
    return {
      ...base,
      correct: false,
      message: `Your result has ${plural(actual.columns.length, 'column')}; this task needs ${plural(expected.columns.length, 'column')}: ${expected.columns.join(', ')}.`,
    };
  }

  if (extra === 0 && missingRows.length === 0) {
    if (ordered && !sameOrder(actual.rows, expected.rows)) {
      return {
        ...base,
        correct: false,
        message: 'You have the right rows, but in the wrong order. Check your ORDER BY.',
      };
    }
    return { ...base, correct: true, message: 'Case closed on this one. Your result matches.' };
  }

  const duplicates = actual.rows.filter(
    (row, i) => rowStatus[i] === 'extra' && expectedCounts.has(rowKey(row)),
  ).length;
  if (duplicates > 0 && missingRows.length === 0) {
    return {
      ...base,
      correct: false,
      message: `You have ${plural(duplicates, 'duplicate row')}. Each answer should appear once.`,
    };
  }

  const parts: string[] = [];
  if (extra > 0) parts.push(`${plural(extra, 'row')} that should not be there`);
  if (missingRows.length > 0) parts.push(`${plural(missingRows.length, 'row')} missing`);
  return { ...base, correct: false, message: `Not yet: ${parts.join(' and ')}.` };
}

function sameOrder(a: Cell[][], b: Cell[][]): boolean {
  return a.length === b.length && a.every((row, i) => rowKey(row) === rowKey(b[i]!));
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}
