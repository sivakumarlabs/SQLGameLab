import {
  Component,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Verdict, checkAnswer } from '../core/levels/check-answer';
import type { Puzzle, RunVerdict } from '../core/levels/level';
import { Progress } from '../core/levels/progress';
import { readSchema, toSchemaMap } from '../core/sql/schema';
import { SqlEngine } from '../core/sql/sql-engine';
import type { QueryResult, SqlError } from '../core/sql/sql-types';
import { ResultTable } from './result-table';
import { SchemaBrowser, TableInfo } from './schema-browser';
import { SqlEditor } from './sql-editor';

/**
 * The workbench for one puzzle: brief, hints, tables, editor, verdict and results. Used by story
 * levels, drills and the daily challenge. Pages fill three slots:
 * `puzzleTop` above the title, `puzzleNext` inside the success message, and `puzzleSolved` below
 * it, which stays visible on later visits.
 */
@Component({
  selector: 'app-sql-puzzle',
  imports: [SqlEditor, ResultTable, SchemaBrowser],
  templateUrl: './sql-puzzle.html',
})
export class SqlPuzzle {
  readonly puzzle = input.required<Puzzle>();
  readonly seedSql = input.required<string>();
  /** Offer the answer once every hint is open. */
  readonly revealable = input(false);

  /** Emits after each run that could be judged. */
  readonly judged = output<RunVerdict>();
  /** Emits how many hints are open. */
  readonly hinted = output<number>();

  private readonly engine = inject(SqlEngine);
  private readonly progress = inject(Progress);
  private readonly editor = viewChild(SqlEditor);

  protected readonly sql = signal('');
  protected readonly tables = signal<TableInfo[]>([]);
  protected readonly schemaMap = computed(() => toSchemaMap(this.tables()));
  protected readonly result = signal<QueryResult | null>(null);
  protected readonly error = signal<SqlError | null>(null);
  protected readonly verdict = signal<Verdict | null>(null);
  protected readonly hintsShown = signal(0);
  protected readonly running = signal(false);
  protected readonly preparing = signal(true);
  protected readonly solvedBefore = computed(() => this.progress.isSolved(this.puzzle().id));

  private expected: QueryResult | null = null;

  constructor() {
    // Browser only: PostgreSQL must not start while pages are saved as HTML.
    afterRenderEffect(() => {
      const puzzle = this.puzzle();
      const seedSql = this.seedSql();
      untracked(() => this.prepare(puzzle, seedSql));
    });
  }

  protected async run(): Promise<void> {
    if (this.running() || this.preparing()) return;
    const puzzle = this.puzzle();
    const sql = this.sql();
    this.running.set(true);
    try {
      const outcome = await this.engine.run(sql);
      // The learner moved to another puzzle while the query ran.
      if (this.puzzle() !== puzzle) return;
      if (!outcome.ok) {
        this.error.set(outcome.error);
        this.result.set(null);
        this.verdict.set(null);
        if (sql.trim()) this.record(puzzle, sql, 'error');
        return;
      }
      this.error.set(null);
      this.result.set(outcome.result);
      const verdict = this.expected
        ? checkAnswer(outcome.result, this.expected, puzzle.ordered)
        : null;
      this.verdict.set(verdict);
      if (verdict) this.record(puzzle, sql, verdict.correct ? 'right' : 'wrong');
    } finally {
      this.running.set(false);
    }
  }

  protected showHint(): void {
    const puzzle = this.puzzle();
    const n = Math.min(this.hintsShown() + 1, puzzle.hints.length);
    this.hintsShown.set(n);
    this.progress.recordHint(puzzle.id, n);
    this.hinted.emit(n);
  }

  protected revealAnswer(): void {
    this.sql.set(this.puzzle().solutionSql);
    this.error.set(null);
  }

  protected resetSql(): void {
    this.sql.set(this.puzzle().starterSql);
    this.error.set(null);
  }

  protected insert(text: string): void {
    this.editor()?.insert(text);
  }

  private record(puzzle: Puzzle, sql: string, verdict: RunVerdict): void {
    this.progress.recordAttempt(puzzle.id, sql, verdict === 'right');
    this.judged.emit(verdict);
  }

  private async prepare(puzzle: Puzzle, seedSql: string): Promise<void> {
    this.sql.set(this.progress.get(puzzle.id).lastSql ?? puzzle.starterSql);
    this.result.set(null);
    this.error.set(null);
    this.verdict.set(null);
    this.hintsShown.set(0);
    this.expected = null;
    this.preparing.set(true);

    const loaded = await this.engine.load(seedSql);
    const tables = loaded.ok ? await readSchema(this.engine) : [];
    const solution = loaded.ok ? await this.engine.run(puzzle.solutionSql) : null;
    // A newer puzzle has started loading; let it finish the setup instead.
    if (this.puzzle() !== puzzle) return;

    if (!loaded.ok) this.error.set(loaded.error);
    this.tables.set(tables);
    this.expected = solution?.ok ? solution.result : null;
    this.preparing.set(false);
  }
}
