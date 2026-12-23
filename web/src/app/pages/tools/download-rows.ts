import { Component, input, signal } from '@angular/core';
import { saveFile } from '../../core/save-file';
import type { QueryResult } from '../../core/sql/sql-types';
import { toCsv, toExcel, toJson } from '../../core/tools/export-rows';

/** Buttons that save a query result as a file. */
@Component({
  selector: 'app-download-rows',
  template: `
    <div class="flex flex-wrap items-center gap-3">
      <span class="font-bold text-ink-700">Download result</span>
      @for (format of formats; track format) {
        <button
          type="button"
          class="btn border-2 border-ink-200 bg-white py-1.5 hover:bg-ink-50"
          [disabled]="busy()"
          (click)="save(format)"
        >
          {{ format }}
        </button>
      }
    </div>
    @if (failed()) {
      <p class="mt-2 text-redpen" role="alert">The file could not be made. Try fewer rows.</p>
    }
  `,
})
export class DownloadRows {
  readonly result = input.required<QueryResult>();
  protected readonly formats = ['CSV', 'Excel', 'JSON'] as const;
  protected readonly busy = signal(false);
  protected readonly failed = signal(false);

  protected async save(format: 'CSV' | 'Excel' | 'JSON'): Promise<void> {
    this.busy.set(true);
    this.failed.set(false);
    try {
      const result = this.result();
      if (format === 'Excel') saveFile(await toExcel(result), 'result.xlsx');
      else if (format === 'JSON') {
        saveFile(new Blob([toJson(result)], { type: 'application/json' }), 'result.json');
      } else saveFile(new Blob([toCsv(result)], { type: 'text/csv' }), 'result.csv');
    } catch {
      this.failed.set(true);
    } finally {
      this.busy.set(false);
    }
  }
}
