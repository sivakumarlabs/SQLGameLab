import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DATASETS } from '../../content/datasets';
import { DRILLS, TOPICS } from '../../content/drills';
import { Progress } from '../../core/levels/progress';

/**
 * All drills by topic at /practice, and one topic's drills at /practice/<topic slug>. The topic
 * comes from the route's data on a topic page, and the difficulty from the query string, so Back
 * and shared links keep them. The old /practice?topic=join links still filter.
 */
@Component({
  selector: 'app-practice-list',
  imports: [RouterLink],
  templateUrl: './practice-list.html',
})
export class PracticeList {
  /** A topic id, from a topic page's route data or the old `?topic=` query parameter. */
  readonly topic = input<string>();
  readonly difficulty = input<string>();

  private readonly progress = inject(Progress);
  private readonly router = inject(Router);

  protected readonly topics = TOPICS;
  protected readonly difficulties = ['easy', 'medium', 'hard'];
  protected readonly dataset = DATASETS.market;

  /** The topic this page is about, or undefined on the page for all topics. */
  protected readonly current = computed(() => TOPICS.find((t) => t.id === this.topic()));
  protected readonly otherTopics = computed(() => TOPICS.filter((t) => t !== this.current()));

  private readonly inScope = computed(() => {
    const topic = this.current();
    return topic ? DRILLS.filter((d) => d.topic === topic.id) : DRILLS;
  });
  protected readonly total = computed(() => this.inScope().length);
  protected readonly solved = computed(
    () => this.inScope().filter((d) => this.progress.isSolved(d.id)).length,
  );
  protected readonly next = computed(() => {
    const drills = this.inScope();
    return drills.find((d) => !this.progress.isSolved(d.id)) ?? drills[0]!;
  });

  protected readonly groups = computed(() =>
    TOPICS.filter((t) => !this.current() || t === this.current())
      .map((topic) => {
        const all = DRILLS.filter((d) => d.topic === topic.id);
        return {
          topic,
          total: all.length,
          solved: all.filter((d) => this.progress.isSolved(d.id)).length,
          drills: all.filter((d) => !this.difficulty() || d.difficulty === this.difficulty()),
        };
      })
      .filter((g) => g.drills.length > 0),
  );

  protected isSolved(id: string): boolean {
    return this.progress.isSolved(id);
  }

  /** Choosing a topic opens its page; the difficulty filter stays in the query string. */
  protected setTopic(id: string): void {
    const topic = TOPICS.find((t) => t.id === id);
    void this.router.navigate(topic ? ['/practice', topic.slug] : ['/practice'], {
      queryParams: { difficulty: this.difficulty() || null },
    });
  }

  protected setDifficulty(value: string): void {
    const topic = this.current();
    void this.router.navigate(topic ? ['/practice', topic.slug] : ['/practice'], {
      queryParams: { difficulty: value || null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
