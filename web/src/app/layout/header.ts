import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NAV_ITEMS } from '../core/nav-items';
import { LogoMark } from './logo-mark';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, LogoMark],
  template: `
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >Skip to content</a
    >
    <header class="relative border-b border-ink-100 bg-paper/95 backdrop-blur">
      <nav
        class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3"
        aria-label="Main"
      >
        <a
          routerLink="/"
          class="flex items-center gap-2.5 font-display text-xl font-extrabold text-ink-900"
        >
          <app-logo-mark />
          SQLGameLab
        </a>

        <button
          type="button"
          class="rounded-md p-2 text-ink-700 hover:bg-ink-50 md:hidden"
          [attr.aria-expanded]="open()"
          aria-controls="main-menu"
          (click)="open.set(!open())"
        >
          <span class="sr-only">Menu</span>
          <svg width="22" height="22" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
            <path d="M3 5h14v2H3zM3 9h14v2H3zM3 13h14v2H3z" />
          </svg>
        </button>

        <ul
          id="main-menu"
          class="absolute inset-x-0 top-full z-20 flex-col gap-1 border-b border-ink-100 bg-paper p-3 md:static md:flex md:flex-row md:border-0 md:bg-transparent md:p-0"
          [class.flex]="open()"
          [class.hidden]="!open()"
        >
          @for (item of items; track item.path) {
            <li>
              <a
                [routerLink]="item.path"
                routerLinkActive="!text-ink-900 bg-highlight-soft"
                class="block rounded-md px-3 py-2 font-bold text-ink-500 hover:text-ink-900"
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
