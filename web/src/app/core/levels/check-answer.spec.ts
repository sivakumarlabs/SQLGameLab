import type { QueryResult } from '../sql/sql-types';
import { checkAnswer, normalise } from './check-answer';

const result = (columns: string[], rows: QueryResult['rows']): QueryResult => ({
  columns,
  rows,
  rowCount: rows.length,
  truncated: false,
  durationMs: 0,
});

const expected = result(
  ['name', 'tonnage'],
  [
    ['Grey Gull', 1850],
    ['Salt Whisper', 950],
  ],
);

describe('checkAnswer', () => {
  it('accepts the same rows in any order when order does not matter', () => {
    const v = checkAnswer(
      result(
        ['n', 't'],
        [
          ['Salt Whisper', '950'],
          ['Grey Gull', 1850],
        ],
      ),
      expected,
    );
    expect(v.correct).toBe(true);
    expect(v.rowStatus).toEqual(['match', 'match']);
  });

  it('flags wrong order when order matters', () => {
    const v = checkAnswer(
      result(
        ['n', 't'],
        [
          ['Salt Whisper', 950],
          ['Grey Gull', 1850],
        ],
      ),
      expected,
      true,
    );
    expect(v.correct).toBe(false);
    expect(v.message).toContain('wrong order');
  });

  it('reports a column count mismatch with the expected columns', () => {
    const v = checkAnswer(result(['name'], [['Grey Gull'], ['Salt Whisper']]), expected);
    expect(v.correct).toBe(false);
    expect(v.message).toContain('name, tonnage');
  });

  it('marks extra and missing rows', () => {
    const v = checkAnswer(
      result(
        ['n', 't'],
        [
          ['Grey Gull', 1850],
          ['Iron Tern', 7400],
        ],
      ),
      expected,
    );
    expect(v.rowStatus).toEqual(['match', 'extra']);
    expect(v.missingRows).toEqual([['Salt Whisper', 950]]);
    expect(v.message).toBe('Not yet: 1 row that should not be there and 1 row missing.');
  });

  it('explains duplicated rows', () => {
    const v = checkAnswer(
      result(
        ['n', 't'],
        [
          ['Grey Gull', 1850],
          ['Grey Gull', 1850],
          ['Salt Whisper', 950],
        ],
      ),
      expected,
    );
    expect(v.message).toContain('1 duplicate row');
  });

  it('keeps NULL distinct from the text "null"', () => {
    expect(normalise(null)).not.toBe(normalise('null'));
    expect(normalise('5.00')).toBe(normalise(5));
  });
});
