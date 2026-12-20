import { Component, inject, signal } from '@angular/core';
import { CHAPTER_1 } from '../../content/chapter-1';
import { readSchema, toSchemaMap } from '../../core/sql/schema';
import { SqlEngine } from '../../core/sql/sql-engine';
import type { QueryResult, SqlError } from '../../core/sql/sql-types';
import { ResultTable } from '../../shared/result-table';
import { SchemaMap, SqlEditor } from '../../shared/sql-editor';

const FIRST_QUERY = `SELECT name, captain, tonnage
FROM ships
WHERE tonnage < 2000;`;

/** A live PostgreSQL console on the home page: the first query runs with no sign-up. */
@Component({
  selector: 'app-try-it',
  imports: [SqlEditor, ResultTable],
  template: `
    <div
      class="overflow-hidden rounded-2xl bg-ink-950 shadow-[0_24px_60px_-20px_rgba(17,24,51,0.55)]"
    >
      <div class="flex items-center justify-between gap-3 px-4 py-3">
        <p class="font-mono text-sm text-ink-200">
          port_lumen <span class="text-ink-400">· PostgreSQL in your browser</span>
        </p>
        <button
          type="button"
          class="btn bg-highlight text-ink-950 hover:bg-[#ffd633]"
          [disabled]="running()"
          (click)="run()"
        >
          {{ running() ? 'Running' : 'Run' }}
          <kbd class="hidden rounded bg-ink-950/10 px-1.5 font-mono text-xs sm:inline">Ctrl ↵</kbd>
        </button>
      </div>
      <app-sql-editor
        label="Try a SQL query"
        [value]="sql()"
        [schema]="schema()"
        [error]="error()"
        (valueChange)="sql.set($event)"
        (run)="run()"
      />
    </div>
    <div
      class="-mt-3 rounded-b-2xl border border-t-0 border-ink-100 bg-white px-2 pb-3 pt-6"
      aria-live="polite"
    >
      @if (error(); as e) {
        <p class="px-3 text-sm text-redpen"><strong>Postgres says:</strong> {{ e.message }}</p>
      } @else if (result(); as r) {
        <app-result-table [result]="r" caption="Results of your query" />
      } @else {
        <p class="px-3 text-sm text-ink-500">
          {{
            starting()
              ? 'Starting PostgreSQL…'
              : 'Press Run to see which ships could slip under the harbor chain.'
          }}
        </p>
      }
    </div>
  `,
})
export class TryIt {
  private readonly engine = inject(SqlEngine);

  protected readonly sql = signal(FIRST_QUERY);
  protected readonly result = signal<QueryResult | null>(null);
  protected readonly error = signal<SqlError | null>(null);
  protected readonly running = signal(false);
  protected readonly starting = signal(false);
  protected readonly schema = signal<SchemaMap>({});

  protected async run(): Promise<void> {
    this.running.set(true);
    this.starting.set(this.engine.status() !== 'ready');
    try {
      const loaded = await this.engine.load(CHAPTER_1.seedSql);
      if (!loaded.ok) {
        this.error.set(loaded.error);
        return;
      }
      if (Object.keys(this.schema()).length === 0) {
        this.schema.set(toSchemaMap(await readSchema(this.engine)));
      }
      const outcome = await this.engine.run(this.sql());
      this.error.set(outcome.ok ? null : outcome.error);
      this.result.set(outcome.ok ? outcome.result : null);
    } finally {
      this.running.set(false);
      this.starting.set(false);
    }
  }
}
