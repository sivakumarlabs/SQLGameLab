import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Placeholder for areas that are planned but not built yet. Reads its text from route data. */
@Component({
  selector: 'app-coming-soon',
  imports: [RouterLink],
  template: `
    <section class="mx-auto max-w-3xl px-4 py-20 text-center">
      <p class="text-sm font-semibold uppercase tracking-wide text-brand-600">Coming soon</p>
      <h1 class="mt-2 text-3xl font-bold tracking-tight">{{ heading() }}</h1>
      <p class="mt-4 text-slate-600">{{ description() }}</p>
      <a routerLink="/" class="mt-8 inline-block font-medium text-brand-600 hover:underline"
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
