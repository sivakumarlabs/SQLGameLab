import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NAV_ITEMS } from '../../core/nav-items';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <section class="bg-slate-900 text-white">
      <div class="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-2 md:items-center">
        <div>
          <h1 class="text-4xl font-extrabold tracking-tight sm:text-5xl">Learn SQL by playing.</h1>
          <p class="mt-4 text-lg text-slate-300">
            Story games, drills, quizzes and a schema playground on real PostgreSQL, running right
            in your browser. Free, open source, no sign-up.
          </p>
          <div class="mt-8 flex flex-wrap gap-3">
            <a
              routerLink="/play"
              class="rounded-lg bg-accent-400 px-5 py-3 font-semibold text-slate-900 hover:brightness-95"
              >Play now</a
            >
            <a
              routerLink="/playground"
              class="rounded-lg border border-slate-600 px-5 py-3 font-semibold hover:bg-slate-800"
              >Open the playground</a
            >
          </div>
        </div>
        <pre
          class="overflow-x-auto rounded-xl bg-slate-950 p-5 font-mono text-sm leading-6 text-slate-200 shadow-lg"
          aria-label="Example SQL query"
        ><span class="text-sky-400">SELECT</span> name, alibi
<span class="text-sky-400">FROM</span>   suspects
<span class="text-sky-400">WHERE</span>  seen_at = <span class="text-amber-300">'harbor'</span>
<span class="text-sky-400">ORDER BY</span> name;</pre>
      </div>
    </section>

    <section class="mx-auto max-w-6xl px-4 py-14" aria-labelledby="modes-heading">
      <h2 id="modes-heading" class="text-2xl font-bold tracking-tight">
        Pick how you want to learn
      </h2>
      <ul class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        @for (item of items; track item.path) {
          <li>
            <a
              [routerLink]="'/' + item.path"
              class="block h-full rounded-xl border border-slate-200 bg-white p-5 transition hover:border-brand-500 hover:shadow-sm"
            >
              <h3 class="font-semibold text-slate-900">{{ item.label }}</h3>
              <p class="mt-1 text-sm text-slate-600">{{ item.blurb }}</p>
            </a>
          </li>
        }
      </ul>
    </section>
  `,
})
export class Home {
  protected readonly items = NAV_ITEMS;
}
