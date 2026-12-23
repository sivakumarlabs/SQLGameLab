import { Injectable, signal } from '@angular/core';

export interface QuizScore {
  best: number;
  plays: number;
}

const STORAGE_KEY = 'sqlgamelab.quiz.v1';

/** Keeps the best score per quiz, in this browser only. */
@Injectable({ providedIn: 'root' })
export class QuizScores {
  private readonly state = signal<Record<string, QuizScore>>(this.read());

  get(quizId: string): QuizScore | null {
    return this.state()[quizId] ?? null;
  }

  record(quizId: string, correct: number): void {
    const current = this.get(quizId);
    this.state.update((all) => ({
      ...all,
      [quizId]: {
        best: Math.max(current?.best ?? 0, correct),
        plays: (current?.plays ?? 0) + 1,
      },
    }));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state()));
    } catch {
      // Storage can be full or blocked (private mode). Scores then last for this visit only.
    }
  }

  private read(): Record<string, QuizScore> {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, QuizScore>;
    } catch {
      return {};
    }
  }
}
