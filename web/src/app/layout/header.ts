import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NAV_ITEMS } from '../core/nav-items';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >Skip to content</a
    >
    <header class="border-b border-slate-200 bg-white">
      <nav
        class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3"
        aria-label="Main"
      >
        <a routerLink="/" class="flex items-center gap-2 text-lg font-bold tracking-tight">
          <span
            aria-hidden="true"
            class="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 font-mono text-sm text-white"
            >&gt;_</span
          >
          SQLGameLab
        </a>

        <button
          type="button"
          class="rounded-md p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          [attr.aria-expanded]="open()"
          aria-controls="main-menu"
          (click)="open.set(!open())"
        >
          <span class="sr-only">Menu</span>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
            <path d="M3 5h14v2H3zM3 9h14v2H3zM3 13h14v2H3z" />
          </svg>
        </button>

        <ul
          id="main-menu"
          class="absolute left-0 right-0 top-14 z-10 flex-col gap-1 border-b border-slate-200 bg-white p-3 md:static md:flex md:flex-row md:border-0 md:p-0"
          [class.flex]="open()"
          [class.hidden]="!open()"
        >
          @for (item of items; track item.path) {
            <li>
              <a
                [routerLink]="item.path"
                routerLinkActive="bg-brand-50 text-brand-700"
                class="block rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                (click)="open.set(false)"
                >{{ item.label }}</a
              >
            </li>
          }
        </ul>
      </nav>
    </header>
  `,
})
export class Header {
  protected readonly items = NAV_ITEMS;
  protected readonly open = signal(false);
}
