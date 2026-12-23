import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Placeholder for areas that are planned but not built yet. Reads its text from route data. */
@Component({
  selector: 'app-coming-soon',
  imports: [RouterLink],
  template: `
    <section class="mx-auto max-w-3xl px-4 py-20 text-center">
      <p class="font-bold text-ink-500">Coming soon</p>
      <h1 class="mt-2 text-4xl font-extrabold">{{ heading() }}</h1>
      <p class="mt-4 text-ink-700">{{ description() }}</p>
      <a routerLink="/" class="mt-8 inline-block font-bold text-cobalt underline underline-offset-4"
        >Back to home</a
      >
    </section>
  `,
})
export class ComingSoon {
  /** Bound from route data via withComponentInputBinding. */
  readonly heading = input('');
  readonly description = input('');
}
