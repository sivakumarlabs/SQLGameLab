import { Injectable, computed, signal } from '@angular/core';
import { DAILY_PUZZLES } from '../../content/daily-puzzles';
import type { RunVerdict } from '../levels/level';
import type { DailyPuzzle } from './daily-puzzle';

export interface DailyRecord {
  tries: RunVerdict[];
  hintsUsed: number;
  /** Milliseconds since 1970, set when the learner first opens the day's puzzle. */
  startedAt: number;
  solvedAt?: number;
}

const STORAGE_KEY = 'sqlgamelab.daily.v1';
const DAY_MS = 86_400_000;
/** Daily No. 1 is 23 December 2026. */
const FIRST_DAY = Date.UTC(2026, 11, 23);

/** The puzzle number for a date, by the learner's own calendar. Never below 1. */
export function dayNumber(date: Date): number {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.max(1, Math.round((day - FIRST_DAY) / DAY_MS) + 1);
}

/** Everyone gets the same puzzle on the same date, with no server involved. */
export function puzzleForDay(day: number): DailyPuzzle {
  const puzzle = DAILY_PUZZLES[(day - 1) % DAILY_PUZZLES.length]!;
  // The day goes in the id, so a puzzle that comes round again starts fresh.
  return { ...puzzle, id: `daily-${day}` };
}

/** Days solved in a row, ending today, or yesterday while today is still open. */
export function streak(solvedDays: ReadonlySet<number>, today: number): number {
  let day = solvedDays.has(today) ? today : today - 1;
  let length = 0;
  while (solvedDays.has(day)) {
    length++;
    day--;
  }
  return length;
}

/** "4:05", or "1:02:09" from an hour up. */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`;
}

const SQUARE: Record<RunVerdict, string> = { error: '⬛', wrong: '🟥', right: '🟨' };

/** The spoiler-free text a learner can paste anywhere. */
export function shareText(day: number, record: DailyRecord, url: string): string {
  const squares = record.tries.map((t) => SQUARE[t]);
  // Long games keep the last squares, so the share stays one line.
  const grid = squares.length > 10 ? `… ${squares.slice(-10).join('')}` : squares.join('');
  const tries = record.tries.length;
  const hints = record.hintsUsed;
  const parts = [tries === 1 ? '1 try' : `${tries} tries`];
  parts.push(hints === 0 ? 'no hints' : hints === 1 ? '1 hint' : `${hints} hints`);
  if (record.solvedAt) parts.push(formatDuration(record.solvedAt - record.startedAt));
  return `SQLGameLab Daily ${day}\n${grid}\n${parts.join(', ')}\n${url}`;
}

/** Saves daily results in this browser only. */
@Injectable({ providedIn: 'root' })
export class DailyLog {
  private readonly state = signal<Record<string, DailyRecord>>(this.read());

  readonly solvedDays = computed<ReadonlySet<number>>(
    () =>
      new Set(
        Object.entries(this.state())
          .filter(([, r]) => r.solvedAt !== undefined)
          .map(([day]) => Number(day)),
      ),
  );

  get(day: number): DailyRecord | null {
    return this.state()[day] ?? null;
  }

  start(day: number, now = Date.now()): void {
    if (this.get(day)) return;
    this.save(day, { tries: [], hintsUsed: 0, startedAt: now });
  }

  /** Records a run. Runs after the puzzle is solved do not change the result. */
  recordTry(day: number, result: RunVerdict, now = Date.now()): void {
    const record = this.get(day);
    if (!record || record.solvedAt !== undefined) return;
    this.save(day, {
      ...record,
      tries: [...record.tries, result],
      ...(result === 'right' ? { solvedAt: now } : {}),
    });
  }

  recordHint(day: number, hintsUsed: number): void {
    const record = this.get(day);
    if (!record || record.solvedAt !== undefined) return;
    this.save(day, { ...record, hintsUsed: Math.max(record.hintsUsed, hintsUsed) });
  }

  private save(day: number, record: DailyRecord): void {
    this.state.update((all) => ({ ...all, [day]: record }));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state()));
    } catch {
      // Storage can be full or blocked (private mode). Results then last for this visit only.
    }
  }

  private read(): Record<string, DailyRecord> {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, DailyRecord>;
    } catch {
      return {};
    }
  }
}
