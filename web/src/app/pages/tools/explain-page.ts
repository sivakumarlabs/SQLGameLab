import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { EDITOR_DATABASES, EditorDatabase } from '../../content/editor-databases';
import { EXPLAIN_VIEWER } from '../../content/tools';
import { SqlEngine } from '../../core/sql/sql-engine';
import { splitStatements } from '../../core/sql/split-statements';
import {
  PlanError,
  PlanReport,
  PlanStep,
  analyzePlan,
  parsePlan,
} from '../../core/tools/explain-plan';
import { ToolDraft } from '../../core/tools/tool-draft';
import { SqlEditor } from '../../shared/sql-editor';
import { ToolPage } from '../../shared/tool-page';

/**
 * Real PostgreSQL 18 output: a lateral join that scans the whole orders table once per customer.
 * Shows a step that runs many times, which is the most common surprise in a plan.
 */
const EXAMPLE = `Nested Loop  (cost=944.33..187881.20 rows=199 width=26) (actual time=2.591..475.743 rows=199.00 loops=1)
  Buffers: shared hit=63485
  ->  Index Scan using customers_pkey on customers c  (cost=0.28..12.77 rows=199 width=10) (actual time=0.011..0.227 rows=199.00 loops=1)
        Index Cond: (id < 200)
        Index Searches: 1
        Buffers: shared hit=4
  ->  Limit  (cost=944.05..944.05 rows=1 width=16) (actual time=2.386..2.387 rows=1.00 loops=199)
        Buffers: shared hit=63481
        ->  Sort  (cost=944.05..944.07 rows=10 width=16) (actual time=2.385..2.385 rows=1.00 loops=199)
              Sort Key: o.placed DESC
              Sort Method: top-N heapsort  Memory: 25kB
              Buffers: shared hit=63481
              ->  Seq Scan on orders o  (cost=0.00..944.00 rows=10 width=16) (actual time=0.007..2.372 rows=10.00 loops=199)
                    Filter: (customer_id = c.id)
                    Rows Removed by Filter: 49990
                    Buffers: shared hit=63481
Planning:
  Buffers: shared hit=5
Planning Time: 0.284 ms
Execution Time: 475.930 ms`;

type Reading = { ok: true; report: PlanReport } | { ok: false; message: string } | null;

@Component({
  selector: 'app-explain-page',
  imports: [ToolPage, SqlEditor, DecimalPipe],
  templateUrl: './explain-page.html',
})
export class ExplainPage {
  private readonly engine = inject(SqlEngine);
  private readonly draft = inject(ToolDraft);

  protected readonly tool = EXPLAIN_VIEWER;
  protected readonly plan = signal(EXAMPLE);

  protected readonly databases = EDITOR_DATABASES.filter((d) => d.seedSql);
  protected readonly database = signal<EditorDatabase>(this.databases[0]!);
  protected readonly query = signal(this.draft.take() ?? this.databases[0]!.exampleSql);
  protected readonly running = signal(false);
  protected readonly runError = signal<string | null>(null);

  protected readonly reading = computed<Reading>(() => {
    if (!this.plan().trim()) return null;
    try {
      return { ok: true, report: analyzePlan(parsePlan(this.plan())) };
    } catch (e) {
      if (e instanceof PlanError) return { ok: false, message: e.message };
      throw e;
    }
  });

  protected readonly report = computed(() => {
    const r = this.reading();
    return r?.ok ? r.report : null;
  });

  protected readonly warningCount = computed(
    () => this.report()?.steps.reduce((n, s) => n + s.warnings.length, 0) ?? 0,
  );

  protected pickDatabase(id: string): void {
    const db = this.databases.find((d) => d.id === id)!;
    this.database.set(db);
    this.query.set(db.exampleSql);
  }

  /** Runs EXPLAIN ANALYZE on the sample database. Changes are always rolled back. */
  protected async explain(): Promise<void> {
    const statements = splitStatements(this.query());
    if (statements.length !== 1) {
      this.runError.set(
        statements.length
          ? 'Run one statement at a time. EXPLAIN works on a single query.'
          : 'Write a query to explain.',
      );
      return;
    }
    this.running.set(true);
    this.runError.set(null);
    try {
      const loaded = await this.engine.load(this.database().seedSql);
      if (!loaded.ok) {
        this.runError.set(loaded.error.message);
        return;
      }
      // ANALYZE first, so the estimates are realistic. Both are rolled back after the run.
      const outcome = await this.engine.run(`ANALYZE;
EXPLAIN (ANALYZE, BUFFERS) ${statements[0]}`);
      if (!outcome.ok) {
        this.runError.set(outcome.error.message);
        return;
      }
      this.plan.set(outcome.result.rows.map((r) => String(r[0])).join('\n'));
    } finally {
      this.running.set(false);
    }
  }

  /** "Seq Scan" and " on orders o", so the kind of step can be shown in bold. */
  protected splitLabel(step: PlanStep): [string, string] {
    const { type, label } = step.node;
    return label.startsWith(type) ? [type, label.slice(type.length)] : [label, ''];
  }

  /** "0.04 ms", "2.37 ms", "472 ms": enough digits to tell small steps apart. */
  protected ms(value: number): string {
    if (value < 0.01) return '<0.01 ms';
    if (value < 10) return `${value.toFixed(2)} ms`;
    if (value < 100) return `${value.toFixed(1)} ms`;
    return `${Math.round(value).toLocaleString('en-US')} ms`;
  }

  protected percent(share: number): string {
    if (share >= 0.995) return '100%';
    if (share > 0 && share < 0.01) return '<1%';
    return `${Math.round(share * 100)}%`;
  }
}
