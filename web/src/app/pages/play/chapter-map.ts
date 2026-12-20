import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CHAPTER_1 } from '../../content/chapter-1';
import { Progress } from '../../core/levels/progress';

@Component({
  selector: 'app-chapter-map',
  imports: [RouterLink],
  template: `
    <section class="graph-paper border-b border-ink-100">
      <div class="mx-auto max-w-3xl px-4 py-12">
        <p class="font-bold text-ink-500">Chapter 1</p>
        <h1 class="mt-1 text-4xl font-extrabold sm:text-5xl">{{ chapter.title }}</h1>
        <p class="mt-4 text-lg leading-relaxed text-ink-700">{{ chapter.intro }}</p>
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
                  : 'Continue'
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

    <section class="mx-auto max-w-3xl px-4 py-10" aria-labelledby="levels-heading">
      <h2 id="levels-heading" class="sr-only">Levels</h2>
      <ol class="divide-y divide-ink-100 border-y border-ink-100">
        @for (level of chapter.levels; track level.id; let i = $index) {
          @let done = isSolved(level.id);
          <li>
            <a
              [routerLink]="['/play', level.id]"
              class="group flex items-center gap-4 py-4 hover:bg-white"
              [attr.aria-label]="'Level ' + (i + 1) + ': ' + level.title + (done ? ', solved' : '')"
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
      <p class="mt-6 text-sm text-ink-500">
        Chapter 2, where tables meet with JOIN, is being written.
      </p>
    </section>
  `,
})
export class ChapterMap {
  private readonly progress = inject(Progress);
  protected readonly chapter = CHAPTER_1;
  protected readonly total = CHAPTER_1.levels.length;
  protected readonly solved = computed(
    () => this.chapter.levels.filter((l) => this.progress.isSolved(l.id)).length,
  );
  protected readonly next = computed(
    () => this.chapter.levels.find((l) => !this.progress.isSolved(l.id)) ?? this.chapter.levels[0]!,
  );

  protected isSolved(id: string): boolean {
    return this.progress.isSolved(id);
  }
}
