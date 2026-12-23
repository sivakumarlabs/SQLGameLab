import {
  Component,
  DestroyRef,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { DatePipe, DOCUMENT, isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DATASETS } from '../../content/datasets';
import {
  DailyLog,
  dayNumber,
  formatDuration,
  puzzleForDay,
  shareText,
  streak,
} from '../../core/daily/daily';
import { SqlPuzzle } from '../../shared/sql-puzzle';

/** Today's puzzle. The date picks it, so it needs no server. */
@Component({
  selector: 'app-daily-page',
  imports: [DatePipe, RouterLink, SqlPuzzle],
  template: `
    @if (inBrowser) {
      <app-sql-puzzle
        [puzzle]="puzzle()"
        [seedSql]="dataset().seedSql"
        (judged)="log.recordTry(day(), $event)"
        (hinted)="log.recordHint(day(), $event)"
      >
        <div puzzleTop class="border-b-2 border-ink-900 pb-3">
          <p class="font-display text-xl font-extrabold">Daily {{ day() }}</p>
          <p class="text-sm text-ink-500">
            {{ today() | date: 'EEEE d MMMM' }}, {{ puzzle().difficulty }}
          </p>
          <p class="mt-2 flex justify-between text-sm text-ink-700">
            <span
              >Time <span class="font-mono tabular-nums">{{ elapsed() }}</span></span
            >
            @if (streakLength(); as n) {
              <span>Streak: {{ n }} {{ n === 1 ? 'day' : 'days' }}</span>
            }
          </p>
        </div>

        <section
          puzzleSolved
          class="rounded-xl border-2 border-ink-900 bg-white p-5"
          aria-labelledby="share-heading"
        >
          <h2 id="share-heading" class="font-display text-xl font-extrabold">Share your result</h2>
          <pre class="mt-2 whitespace-pre-wrap font-sans leading-relaxed">{{ share() }}</pre>
          <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              class="btn bg-cobalt text-white hover:bg-cobalt-dark"
              (click)="copy()"
            >
              Copy result
            </button>
            <span class="text-sm text-ink-700" role="status">{{ copyMessage() }}</span>
          </div>
          <p class="mt-4 text-sm text-ink-500">
            The next puzzle opens at midnight. Until then, try a
            <a routerLink="/practice" class="font-bold text-cobalt hover:underline"
              >practice drill</a
            >.
          </p>
        </section>
      </app-sql-puzzle>
    } @else {
      <section class="mx-auto max-w-3xl px-4 py-12">
        <h1 class="text-4xl font-extrabold">Daily SQL challenge</h1>
        <p class="mt-4 text-lg text-ink-700">
          One new SQL puzzle every day, the same for everyone. Write a query, run it on real
          PostgreSQL in your browser, then share how many tries it took.
        </p>
        <p class="mt-4 text-ink-500">Loading today's puzzle.</p>
      </section>
    }
  `,
})
export class DailyPage {
  protected readonly log = inject(DailyLog);
  private readonly document = inject(DOCUMENT);

  /** False while pages are saved as HTML: the build's date must not pick a visitor's puzzle. */
  protected readonly inBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly today = signal(new Date());
  protected readonly day = computed(() => dayNumber(this.today()));
  protected readonly puzzle = computed(() => puzzleForDay(this.day()));
  protected readonly dataset = computed(() => DATASETS[this.puzzle().dataset]);

  private readonly now = signal(Date.now());
  private readonly record = computed(() => this.log.get(this.day()));
  protected readonly elapsed = computed(() => {
    const record = this.record();
    return record ? formatDuration((record.solvedAt ?? this.now()) - record.startedAt) : '0:00';
  });
  protected readonly streakLength = computed(() => streak(this.log.solvedDays(), this.day()));
  protected readonly share = computed(() => {
    const record = this.record();
    return record ? shareText(this.day(), record, `${this.document.location.origin}/daily`) : '';
  });
  protected readonly copyMessage = signal('');

  constructor() {
    if (!this.inBrowser) return;
    effect(() => {
      const day = this.day();
      untracked(() => {
        this.log.start(day);
        this.copyMessage.set('');
      });
    });

    const timer = setInterval(() => this.now.set(Date.now()), 1000);
    const onVisible = () => this.moveToNewDay();
    this.document.addEventListener('visibilitychange', onVisible);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      this.document.removeEventListener('visibilitychange', onVisible);
    });
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.share());
      this.copyMessage.set('Copied.');
    } catch {
      this.copyMessage.set('Your browser blocked the clipboard. Select the text and copy it.');
    }
  }

  /** A tab left open overnight moves to the new puzzle, unless one is still being worked on. */
  private moveToNewDay(): void {
    if (this.document.hidden || dayNumber(new Date()) === this.day()) return;
    const record = this.record();
    if (!record || record.solvedAt !== undefined || record.tries.length === 0) {
      this.today.set(new Date());
    }
  }
}
