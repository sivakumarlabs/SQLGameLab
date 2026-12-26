import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CHAPTERS, STORY_LEVELS } from '../../content/chapters';
import { Chapter } from '../../core/levels/level';
import { Progress } from '../../core/levels/progress';

/** The whole story: one Continue button, then every chapter with its levels. */
@Component({
  selector: 'app-chapter-map',
  imports: [RouterLink],
  template: `
    <section class="graph-paper border-b border-ink-100">
      <div class="mx-auto max-w-3xl px-4 py-12">
        <p class="font-bold text-ink-500">A SQL mystery in {{ chapters.length }} chapters</p>
        <h1 class="mt-1 text-4xl font-extrabold sm:text-5xl">The Dark Lighthouse</h1>
        <p class="mt-4 text-lg leading-relaxed text-ink-700">
          The great lens of the Port Lumen lighthouse has vanished. Solve the case one query at a
          time, on real PostgreSQL in your browser. Each level adds a clue and one new SQL idea.
        </p>
        <div class="mt-6 flex flex-wrap items-center gap-4">
          <a
            [routerLink]="['/play', next().id]"
            class="btn bg-cobalt text-white hover:bg-cobalt-dark"
          >
            {{
              solved() === 0
                ? 'Start the case'
                : solved() === total
                  ? 'Replay from level 1'
                  : 'Continue: ' + next().title
            }}
          </a>
          <p class="text-ink-700" aria-live="polite">
            <strong>{{ solved() }}</strong> of {{ total }} solved
          </p>
        </div>
        <div class="mt-3 h-2 max-w-sm overflow-hidden rounded-full bg-ink-100" aria-hidden="true">
          <div
            class="h-full bg-highlight transition-[width]"
            [style.width.%]="(solved() / total) * 100"
          ></div>
        </div>
      </div>
    </section>

    @for (chapter of chapters; track chapter.id; let c = $index) {
      <section
        class="mx-auto max-w-3xl px-4 pt-10"
        [attr.aria-labelledby]="'chapter-' + chapter.id"
      >
        <div class="flex flex-wrap items-baseline justify-between gap-x-4">
          <p class="font-bold text-ink-500">Chapter {{ c + 1 }}</p>
          <p class="text-sm text-ink-500">
            {{ solvedIn(chapter) }} of {{ chapter.levels.length }} solved
          </p>
        </div>
        <h2 [id]="'chapter-' + chapter.id" class="mt-1 text-3xl font-extrabold">
          {{ chapter.title }}
        </h2>
        <p class="mt-3 leading-relaxed text-ink-700">{{ chapter.intro }}</p>
        <ol class="mt-5 divide-y divide-ink-100 border-y border-ink-100">
          @for (level of chapter.levels; track level.id; let i = $index) {
            @let done = isSolved(level.id);
            <li>
              <a
                [routerLink]="['/play', level.id]"
                class="group flex items-center gap-4 py-4 hover:bg-white"
                [attr.aria-label]="
                  'Chapter ' +
                  (c + 1) +
                  ', level ' +
                  (i + 1) +
                  ': ' +
                  level.title +
                  (done ? ', solved' : '')
                "
              >
                <span
                  class="grid h-10 w-10 shrink-0 place-items-center rounded-lg font-display text-lg font-extrabold"
                  [class]="
                    done
                      ? 'bg-highlight text-ink-900'
                      : level.id === next().id
                        ? 'bg-cobalt text-white'
                        : 'bg-ink-50 text-ink-500'
                  "
                >
                  {{ done ? '✓' : i + 1 }}
                </span>
                <span class="min-w-0 flex-1">
                  <span
                    class="block font-display text-lg font-bold text-ink-900 group-hover:text-cobalt"
                  >
                    {{ level.title }}
                  </span>
                  <span class="block truncate text-sm text-ink-500">{{ level.task }}</span>
                </span>
                <code
                  class="hidden shrink-0 rounded bg-ink-50 px-2 py-0.5 text-sm text-ink-700 sm:block"
                  >{{ level.concept }}</code
                >
              </a>
            </li>
          }
        </ol>
      </section>
    }
    <p class="mx-auto max-w-3xl px-4 pb-12 pt-6 text-sm text-ink-500">
      The lens is found, and the case is closed. A new case is being written.
    </p>
  `,
})
export class ChapterMap {
  private readonly progress = inject(Progress);
  protected readonly chapters = CHAPTERS;
  protected readonly total = STORY_LEVELS.length;
  protected readonly solved = computed(
    () => STORY_LEVELS.filter((l) => this.progress.isSolved(l.id)).length,
  );
  /** The first unsolved level of the story, so Continue skips what is done. */
  protected readonly next = computed(
    () => STORY_LEVELS.find((l) => !this.progress.isSolved(l.id)) ?? STORY_LEVELS[0]!,
  );

  protected solvedIn(chapter: Chapter): number {
    return chapter.levels.filter((l) => this.progress.isSolved(l.id)).length;
  }

  protected isSolved(id: string): boolean {
    return this.progress.isSolved(id);
  }
}
