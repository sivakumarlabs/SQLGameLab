import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { SQL_MINIFIER } from '../../content/tools';
import { minifySql } from '../../core/tools/minify-sql';
import { ToolDraft } from '../../core/tools/tool-draft';
import { SqlEditor } from '../../shared/sql-editor';
import { ToolPage } from '../../shared/tool-page';

const EXAMPLE = `-- Customers who spent the most this year
SELECT
  c.name,
  sum(o.total) AS spent  /* in euros */
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE o.placed_on >= '2026-01-01'
  AND o.status <> 'on  hold'
GROUP BY c.name
ORDER BY spent DESC
LIMIT 10;`;

@Component({
  selector: 'app-minifier-page',
  imports: [DecimalPipe, SqlEditor, ToolPage],
  template: `
    <app-tool-page [tool]="tool">
      <label class="flex items-center gap-2 font-bold text-ink-700">
        Database
        <select
          class="rounded-lg border-2 border-ink-200 bg-white px-3 py-2"
          (change)="mysql.set($any($event.target).value === 'mysql')"
        >
          <option value="other">PostgreSQL and others</option>
          <option value="mysql">MySQL or MariaDB</option>
        </select>
      </label>

      <div class="mt-5 grid gap-6 lg:grid-cols-2">
        <section class="min-w-0" aria-labelledby="input-heading">
          <div class="flex min-h-11 items-center justify-between gap-3">
            <h2 id="input-heading" class="text-xl font-extrabold">Your SQL</h2>
            <button
              type="button"
              class="font-bold text-cobalt hover:underline"
              (click)="input.set('')"
            >
              Clear
            </button>
          </div>
          <app-sql-editor
            class="mt-2 block overflow-hidden rounded-xl bg-ink-950"
            label="Your SQL"
            hint="Paste your SQL here"
            [value]="input()"
            (valueChange)="input.set($event)"
          />
        </section>

        <section class="min-w-0" aria-labelledby="output-heading">
          <div class="flex min-h-11 items-center justify-between gap-3">
            <h2 id="output-heading" class="text-xl font-extrabold">Minified</h2>
            <button
              type="button"
              class="btn bg-cobalt py-2 text-white hover:bg-cobalt-dark"
              [disabled]="!output()"
              (click)="copy()"
            >
              Copy
            </button>
          </div>
          <pre
            class="mt-2 min-h-40 whitespace-pre-wrap rounded-xl border-2 border-ink-200 bg-white p-4 font-mono text-[15px] [font-variant-ligatures:none] [overflow-wrap:anywhere]"
            >{{ output() }}</pre>
          <p class="mt-3 text-ink-700">
            {{ input().length | number }} characters down to {{ output().length | number }}
            @if (saved() > 0) {
              <strong>({{ saved() }}% smaller)</strong>
            }
          </p>
          <p class="text-sm text-ink-700" role="status">{{ notice() }}</p>
        </section>
      </div>
    </app-tool-page>
  `,
})
export class MinifierPage {
  protected readonly tool = SQL_MINIFIER;
  protected readonly mysql = signal(false);
  protected readonly input = signal(inject(ToolDraft).take() ?? EXAMPLE);
  protected readonly notice = signal('');

  protected readonly output = computed(() => minifySql(this.input(), { mysql: this.mysql() }));
  protected readonly saved = computed(() =>
    this.input() ? Math.round((1 - this.output().length / this.input().length) * 100) : 0,
  );

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.output());
      this.notice.set('Copied.');
    } catch {
      this.notice.set('Your browser blocked the clipboard. Select the text and copy it.');
    }
    setTimeout(() => this.notice.set(''), 4000);
  }
}
