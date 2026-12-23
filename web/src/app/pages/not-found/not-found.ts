import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="mx-auto max-w-3xl px-4 py-20 text-center">
      <p class="font-mono text-sm text-slate-500">ERROR: relation "this_page" does not exist</p>
      <h1 class="mt-2 text-3xl font-bold tracking-tight">Page not found</h1>
      <a routerLink="/" class="mt-8 inline-block font-medium text-brand-600 hover:underline"
        >Back to home</a
      >
    </section>
  `,
})
export class NotFound {}
