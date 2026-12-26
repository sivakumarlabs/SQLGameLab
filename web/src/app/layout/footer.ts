import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TOOLS } from '../content/tools';
import { NAV_ITEMS } from '../core/nav-items';
import { BRAND, OWNER, REPO_URL, SITE_PAGES } from '../core/site-links';

export interface FooterLink {
  label: string;
  /** A route inside the app. */
  path?: string;
  /** A file or another site. */
  href?: string;
}

export interface FooterColumn {
  title: string;
  links: readonly FooterLink[];
}

/**
 * Built from the nav items, tools and site pages, so every screen is one click away and a new
 * tool or page appears here without another edit.
 */
export const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    title: 'Learn',
    links: NAV_ITEMS.filter((item) => item.path !== 'tools').map((item) => ({
      label: item.label,
      path: `/${item.path}`,
    })),
  },
  {
    title: 'SQL tools',
    links: [
      ...TOOLS.map((tool) => ({ label: tool.name, path: `/tools/${tool.slug}` })),
      { label: 'All tools', path: '/tools' },
    ],
  },
  {
    title: 'SQLGameLab',
    links: [
      ...SITE_PAGES.map((page) => ({ label: page.label, path: `/${page.path}` })),
      { label: 'Third-party licenses', href: '/third-party-licenses.txt' },
      { label: 'Source on GitHub', href: REPO_URL },
    ],
  },
];

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  template: `
    <footer class="border-t border-ink-100 bg-ink-50/40 text-sm text-ink-500">
      <div
        class="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-8 px-4 pt-10 pb-8 lg:grid-cols-5"
      >
        <div class="col-span-2">
          <p class="font-display text-base font-extrabold text-ink-900">SQLGameLab</p>
          <p class="mt-2 max-w-xs leading-relaxed">
            Learn SQL by playing, on real PostgreSQL in your browser. An {{ brand }} product.
          </p>
        </div>
        @for (column of columns; track column.title) {
          <nav [attr.aria-label]="column.title">
            <h2 class="font-bold text-ink-900">{{ column.title }}</h2>
            <ul class="mt-3 grid gap-2">
              @for (link of column.links; track link.label) {
                <li>
                  @if (link.path) {
                    <a [routerLink]="link.path" class="hover:text-ink-900 hover:underline">{{
                      link.label
                    }}</a>
                  } @else {
                    <a
                      [href]="link.href"
                      class="hover:text-ink-900 hover:underline"
                      rel="noopener"
                      target="_blank"
                      >{{ link.label }}</a
                    >
                  }
                </li>
              }
            </ul>
          </nav>
        }
      </div>
      <div class="mx-auto max-w-6xl border-t border-ink-100 px-4 py-5 text-xs">
        © {{ year }} {{ owner }}. Free and open source under AGPL-3.0. For learning, provided as is
        without warranty.
      </div>
    </footer>
  `,
})
export class Footer {
  protected readonly columns = FOOTER_COLUMNS;
  protected readonly year = 2026;
  protected readonly owner = OWNER;
  protected readonly brand = BRAND;
}
