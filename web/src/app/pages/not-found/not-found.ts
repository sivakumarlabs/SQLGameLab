import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="mx-auto max-w-3xl px-4 py-20 text-center">
      <p class="font-mono text-sm text-redpen">ERROR: relation "this_page" does not exist</p>
      <h1 class="mt-2 text-4xl font-extrabold">Page not found</h1>
      <a routerLink="/" class="mt-8 inline-block font-bold text-cobalt underline underline-offset-4"
        >Back to home</a
      >
    </section>
  `,
})
export class NotFound {}
