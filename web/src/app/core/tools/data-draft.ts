import { Injectable } from '@angular/core';
import type { OpenedTable } from './open-file';

/** Carries a table from a converter to the query page. Held in memory only, never saved. */
@Injectable({ providedIn: 'root' })
export class DataDraft {
  private table: OpenedTable | null = null;

  put(table: OpenedTable): void {
    this.table = table;
  }

  /** Returns the carried table once. */
  take(): OpenedTable | null {
    const table = this.table;
    this.table = null;
    return table;
  }
}
