import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Shown when the id in the URL matches nothing, e.g. /practice/typo. */
@Component({
  selector: 'app-page-missing',
  imports: [RouterLink],
  template: `
    <section class="mx-auto max-w-3xl px-4 py-20 text-center">
      <h1 class="text-3xl font-extrabold">{{ heading() }}</h1>
      <a [routerLink]="link()" class="mt-6 inline-block font-bold text-cobalt hover:underline">{{
        linkText()
      }}</a>
    </section>
  `,
})
export class PageMissing {
  readonly heading = input.required<string>();
  readonly link = input.required<string>();
  readonly linkText = input.required<string>();
}
