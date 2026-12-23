import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  template: `
    <footer class="border-t border-ink-100">
      <div
        class="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-ink-500 sm:flex-row sm:justify-between"
      >
        <p>SQLGameLab is free and open source under the AGPL-3.0 license.</p>
        <p class="flex gap-4">
          <a routerLink="/about" class="hover:text-ink-900">About</a>
          <a
            href="https://github.com/sivakumarlabs/sqlgamelab"
            class="hover:text-ink-900"
            rel="noopener"
            target="_blank"
            >Source on GitHub</a
          >
        </p>
      </div>
    </footer>
  `,
})
export class Footer {}
