import { Injectable } from '@angular/core';

/** Carries SQL from one tool to the next. Held in memory only, never saved or put in the URL. */
@Injectable({ providedIn: 'root' })
export class ToolDraft {
  private sql: string | null = null;

  put(sql: string): void {
    this.sql = sql;
  }

  /** Returns the carried SQL once. */
  take(): string | null {
    const sql = this.sql;
    this.sql = null;
    return sql;
  }
}
