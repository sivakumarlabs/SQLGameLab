import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { findLevel, nextStoryLevel } from '../../content/chapters';
import { PageMeta, SITE_NAME } from '../../core/page-meta';
import { PageMissing } from '../../shared/page-missing';
import { SqlPuzzle } from '../../shared/sql-puzzle';

@Component({
  selector: 'app-level-page',
  imports: [RouterLink, SqlPuzzle, PageMissing],
  template: `
    @if (found(); as f) {
      <app-sql-puzzle [puzzle]="f.level" [seedSql]="f.chapter.seedSql">
        <nav puzzleTop aria-label="Breadcrumb" class="text-sm text-ink-500">
          <a routerLink="/play" class="font-bold hover:text-ink-900">{{ f.chapter.title }}</a>
          <span aria-hidden="true"> / </span>
          <span>Level {{ f.index + 1 }} of {{ f.chapter.levels.length }}</span>
        </nav>
        <a
          puzzleNext
          [routerLink]="next() ? ['/play', next()!.level.id] : '/play'"
          class="btn bg-ink-900 text-white hover:bg-ink-800"
        >
          @if (next(); as n) {
            {{
              n.chapter === f.chapter
                ? 'Next level: ' + n.level.title
                : 'Next chapter: ' + n.chapter.title
            }}
          } @else {
            Back to the story
          }
        </a>
      </app-sql-puzzle>
    } @else {
      <app-page-missing
        heading="That level does not exist"
        link="/play"
        linkText="See all levels"
      />
    }
  `,
})
export class LevelPage {
  /** From the route, e.g. "c1-03". */
  readonly levelId = input.required<string>();

  protected readonly found = computed(() => findLevel(this.levelId()));
  /** The next level of the story, which may open the next chapter. */
  protected readonly next = computed(() => {
    const level = nextStoryLevel(this.levelId());
    return level ? findLevel(level.id) : null;
  });

  constructor() {
    const meta = inject(PageMeta);
    effect(() => {
      const level = this.found()?.level;
      if (!level) return;
      meta.describe(
        `${level.title}: ${level.concept} | ${SITE_NAME}`,
        `${level.task} A free ${level.concept} puzzle on real PostgreSQL in your browser.`,
      );
    });
  }
}
