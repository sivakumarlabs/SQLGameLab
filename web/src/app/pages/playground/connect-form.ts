import { Component, computed, inject, signal } from '@angular/core';
import { PlaygroundStore } from '../../core/playground/playground-store';
import {
  Cardinality,
  DELETE_RULES,
  DeleteRule,
  findColumn,
  findTable,
} from '../../core/playground/schema-model';

/** Adds a relationship using a plain sentence: "Each customers has many orders". */
@Component({
  selector: 'app-connect-form',
  template: `
    @let tables = store.model().tables;
    <form class="space-y-3" (submit)="$event.preventDefault(); add()">
      <div class="grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-2 text-sm">
        <label for="rel-one" class="font-bold text-ink-700">Each</label>
        <select
          id="rel-one"
          class="rounded-md border border-ink-200 bg-white px-2 py-1.5 font-mono"
          (change)="one.set($any($event.target).value)"
        >
          <option value="" [selected]="!one()">pick a table</option>
          @for (t of tables; track t.id) {
            <option [value]="t.id" [selected]="t.id === one()">{{ t.name }}</option>
          }
        </select>
        <label for="rel-kind" class="font-bold text-ink-700">has</label>
        <select
          id="rel-kind"
          class="rounded-md border border-ink-200 bg-white px-2 py-1.5"
          (change)="kind.set($any($event.target).value)"
        >
          <option value="one-to-many" [selected]="kind() === 'one-to-many'">
            many (one-to-many)
          </option>
          <option value="one-to-one" [selected]="kind() === 'one-to-one'">one (one-to-one)</option>
          <option value="many-to-many" [selected]="kind() === 'many-to-many'">
            many, and back (many-to-many)
          </option>
        </select>
        <label for="rel-other" class="sr-only">Related table</label>
        <span aria-hidden="true"></span>
        <select
          id="rel-other"
          class="rounded-md border border-ink-200 bg-white px-2 py-1.5 font-mono"
          (change)="other.set($any($event.target).value)"
        >
          <option value="" [selected]="!other()">pick a table</option>
          @for (t of tables; track t.id) {
            <option [value]="t.id" [selected]="t.id === other()">{{ t.name }}</option>
          }
        </select>
        <label for="rel-delete" class="font-bold text-ink-700">On delete</label>
        <select
          id="rel-delete"
          class="rounded-md border border-ink-200 bg-white px-2 py-1.5 font-mono"
          (change)="onDelete.set($any($event.target).value)"
        >
          @for (rule of rules; track rule) {
            <option [value]="rule" [selected]="rule === onDelete()">{{ rule }}</option>
          }
        </select>
      </div>
      @if (preview(); as p) {
        <p class="rounded-lg bg-ink-50 px-3 py-2 text-sm text-ink-700">{{ p }}</p>
      }
      @if (error(); as e) {
        <p class="text-sm text-redpen" role="alert">{{ e }}</p>
      }
      <button
        type="submit"
        class="btn w-full bg-ink-900 text-white hover:bg-ink-800"
        [disabled]="!one() || !other()"
      >
        Add relationship
      </button>
    </form>

    @if (relations().length) {
      <h3 class="mt-6 text-sm font-bold text-ink-700">Relationships</h3>
      <ul class="mt-2 divide-y divide-ink-100 rounded-lg border border-ink-100 bg-white">
        @for (r of relations(); track r.id) {
          <li class="flex items-center justify-between gap-2 px-3 py-2 font-mono text-[13px]">
            <span class="min-w-0 truncate">{{ r.text }}</span>
            <button
              type="button"
              class="shrink-0 rounded px-1.5 text-ink-500 hover:text-redpen"
              [attr.aria-label]="'Remove relationship ' + r.text"
              (click)="store.disconnect(r.id)"
            >
              <span aria-hidden="true">✕</span>
            </button>
          </li>
        }
      </ul>
    }
  `,
})
export class ConnectForm {
  protected readonly store = inject(PlaygroundStore);
  protected readonly rules = DELETE_RULES;
  protected readonly one = signal('');
  protected readonly other = signal('');
  protected readonly kind = signal<Cardinality>('one-to-many');
  protected readonly onDelete = signal<DeleteRule>('NO ACTION');
  protected readonly error = signal<string | null>(null);

  protected readonly preview = computed(() => {
    const m = this.store.model();
    const a = findTable(m, this.one());
    const b = findTable(m, this.other());
    if (!a || !b) return null;
    switch (this.kind()) {
      case 'one-to-many':
        return `Each ${a.name} row can have many ${b.name} rows. Adds a foreign key column to ${b.name}.`;
      case 'one-to-one':
        return `Each ${a.name} row has at most one ${b.name} row. Adds a unique foreign key to ${b.name}.`;
      default:
        return `Rows in ${a.name} and ${b.name} can link to many of each other. Adds a junction table.`;
    }
  });

  protected readonly relations = computed(() => {
    const m = this.store.model();
    return m.relations.map((r) => {
      const from = findTable(m, r.fromTableId);
      const to = findTable(m, r.toTableId);
      return {
        id: r.id,
        text: `${from?.name}.${findColumn(from, r.fromColumnId)?.name} → ${to?.name}.${findColumn(to, r.toColumnId)?.name}`,
      };
    });
  });

  protected add(): void {
    const message = this.store.connect(this.one(), this.other(), this.kind(), this.onDelete());
    this.error.set(message);
  }
}
