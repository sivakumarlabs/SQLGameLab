import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { REPO_URL, SITE_PAGES } from '../core/site-links';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  template: `
    <footer class="border-t border-ink-100">
      <div
        class="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-ink-500 lg:flex-row lg:justify-between"
      >
        <p>Free and open source under AGPL-3.0. For learning, provided as is without warranty.</p>
        <nav aria-label="About this site">
          <ul class="flex flex-wrap gap-x-5 gap-y-2">
            @for (page of pages; track page.path) {
              <li>
                <a [routerLink]="'/' + page.path" class="hover:text-ink-900">{{ page.label }}</a>
              </li>
            }
            <li>
              <a [href]="repoUrl" class="hover:text-ink-900" rel="noopener" target="_blank"
                >Source on GitHub</a
              >
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  `,
})
export class Footer {
  protected readonly pages = SITE_PAGES;
  protected readonly repoUrl = REPO_URL;
}
