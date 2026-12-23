import { Component, computed, input } from '@angular/core';
import type { RowStatus } from '../core/levels/check-answer';
import type { Cell, QueryResult } from '../core/sql/sql-types';

/** Query results. With a diff, matching rows are highlighted, extra rows struck, missing rows added. */
@Component({
  selector: 'app-result-table',
  host: { class: 'block' },
  template: `
    @let r = result();
    @if (r.columns.length) {
      <div class="overflow-x-auto">
        <table class="w-full border-collapse font-mono text-sm">
          <caption class="sr-only">
            {{
              caption()
            }}
          </caption>
          <thead>
            <tr>
              @if (rowStatus() || missingRows().length) {
                <th scope="col" class="w-8 border-b-2 border-ink-200">
                  <span class="sr-only">Check</span>
                </th>
              }
              @for (col of r.columns; track $index) {
                <th
                  scope="col"
                  class="border-b-2 border-ink-200 px-3 py-2 text-left font-sans font-bold text-ink-700"
                >
                  {{ col }}
                </th>
              }
            </tr>
          </thead>
          <tbody>
            @for (row of r.rows; track $index; let i = $index) {
              @let status = rowStatus()?.[i];
              <tr
                class="border-b border-ink-100"
                [class.bg-highlight]="status === 'match'"
                [class.text-redpen]="status === 'extra'"
              >
                @if (rowStatus() || missingRows().length) {
                  <td class="px-2 text-center" [attr.aria-label]="statusLabel(status)">
                    @if (status === 'match') {
                      <span aria-hidden="true">✓</span>
                    } @else if (status === 'extra') {
                      <span aria-hidden="true">✕</span>
                    }
                  </td>
                }
                @for (cell of row; track $index) {
                  <td
                    class="whitespace-nowrap px-3 py-1.5"
                    [class.line-through]="status === 'extra'"
                  >
                    @if (cell === null) {
                      <span class="italic text-ink-400">NULL</span>
                    } @else {
                      {{ format(cell) }}
                    }
                  </td>
                }
              </tr>
            }
            @for (row of missingRows(); track $index) {
              <tr class="border-b border-dashed border-redpen/50 text-ink-500">
                <td class="px-2 text-center text-redpen" aria-label="Missing row">
                  <span aria-hidden="true">+</span>
                </td>
                @for (cell of row; track $index) {
                  <td class="whitespace-nowrap px-3 py-1.5 italic">
                    {{ cell === null ? 'NULL' : format(cell) }}
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
    @if (r.rows.length === 0 && missingRows().length === 0) {
      <p class="px-3 py-4 text-sm text-ink-500">
        {{ emptyMessage() }}
      </p>
    }
    @if (summary()) {
      <p class="px-3 pt-2 text-xs text-ink-500">
        {{ summary() }}
      </p>
    }
  `,
})
export class ResultTable {
  readonly result = input.required<QueryResult>();
  readonly rowStatus = input<RowStatus[] | null>(null);
  readonly missingRows = input<Cell[][]>([]);
  readonly caption = input('Query results');

  protected readonly summary = computed(() => {
    const r = this.result();
    // One statement out of several: the run's total time is shown once, above the list.
    const time = r.statement ? '' : ` in ${r.durationMs} ms`;
    if (r.command) return r.statement ? '' : `Ran${time}`;
    const rows = `${r.rowCount} ${r.rowCount === 1 ? 'row' : 'rows'}`;
    const shown = r.truncated ? `, first ${r.rows.length} shown` : '';
    return `${rows}${shown}${time}`;
  });

  protected readonly emptyMessage = computed(() => {
    const r = this.result();
    if (!r.command) return 'No rows matched.';
    if (r.affectedRows !== undefined) {
      return `${r.command} ran and changed ${r.affectedRows} ${r.affectedRows === 1 ? 'row' : 'rows'}.`;
    }
    return `${r.command} ran. It returns no rows.`;
  });

  protected format(cell: Cell): string {
    return typeof cell === 'boolean' ? (cell ? 'true' : 'false') : String(cell);
  }

  protected statusLabel(status: RowStatus | undefined): string | null {
    if (status === 'match') return 'Correct row';
    if (status === 'extra') return 'Row that should not be there';
    return null;
  }
}
