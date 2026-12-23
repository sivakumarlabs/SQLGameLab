import { Component, inject, input, linkedSignal, signal } from '@angular/core';
import { SqlEngine } from '../../core/sql/sql-engine';
import type { QueryResult, SqlError } from '../../core/sql/sql-types';
import { ResultTable } from '../../shared/result-table';
import { SqlEditor } from '../../shared/sql-editor';

/** Creates the converted table in PostgreSQL in the browser and lets the visitor query it. */
@Component({
  selector: 'app-try-sql',
  imports: [ResultTable, SqlEditor],
  template: `
    <section aria-labelledby="try-heading">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="try-heading" class="text-xl font-extrabold">Query your data here</h2>
          <p class="text-ink-700">Loads your rows into PostgreSQL inside this browser tab.</p>
        </div>
        <button
          type="button"
          class="btn bg-highlight text-ink-950 hover:bg-[#ffd633]"
          [disabled]="running()"
          (click)="run()"
        >
          {{ running() ? 'Running' : 'Run' }}
        </button>
      </div>
      <app-sql-editor
        class="mt-3 block overflow-hidden rounded-xl bg-ink-950"
        label="Query your data"
        [value]="query()"
        [error]="queryError()"
        (valueChange)="query.set($event)"
        (run)="run()"
      />
      <div class="mt-3" aria-live="polite">
        @if (problem(); as p) {
          <p class="rounded-lg border-l-4 border-redpen bg-white p-4">
            <strong>PostgreSQL says:</strong> {{ p }}
          </p>
        } @else if (result(); as r) {
          <app-result-table class="rounded-xl bg-white pb-3" [result]="r" />
        }
      </div>
    </section>
  `,
})
export class TrySql {
  private readonly engine = inject(SqlEngine);

  readonly setupSql = input.required<string>();
  readonly tableName = input.required<string>();

  protected readonly query = linkedSignal(() => `SELECT *\nFROM ${this.tableName()}\nLIMIT 10;`);
  protected readonly running = signal(false);
  /** Results belong to one version of the data, so they clear when it changes. */
  protected readonly result = linkedSignal<string, QueryResult | null>({
    source: this.setupSql,
    computation: () => null,
  });
  protected readonly problem = linkedSignal<string, string | null>({
    source: this.setupSql,
    computation: () => null,
  });
  /** Underlined in the editor. Errors in the data have no place in the query. */
  protected readonly queryError = linkedSignal<string, SqlError | null>({
    source: this.setupSql,
    computation: () => null,
  });

  protected async run(): Promise<void> {
    if (this.running()) return;
    this.running.set(true);
    const setup = this.setupSql();
    try {
      const loaded = await this.engine.load(setup);
      const outcome = loaded.ok ? await this.engine.run(this.query()) : loaded;
      if (this.setupSql() !== setup) return;
      this.result.set(outcome.ok ? outcome.result : null);
      this.problem.set(outcome.ok ? null : outcome.error.message);
      this.queryError.set(loaded.ok && !outcome.ok ? outcome.error : null);
    } finally {
      this.running.set(false);
    }
  }
}
