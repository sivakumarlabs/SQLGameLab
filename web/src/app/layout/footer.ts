import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  template: `
    <footer class="border-t border-slate-200 bg-white">
      <div
        class="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:justify-between"
      >
        <p>SQLGameLab is free and open source under the AGPL-3.0 license.</p>
        <p class="flex gap-4">
          <a routerLink="/about" class="hover:text-slate-800">About</a>
          <a
            href="https://github.com/sivakumarlabs/sqlgamelab"
            class="hover:text-slate-800"
            rel="noopener"
            target="_blank"
            >GitHub</a
          >
        </p>
      </div>
    </footer>
  `,
})
export class Footer {}
