import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DATASETS } from '../../content/datasets';
import { DRILLS, TOPICS } from '../../content/drills';
import { Progress } from '../../core/levels/progress';

/** All drills by topic. The filters live in the URL, so Back and shared links keep them. */
@Component({
  selector: 'app-practice-list',
  imports: [RouterLink],
  templateUrl: './practice-list.html',
})
export class PracticeList {
  /** Query parameters, e.g. /practice?topic=join&difficulty=hard. */
  readonly topic = input<string>();
  readonly difficulty = input<string>();

  private readonly progress = inject(Progress);
  private readonly router = inject(Router);

  protected readonly topics = TOPICS;
  protected readonly difficulties = ['easy', 'medium', 'hard'];
  protected readonly dataset = DATASETS.market;
  protected readonly total = DRILLS.length;
  protected readonly solved = computed(
    () => DRILLS.filter((d) => this.progress.isSolved(d.id)).length,
  );
  protected readonly next = computed(
    () => DRILLS.find((d) => !this.progress.isSolved(d.id)) ?? DRILLS[0]!,
  );

  protected readonly groups = computed(() =>
    TOPICS.filter((t) => !this.topic() || t.id === this.topic())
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

  protected setFilter(name: 'topic' | 'difficulty', value: string): void {
    void this.router.navigate(['/practice'], {
      queryParams: { [name]: value || null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
