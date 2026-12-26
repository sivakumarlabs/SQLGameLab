import { Component, computed, inject, input } from '@angular/core';
import { PlaygroundStore } from '../../core/playground/playground-store';
import {
  COLUMN_TYPES,
  ColumnDef,
  TableDef,
  isValidIdentifier,
  toIdentifier,
} from '../../core/playground/schema-model';

/** Edit one table: its name and columns, with types and constraints. */
@Component({
  selector: 'app-table-editor',
  template: `
    @let t = table();
    <div class="space-y-4">
      <div>
        <label class="block text-sm font-bold text-ink-700" for="table-name">Table name</label>
        <input
          id="table-name"
          class="mt-1 w-full rounded-lg border-2 border-ink-200 bg-white px-3 py-2 font-mono focus:border-ink-900 focus:outline-none"
          [class.border-redpen]="!validName()"
          [value]="t.name"
          (change)="rename($any($event.target).value)"
          spellcheck="false"
          autocomplete="off"
        />
        @if (!validName()) {
          <p class="mt-1 text-sm text-redpen">
            Use lowercase letters, digits and _. Avoid SQL words like "order".
          </p>
        }
      </div>

      <fieldset class="min-w-0">
        <legend class="text-sm font-bold text-ink-700">Columns</legend>
        <ul class="mt-2 space-y-2">
          @for (c of t.columns; track c.id) {
            <li class="rounded-lg border border-ink-100 bg-white p-2.5">
              <div class="flex items-center gap-2">
                <input
                  class="min-w-0 flex-1 rounded-md border border-ink-200 px-2 py-1.5 font-mono text-sm focus:border-ink-900 focus:outline-none"
                  [class.border-redpen]="!isValid(c.name)"
                  [value]="c.name"
                  [attr.aria-label]="'Name of column ' + c.name"
                  (change)="update(c, { name: toId($any($event.target).value) })"
                  spellcheck="false"
                  autocomplete="off"
                />
                <select
                  class="rounded-md border border-ink-200 bg-white px-1.5 py-1.5 font-mono text-sm focus:border-ink-900 focus:outline-none"
                  [value]="c.type"
                  [attr.aria-label]="'Type of column ' + c.name"
                  (change)="update(c, { type: $any($event.target).value })"
                >
                  @for (type of types; track type) {
                    <option [value]="type" [selected]="type === c.type">{{ type }}</option>
                  }
                </select>
                <button
                  type="button"
                  class="rounded-md px-2 py-1 text-ink-500 hover:bg-ink-50 hover:text-redpen"
                  [attr.aria-label]="'Delete column ' + c.name"
                  (click)="store.deleteColumn(t.id, c.id)"
                >
                  <span aria-hidden="true">✕</span>
                </button>
              </div>
              <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <label
                  class="flex items-center gap-1.5"
                  [title]="'Primary key: identifies each row'"
                >
                  <input
                    type="checkbox"
                    [checked]="c.primaryKey"
                    (change)="update(c, { primaryKey: $any($event.target).checked })"
                  />
                  Primary key
                </label>
                <label class="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    [checked]="c.notNull || c.primaryKey"
                    [disabled]="c.primaryKey"
                    (change)="update(c, { notNull: $any($event.target).checked })"
                  />
                  Required
                </label>
                <label class="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    [checked]="c.unique"
                    [disabled]="c.primaryKey"
                    (change)="update(c, { unique: $any($event.target).checked })"
                  />
                  Unique
                </label>
                <label class="flex min-w-0 flex-1 items-center gap-1.5">
                  Default
                  <input
                    class="min-w-0 flex-1 rounded-md border border-ink-200 px-2 py-0.5 font-mono text-[13px] focus:border-ink-900 focus:outline-none"
                    [value]="c.defaultSql"
                    placeholder="none"
                    (change)="update(c, { defaultSql: $any($event.target).value })"
                    spellcheck="false"
                    autocomplete="off"
                  />
                </label>
              </div>
            </li>
          }
        </ul>
        <button
          type="button"
          class="btn mt-2 w-full border-2 border-dashed border-ink-200 text-ink-700 hover:border-ink-900"
          (click)="store.addColumn(t.id)"
        >
          Add column
        </button>
      </fieldset>

      <button
        type="button"
        class="text-sm font-bold text-redpen hover:underline"
        (click)="store.deleteTable(t.id)"
      >
        Delete table {{ t.name }}
      </button>
    </div>
  `,
})
export class TableEditor {
  readonly table = input.required<TableDef>();
  protected readonly store = inject(PlaygroundStore);
  protected readonly types = COLUMN_TYPES;
  protected readonly validName = computed(() => isValidIdentifier(this.table().name));

  protected rename(value: string): void {
    this.store.updateTable(this.table().id, { name: toIdentifier(value) });
  }

  protected update(c: ColumnDef, patch: Partial<ColumnDef>): void {
    this.store.updateColumn(this.table().id, c.id, patch);
  }

  protected isValid(name: string): boolean {
    return isValidIdentifier(name);
  }

  protected toId(value: string): string {
    return toIdentifier(value);
  }
}
