import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CHAPTER_1 } from '../../content/chapter-1';
import { Progress } from '../../core/levels/progress';
import { NAV_ITEMS } from '../../core/nav-items';
import { TryIt } from './try-it';

@Component({
  selector: 'app-home',
  imports: [RouterLink, TryIt],
  templateUrl: './home.html',
})
export class Home {
  private readonly progress = inject(Progress);

  protected readonly items = NAV_ITEMS;
  protected readonly chapter = CHAPTER_1;
  protected readonly started = computed(() =>
    this.chapter.levels.some((l) => this.progress.isSolved(l.id)),
  );
  protected readonly nextLevel = computed(
    () => this.chapter.levels.find((l) => !this.progress.isSolved(l.id)) ?? this.chapter.levels[0]!,
  );
}
