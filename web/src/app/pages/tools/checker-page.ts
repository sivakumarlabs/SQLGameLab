import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { POSTGRESQL_EDITOR, SQL_FORMATTER, SQL_SYNTAX_CHECKER, Tool } from '../../content/tools';
import {
  PgParser,
  SyntaxChecker,
  SyntaxOutcome,
  checkSyntax,
} from '../../core/tools/syntax-checker';
import { ToolDraft } from '../../core/tools/tool-draft';
import { SqlEditor } from '../../shared/sql-editor';
import { ToolPage } from '../../shared/tool-page';

/** Has one mistake, the comma before FROM, so visitors see what an error looks like. */
const EXAMPLE = `SELECT name, price,
FROM products
WHERE price > 20
ORDER BY price DESC;`;

@Component({
  selector: 'app-checker-page',
  imports: [SqlEditor, ToolPage],
  template: `
    <app-tool-page [tool]="tool">
      <div class="flex min-h-11 items-center justify-between gap-3">
        <h2 class="text-xl font-extrabold">Your SQL</h2>
        <div class="flex gap-5">
          <button
            type="button"
            class="font-bold text-cobalt hover:underline"
            (click)="sendTo(editor)"
          >
            Run it
          </button>
          <button
            type="button"
            class="font-bold text-cobalt hover:underline"
            (click)="sendTo(formatter)"
          >
            Format it
          </button>
          <button type="button" class="font-bold text-cobalt hover:underline" (click)="sql.set('')">
            Clear
          </button>
        </div>
      </div>
      <app-sql-editor
        class="mt-2 block overflow-hidden rounded-xl bg-ink-950"
        label="SQL to check"
        hint="Paste your PostgreSQL here"
        [value]="sql()"
        [error]="error()"
        (valueChange)="sql.set($event)"
      />

      <div class="mt-4 min-h-24" aria-live="polite">
        @if (failed()) {
          <p class="rounded-lg border-l-4 border-redpen bg-white p-4">
            The checker could not start. Check your connection and reload the page.
          </p>
        } @else if (outcome(); as o) {
          @switch (o.kind) {
            @case ('valid') {
              <p class="rounded-lg border-l-4 border-moss bg-white p-4">
                <strong>No syntax errors.</strong>
                {{ o.statements === 1 ? '1 statement' : o.statements + ' statements' }} checked.
                Table and column names are not checked.
              </p>
            }
            @case ('invalid') {
              <div class="rounded-lg border-l-4 border-redpen bg-white p-4">
                <p>
                  <strong>Line {{ o.line }}, column {{ o.column }}:</strong> {{ o.error.message }}
                </p>
                @if (o.tip) {
                  <p class="mt-1 text-ink-700">{{ o.tip }}</p>
                }
              </div>
            }
            @case ('empty') {
              <p class="p-4 text-ink-500">Paste some SQL to check it.</p>
            }
          }
        } @else {
          <p class="p-4 text-ink-500">Loading the PostgreSQL parser…</p>
        }
      </div>
    </app-tool-page>
  `,
})
export class CheckerPage {
  private readonly checker = inject(SyntaxChecker);
  private readonly draft = inject(ToolDraft);
  private readonly router = inject(Router);

  protected readonly tool = SQL_SYNTAX_CHECKER;
  protected readonly formatter = SQL_FORMATTER;
  protected readonly editor = POSTGRESQL_EDITOR;
  protected readonly sql = signal(this.draft.take() ?? EXAMPLE);
  private readonly parser = signal<PgParser | null>(null);
  private readonly loadFailed = signal(false);

  private readonly checked = computed<SyntaxOutcome | 'crashed' | null>(() => {
    const parser = this.parser();
    if (!parser) return null;
    try {
      return checkSyntax(parser, this.sql());
    } catch {
      return 'crashed';
    }
  });
  protected readonly failed = computed(() => this.loadFailed() || this.checked() === 'crashed');
  protected readonly outcome = computed(() => {
    const c = this.checked();
    return c === 'crashed' ? null : c;
  });
  protected readonly error = computed(() => {
    const o = this.outcome();
    return o?.kind === 'invalid' ? o.error : null;
  });

  constructor() {
    afterNextRender(() => {
      this.checker.load().then(
        (parser) => this.parser.set(parser),
        () => this.loadFailed.set(true),
      );
    });
  }

  protected sendTo(tool: Tool): void {
    this.draft.put(this.sql());
    void this.router.navigate(['/tools', tool.slug]);
  }
}
