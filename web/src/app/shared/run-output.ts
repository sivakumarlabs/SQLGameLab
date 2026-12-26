import { Component, input } from '@angular/core';
import type { QueryResult, SqlError } from '../core/sql/sql-types';
import { ResultTable } from './result-table';

/** What came back from a run of one or more statements: the error, or each result in order. */
@Component({
  selector: 'app-run-output',
  imports: [ResultTable],
  template: `
    <div aria-live="polite">
      @if (error(); as e) {
        <div class="rounded-xl border-l-4 border-redpen bg-white p-3">
          <p class="font-bold text-redpen">Postgres could not run that.</p>
          <p class="mt-1 font-mono text-sm">{{ e.message }}</p>
          @if (e.hint) {
            <p class="mt-1 text-sm text-ink-700">{{ e.hint }}</p>
          }
        </div>
      } @else if (results().length === 1) {
        <div class="rounded-xl border border-ink-100 bg-white py-3">
          <app-result-table [result]="results()[0]" caption="Query results" />
        </div>
      } @else if (results().length > 1) {
        <p class="text-sm text-ink-700">
          Ran {{ results().length }} statements in {{ results()[0].durationMs }} ms. Each result is
          below, in order.
        </p>
        <ol class="mt-3 space-y-3">
          @for (r of results(); track $index; let i = $index) {
            <li class="rounded-xl border border-ink-100 bg-white py-3">
              <div class="flex items-baseline gap-2 border-b border-ink-100 px-3 pb-2">
                <span class="font-bold text-ink-500">{{ i + 1 }}.</span>
                <code
                  class="block truncate font-mono text-sm text-ink-700"
                  [attr.title]="r.statement ?? null"
                  >{{ r.statement ?? r.command ?? 'Statement ' + (i + 1) }}</code
                >
              </div>
              <app-result-table [result]="r" [caption]="'Result of statement ' + (i + 1)" />
            </li>
          }
        </ol>
      }
    </div>
  `,
})
export class RunOutput {
  readonly results = input.required<QueryResult[]>();
  readonly error = input<SqlError | null>(null);
}
