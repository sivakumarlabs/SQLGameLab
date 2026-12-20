import { Injectable, computed, signal } from '@angular/core';

export interface LevelProgress {
  solved: boolean;
  attempts: number;
  hintsUsed: number;
  /** The learner's last query, restored when they come back. */
  lastSql?: string;
}

const STORAGE_KEY = 'sqlgamelab.progress.v1';

/** Saves progress in this browser only. No account needed. */
@Injectable({ providedIn: 'root' })
export class Progress {
  private readonly state = signal<Record<string, LevelProgress>>(this.read());

  readonly solvedCount = computed(() => Object.values(this.state()).filter((p) => p.solved).length);

  get(levelId: string): LevelProgress {
    return this.state()[levelId] ?? { solved: false, attempts: 0, hintsUsed: 0 };
  }

  isSolved(levelId: string): boolean {
    return this.state()[levelId]?.solved ?? false;
  }

  recordAttempt(levelId: string, sql: string, solved: boolean): void {
    const current = this.get(levelId);
    this.update(levelId, {
      attempts: current.attempts + 1,
      lastSql: sql,
      solved: current.solved || solved,
    });
  }

  recordHint(levelId: string, hintsUsed: number): void {
    this.update(levelId, { hintsUsed: Math.max(this.get(levelId).hintsUsed, hintsUsed) });
  }

  reset(): void {
    this.state.set({});
    this.write();
  }

  private update(levelId: string, patch: Partial<LevelProgress>): void {
    this.state.update((all) => ({ ...all, [levelId]: { ...this.get(levelId), ...patch } }));
    this.write();
  }

  private read(): Record<string, LevelProgress> {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, LevelProgress>;
    } catch {
      return {};
    }
  }

  private write(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state()));
    } catch {
      // Storage can be full or blocked (private mode). Progress then lasts for this visit only.
    }
  }
}
