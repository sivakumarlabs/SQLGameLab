import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DATASETS } from '../../content/datasets';
import { TOPICS, findDrill } from '../../content/drills';
import { PageMeta, SITE_NAME } from '../../core/page-meta';
import { PageMissing } from '../../shared/page-missing';
import { SqlPuzzle } from '../../shared/sql-puzzle';

@Component({
  selector: 'app-drill-page',
  imports: [RouterLink, SqlPuzzle, PageMissing],
  template: `
    @if (found(); as f) {
      <app-sql-puzzle [puzzle]="f.drill" [seedSql]="seedSql" [revealable]="true">
        <nav puzzleTop aria-label="Breadcrumb" class="text-sm text-ink-500">
          <a routerLink="/practice" class="font-bold hover:text-ink-900">Practice</a>
          <span aria-hidden="true"> / </span>
          <a
            routerLink="/practice"
            [queryParams]="{ topic: f.drill.topic }"
            class="font-bold hover:text-ink-900"
            >{{ topicTitle() }}</a
          >
          <span aria-hidden="true"> / </span>
          <span>{{ f.drill.difficulty }}</span>
        </nav>
        <a
          puzzleNext
          [routerLink]="f.next ? ['/practice', f.next.id] : '/practice'"
          class="btn bg-ink-900 text-white hover:bg-ink-800"
        >
          {{ f.next ? 'Next drill: ' + f.next.title : 'Back to all drills' }}
        </a>
      </app-sql-puzzle>
    } @else {
      <app-page-missing
        heading="That drill does not exist"
        link="/practice"
        linkText="See all drills"
      />
    }
  `,
})
export class DrillPage {
  /** From the route, e.g. "p-join-2". */
  readonly drillId = input.required<string>();

  protected readonly seedSql = DATASETS.market.seedSql;
  protected readonly found = computed(() => findDrill(this.drillId()));
  protected readonly topicTitle = computed(
    () => TOPICS.find((t) => t.id === this.found()?.drill.topic)?.title,
  );

  constructor() {
    const meta = inject(PageMeta);
    effect(() => {
      const drill = this.found()?.drill;
      if (!drill) return;
      meta.describe(
        `${drill.title}: ${drill.concept} drill | ${SITE_NAME}`,
        `${drill.task} A free ${drill.difficulty} SQL exercise with hints and row-by-row feedback.`,
      );
    });
  }
}
