import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TOOLS, Tool } from '../content/tools';

/** Layout for one tool: heading, the tool itself, then how to use it and common questions. */
@Component({
  selector: 'app-tool-page',
  imports: [RouterLink],
  template: `
    <header class="graph-paper border-b border-ink-100">
      <div class="mx-auto max-w-6xl px-4 py-8">
        <nav aria-label="Breadcrumb" class="text-sm text-ink-500">
          <a routerLink="/tools" class="font-bold hover:text-ink-900">Tools</a>
          <span aria-hidden="true"> / </span>
          <span>{{ tool().name }}</span>
        </nav>
        <h1 class="mt-2 text-4xl font-extrabold">{{ tool().name }}</h1>
        <p class="mt-3 max-w-2xl text-lg leading-relaxed text-ink-700">{{ tool().intro }}</p>
      </div>
    </header>

    <div class="mx-auto max-w-6xl px-4 py-6"><ng-content /></div>

    <div class="border-t border-ink-100 bg-white">
      <div class="mx-auto grid max-w-6xl gap-x-16 px-4 pb-14 pt-2 lg:grid-cols-2">
        <section class="reading">
          <h2>How to use it</h2>
          <ol class="mt-3.5 list-decimal space-y-2 pl-6">
            @for (step of tool().howTo; track step) {
              <li>{{ step }}</li>
            }
          </ol>
          <h2>Learn the SQL behind it</h2>
          <ul>
            @for (item of tool().learn; track item.link) {
              <li>
                <a [routerLink]="item.link">{{ item.text }}</a>
              </li>
            }
          </ul>
          <h2>More tools</h2>
          <ul>
            @for (other of others(); track other.slug) {
              <li>
                <a [routerLink]="['/tools', other.slug]">{{ other.name }}</a>
              </li>
            }
          </ul>
        </section>
        <section class="reading">
          <h2>Common questions</h2>
          @for (item of tool().questions; track item.q) {
            <h3 class="mt-5 text-lg font-bold text-ink-900">{{ item.q }}</h3>
            <p class="!mt-1">{{ item.a }}</p>
          }
        </section>
      </div>
    </div>
  `,
})
export class ToolPage {
  readonly tool = input.required<Tool>();
  protected readonly others = computed(() => TOOLS.filter((t) => t !== this.tool()));
}
