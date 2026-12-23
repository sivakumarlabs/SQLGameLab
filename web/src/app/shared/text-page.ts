import { Component, input } from '@angular/core';

/** Layout for reading pages such as About and Privacy: a title band, then plain text. */
@Component({
  selector: 'app-text-page',
  template: `
    <header class="graph-paper border-b border-ink-100">
      <div class="mx-auto max-w-3xl px-4 py-12">
        <h1 class="text-4xl font-extrabold sm:text-5xl">{{ heading() }}</h1>
        <p class="mt-4 text-lg leading-relaxed text-ink-700">{{ intro() }}</p>
        @if (updated()) {
          <p class="mt-4 text-sm text-ink-500">Last updated {{ updated() }}</p>
        }
      </div>
    </header>
    <div class="reading mx-auto max-w-3xl px-4 pb-16 pt-2">
      <ng-content />
    </div>
  `,
})
export class TextPage {
  readonly heading = input.required<string>();
  readonly intro = input.required<string>();
  readonly updated = input<string>();
}
