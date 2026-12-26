import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { STORY_LEVELS } from '../../content/chapters';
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
  protected readonly started = computed(() =>
    STORY_LEVELS.some((l) => this.progress.isSolved(l.id)),
  );
  /** The first unsolved level of the story, in any chapter. */
  protected readonly nextLevel = computed(
    () => STORY_LEVELS.find((l) => !this.progress.isSolved(l.id)) ?? STORY_LEVELS[0]!,
  );
}
