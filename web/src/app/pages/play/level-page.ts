import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { findLevel } from '../../content/chapter-1';
import { Verdict, checkAnswer } from '../../core/levels/check-answer';
import { Progress } from '../../core/levels/progress';
import { readSchema, toSchemaMap } from '../../core/sql/schema';
import { SITE_NAME } from '../../core/seo-title-strategy';
import { SqlEngine } from '../../core/sql/sql-engine';
import type { QueryResult, SqlError } from '../../core/sql/sql-types';
import { ResultTable } from '../../shared/result-table';
import { SchemaBrowser, TableInfo } from '../../shared/schema-browser';
import { SqlEditor } from '../../shared/sql-editor';

@Component({
  selector: 'app-level-page',
  imports: [RouterLink, SqlEditor, ResultTable, SchemaBrowser],
  templateUrl: './level-page.html',
})
export class LevelPage {
  /** From the route, e.g. "c1-03". */
  readonly levelId = input.required<string>();

  private readonly engine = inject(SqlEngine);
  private readonly progress = inject(Progress);
  private readonly title = inject(Title);
  private readonly editor = viewChild(SqlEditor);

  protected readonly found = computed(() => findLevel(this.levelId()));
  protected readonly level = computed(() => this.found()?.level ?? null);
  protected readonly chapter = computed(() => this.found()?.chapter ?? null);
  protected readonly index = computed(() => this.found()?.index ?? 0);
  protected readonly nextLevel = computed(() => {
    const f = this.found();
    return f ? (f.chapter.levels[f.index + 1] ?? null) : null;
  });

  protected readonly sql = signal('');
  protected readonly tables = signal<TableInfo[]>([]);
  protected readonly schemaMap = computed(() => toSchemaMap(this.tables()));
  protected readonly result = signal<QueryResult | null>(null);
  protected readonly error = signal<SqlError | null>(null);
  protected readonly verdict = signal<Verdict | null>(null);
  protected readonly hintsShown = signal(0);
  protected readonly running = signal(false);
  protected readonly preparing = signal(true);
  protected readonly solvedBefore = computed(() => {
    const l = this.level();
    return l ? this.progress.isSolved(l.id) : false;
  });

  private expected: QueryResult | null = null;

  constructor() {
    effect(() => {
      const level = this.level();
      if (!level) return;
      untracked(() => this.prepare());
    });
  }

  protected async run(): Promise<void> {
    const level = this.level();
    if (!level || this.running()) return;
    this.running.set(true);
    try {
      const sql = this.sql();
      const outcome = await this.engine.run(sql);
      if (!outcome.ok) {
        this.error.set(outcome.error);
        this.result.set(null);
        this.verdict.set(null);
        this.progress.recordAttempt(level.id, sql, false);
        return;
      }
      this.error.set(null);
      this.result.set(outcome.result);
      const verdict = this.expected
        ? checkAnswer(outcome.result, this.expected, level.ordered)
        : null;
      this.verdict.set(verdict);
      this.progress.recordAttempt(level.id, sql, verdict?.correct ?? false);
    } finally {
      this.running.set(false);
    }
  }

  protected showHint(): void {
    const level = this.level();
    if (!level) return;
    const n = Math.min(this.hintsShown() + 1, level.hints.length);
    this.hintsShown.set(n);
    this.progress.recordHint(level.id, n);
  }

  protected resetSql(): void {
    this.sql.set(this.level()?.starterSql ?? '');
    this.error.set(null);
  }

  protected insert(text: string): void {
    this.editor()?.insert(text);
  }

  private async prepare(): Promise<void> {
    const level = this.level()!;
    const chapter = this.chapter()!;
    this.title.setTitle(`${level.title}: ${level.concept} | ${SITE_NAME}`);
    this.sql.set(this.progress.get(level.id).lastSql ?? level.starterSql);
    this.result.set(null);
    this.error.set(null);
    this.verdict.set(null);
    this.hintsShown.set(0);
    this.expected = null;
    this.preparing.set(true);

    const loaded = await this.engine.load(chapter.seedSql);
    if (!loaded.ok) {
      this.error.set(loaded.error);
      this.preparing.set(false);
      return;
    }
    this.tables.set(await readSchema(this.engine));
    const solution = await this.engine.run(level.solutionSql);
    this.expected = solution.ok ? solution.result : null;
    this.preparing.set(false);
  }
}
