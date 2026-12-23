import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { POSTGRESQL_EDITOR, SQL_FORMATTER, SQL_SYNTAX_CHECKER, Tool } from '../../content/tools';
import {
  FORMAT_LANGUAGES,
  FormatStyle,
  INDENTS,
  KEYWORD_CASES,
  formatSql,
  parseStyle,
} from '../../core/tools/format-sql';
import { ToolDraft } from '../../core/tools/tool-draft';
import { CopyButton } from '../../shared/copy-button';
import { SqlEditor } from '../../shared/sql-editor';
import { ToolPage } from '../../shared/tool-page';

const STORAGE_KEY = 'sqlgamelab.formatter.v1';

const EXAMPLE = `select c.city, count(*) as orders, sum(o.total) as revenue from orders o join customers c on c.id = o.customer_id where o.placed_on >= '2026-01-01' and o.status <> 'cancelled' group by c.city having count(*) > 5 order by revenue desc limit 10;`;

@Component({
  selector: 'app-formatter-page',
  imports: [CopyButton, SqlEditor, ToolPage],
  templateUrl: './formatter-page.html',
})
export class FormatterPage {
  private readonly draft = inject(ToolDraft);
  private readonly router = inject(Router);

  protected readonly tool = SQL_FORMATTER;
  protected readonly checker = SQL_SYNTAX_CHECKER;
  protected readonly editor = POSTGRESQL_EDITOR;
  protected readonly languages = FORMAT_LANGUAGES;
  protected readonly keywordCases = KEYWORD_CASES;
  protected readonly indents = INDENTS;

  protected readonly style = signal<FormatStyle>(this.readStyle());
  protected readonly input = signal(this.draft.take() ?? EXAMPLE);

  private readonly outcome = computed(() => formatSql(this.input(), this.style()));
  protected readonly output = computed(() => {
    const o = this.outcome();
    return o.ok ? o.sql : '';
  });
  protected readonly error = computed(() => {
    const o = this.outcome();
    return o.ok ? null : o.message;
  });

  protected setStyle(change: Partial<FormatStyle>): void {
    this.style.update((s) => ({ ...s, ...change }));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.style()));
    } catch {
      // Storage can be full or blocked (private mode). The choice then lasts for this visit only.
    }
  }

  protected sendTo(tool: Tool): void {
    this.draft.put(this.output() || this.input());
    void this.router.navigate(['/tools', tool.slug]);
  }

  private readStyle(): FormatStyle {
    try {
      return parseStyle(localStorage.getItem(STORAGE_KEY));
    } catch {
      return parseStyle(null);
    }
  }
}
