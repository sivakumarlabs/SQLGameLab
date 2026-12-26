import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TOOLS } from '../../content/tools';

@Component({
  selector: 'app-tool-list',
  imports: [RouterLink],
  template: `
    <header class="graph-paper border-b border-ink-100">
      <div class="mx-auto max-w-4xl px-4 py-12">
        <h1 class="text-4xl font-extrabold sm:text-5xl">Free SQL tools</h1>
        <p class="mt-4 max-w-2xl text-lg leading-relaxed text-ink-700">
          Small tools for everyday SQL work. They run in your browser, so your SQL is never
          uploaded. No sign-up.
        </p>
      </div>
    </header>
    <ul class="mx-auto max-w-4xl divide-y divide-ink-100 px-4 py-6">
      @for (tool of tools; track tool.slug) {
        <li class="py-6">
          <h2 class="text-2xl font-extrabold">
            <a
              [routerLink]="['/tools', tool.slug]"
              class="underline decoration-highlight decoration-4 underline-offset-4 hover:text-cobalt"
              >{{ tool.name }}</a
            >
          </h2>
          <p class="mt-2 text-lg text-ink-700">{{ tool.blurb }}</p>
        </li>
      }
    </ul>
  `,
})
export class ToolList {
  protected readonly tools = TOOLS;
}
