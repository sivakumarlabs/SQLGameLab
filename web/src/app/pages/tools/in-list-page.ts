import { DecimalPipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { LIST_TO_IN } from '../../content/tools';
import { toInList } from '../../core/tools/in-list';
import { CopyButton } from '../../shared/copy-button';
import { ToolPage } from '../../shared/tool-page';
import { DataInput } from './data-input';

const EXAMPLE = `Port Lumen
Calderra
Esterhal
Calderra
Smith's Landing
`;

@Component({
  selector: 'app-in-list-page',
  imports: [CopyButton, DataInput, DecimalPipe, ToolPage],
  template: `
    <app-tool-page [tool]="tool">
      <div class="grid gap-6 lg:grid-cols-2">
        <app-data-input
          class="min-w-0"
          heading="Your list"
          hint="One value per line, or separated by commas"
          accept=".txt,.csv"
          [(text)]="text"
        />
        <section class="min-w-0" aria-labelledby="output-heading">
          <div class="flex min-h-11 items-start justify-between gap-3">
            <h2 id="output-heading" class="text-xl font-extrabold">SQL condition</h2>
            <app-copy-button [text]="list().sql" />
          </div>
          <pre
            class="mt-2 max-h-96 min-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border-2 border-ink-200 bg-white p-4 font-mono text-[15px] [overflow-wrap:anywhere]"
            >{{ list().sql }}</pre>
          <p class="mt-2 text-ink-700">
            {{ list().count | number }} {{ list().count === 1 ? 'value' : 'values' }}
            @if (list().duplicates; as n) {
              ({{ n | number }} {{ n === 1 ? 'duplicate' : 'duplicates' }}
              {{ removeDuplicates() ? 'removed' : 'kept' }})
            }
          </p>
        </section>
      </div>

      <div class="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 font-bold text-ink-700">
        <label class="flex items-center gap-2">
          Column
          <input
            type="text"
            class="w-44 rounded-lg border-2 border-ink-200 bg-white px-3 py-2 font-mono"
            [value]="column()"
            (input)="column.set($any($event.target).value)"
          />
        </label>
        <label class="flex items-center gap-2">
          <input
            type="checkbox"
            class="h-5 w-5 accent-cobalt"
            [checked]="removeDuplicates()"
            (change)="removeDuplicates.set($any($event.target).checked)"
          />
          Remove duplicates
        </label>
        <label class="flex items-center gap-2">
          <input
            type="checkbox"
            class="h-5 w-5 accent-cobalt"
            [checked]="alwaysQuote()"
            (change)="alwaysQuote.set($any($event.target).checked)"
          />
          Quote numbers too
        </label>
        <label class="flex items-center gap-2">
          <input
            type="checkbox"
            class="h-5 w-5 accent-cobalt"
            [checked]="splitForOracle()"
            (change)="splitForOracle.set($any($event.target).checked)"
          />
          Split every 1,000 values (Oracle)
        </label>
      </div>
    </app-tool-page>
  `,
})
export class InListPage {
  protected readonly tool = LIST_TO_IN;
  protected readonly text = signal(EXAMPLE);
  protected readonly column = signal('city');
  protected readonly removeDuplicates = signal(true);
  protected readonly alwaysQuote = signal(false);
  protected readonly splitForOracle = signal(false);

  protected readonly list = computed(() =>
    toInList(this.text(), {
      column: this.column(),
      removeDuplicates: this.removeDuplicates(),
      alwaysQuote: this.alwaysQuote(),
      splitForOracle: this.splitForOracle(),
    }),
  );
}
