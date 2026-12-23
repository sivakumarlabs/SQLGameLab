import { DAILY_PUZZLES } from '../../content/daily-puzzles';
import { dayNumber, formatDuration, puzzleForDay, shareText, streak } from './daily';

describe('daily challenge', () => {
  it('numbers days by the local calendar, across daylight saving changes', () => {
    expect(dayNumber(new Date(2026, 11, 23, 0, 0, 1))).toBe(1);
    expect(dayNumber(new Date(2026, 11, 23, 23, 59, 59))).toBe(1);
    expect(dayNumber(new Date(2026, 11, 24))).toBe(2);
    expect(dayNumber(new Date(2027, 11, 23))).toBe(366);
  });

  it('never goes below 1 when the clock is wrong', () => {
    expect(dayNumber(new Date(2020, 0, 1))).toBe(1);
  });

  it('starts the list again after the last puzzle, with a fresh id', () => {
    const first = puzzleForDay(1);
    const again = puzzleForDay(1 + DAILY_PUZZLES.length);
    expect(again.title).toBe(first.title);
    expect(again.id).not.toBe(first.id);
  });

  it('counts a streak that ends today or yesterday', () => {
    expect(streak(new Set([3, 4, 5]), 5)).toBe(3);
    expect(streak(new Set([3, 4]), 5)).toBe(2);
    expect(streak(new Set([2, 3]), 5)).toBe(0);
    expect(streak(new Set([1, 2, 4, 5]), 5)).toBe(2);
  });

  it('formats durations', () => {
    expect(formatDuration(65_000)).toBe('1:05');
    expect(formatDuration(3_729_000)).toBe('1:02:09');
  });

  it('writes a share text without spoilers', () => {
    const text = shareText(
      7,
      { tries: ['error', 'wrong', 'right'], hintsUsed: 1, startedAt: 0, solvedAt: 245_000 },
      'https://sqlgamelab.com/daily',
    );
    expect(text).toBe(
      'SQLGameLab Daily 7\n⬛🟥🟨\n3 tries, 1 hint, 4:05\nhttps://sqlgamelab.com/daily',
    );
  });

  it('keeps the share to one line of squares after many tries', () => {
    const tries = [...Array<'wrong'>(20).fill('wrong'), 'right' as const];
    const text = shareText(1, { tries, hintsUsed: 0, startedAt: 0, solvedAt: 1000 }, 'x');
    expect(text.split('\n')[1]).toBe(`… ${'🟥'.repeat(9)}🟨`);
    expect(text).toContain('21 tries, no hints');
  });
});
