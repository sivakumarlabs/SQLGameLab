import { Component, input, output } from '@angular/core';

export interface TableInfo {
  name: string;
  columns: { name: string; type: string }[];
}

/** Lists the tables a learner can query. Clicking a name inserts it into the editor. */
@Component({
  selector: 'app-schema-browser',
  template: `
    <ul class="space-y-1">
      @for (table of tables(); track table.name) {
        <li>
          <details class="group rounded-lg border border-ink-100 bg-white" [open]="$first">
            <summary
              class="flex cursor-pointer list-none items-center justify-between px-3 py-2 font-mono text-sm font-semibold text-ink-800"
            >
              {{ table.name }}
              <span class="text-xs font-normal text-ink-500"
                >{{ table.columns.length }} columns</span
              >
            </summary>
            <ul class="border-t border-ink-100 px-3 py-2">
              @for (col of table.columns; track col.name) {
                <li class="flex items-baseline justify-between gap-3 py-0.5 font-mono text-[13px]">
                  <button
                    type="button"
                    class="rounded px-1 text-left text-ink-800 hover:bg-highlight"
                    [attr.aria-label]="'Insert ' + col.name"
                    (click)="insert.emit(col.name)"
                  >
                    {{ col.name }}
                  </button>
                  <span class="text-ink-400">{{ col.type }}</span>
                </li>
              }
            </ul>
          </details>
        </li>
      }
    </ul>
  `,
})
export class SchemaBrowser {
  readonly tables = input<TableInfo[]>([]);
  readonly insert = output<string>();
}
