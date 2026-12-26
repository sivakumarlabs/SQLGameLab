import {
  Component,
  InjectionToken,
  Signal,
  WritableSignal,
  computed,
  inject,
  input,
} from '@angular/core';
import { PlaygroundStore } from '../../core/playground/playground-store';
import {
  ColumnDef,
  SchemaModel,
  TableDef,
  findColumn,
  findTable,
} from '../../core/playground/schema-model';

/** What the diagram draws and moves. The playground passes its store; other pages their own. */
export interface DiagramSource {
  readonly model: Signal<SchemaModel>;
  readonly selectedTableId: WritableSignal<string | null>;
  /** Moves a card while it is dragged. */
  moveTableLive(tableId: string, x: number, y: number): void;
  /** Called once a drag ends, with the model from before it. */
  commitMove(before: SchemaModel): void;
  updateTable(tableId: string, patch: { x: number; y: number }): void;
  /** The type to show for a column; the column's own type when left out. */
  typeLabel?(column: ColumnDef): string;
}

/** Provide this to draw something other than the playground design. */
export const DIAGRAM_SOURCE = new InjectionToken<DiagramSource>('DiagramSource');

export const CARD_W = 236;
const HEADER = 42;
const ROW = 26;

interface Edge {
  id: string;
  path: string;
  /** Crow's foot (many) or bar (one) at the referencing end. */
  childMark: string;
  parentMark: string;
  active: boolean;
  label: string;
}

/**
 * Entity-relationship diagram. Tables are HTML cards you can drag (or move with arrow keys);
 * relationships are drawn underneath in crow's-foot notation.
 */
@Component({
  selector: 'app-er-canvas',
  host: { class: 'block' },
  template: `
    <div
      class="relative"
      [style.width.px]="size().w"
      [style.height.px]="size().h"
      (pointerdown)="onBackground($event)"
    >
      <svg
        class="pointer-events-none absolute inset-0"
        [attr.width]="size().w"
        [attr.height]="size().h"
        aria-hidden="true"
      >
        @for (e of edges(); track e.id) {
          <g
            [attr.stroke]="e.active ? '#2F4FD8' : '#636E90'"
            [attr.stroke-width]="e.active ? 2.25 : 1.5"
            fill="none"
          >
            <path [attr.d]="e.path" />
            <path [attr.d]="e.childMark" />
            <path [attr.d]="e.parentMark" />
          </g>
        }
      </svg>

      @for (t of store.model().tables; track t.id) {
        @let selected = t.id === store.selectedTableId();
        <section
          class="absolute select-none overflow-hidden rounded-xl border-2 bg-white shadow-[0_2px_0_0_rgba(24,33,63,0.08)]"
          [class.border-ink-900]="selected"
          [class.border-ink-200]="!selected"
          [class.shadow-[4px_4px_0_0_#18213F]]="selected"
          [style.left.px]="t.x"
          [style.top.px]="t.y"
          [style.width.px]="cardW"
          [attr.aria-label]="'Table ' + t.name"
        >
          <button
            type="button"
            class="flex w-full cursor-grab touch-none items-center justify-between gap-2 px-3 text-left active:cursor-grabbing"
            [class.bg-highlight]="selected"
            [class.bg-ink-50]="!selected"
            [style.height.px]="header"
            [attr.aria-pressed]="selected"
            [attr.aria-label]="'Select table ' + t.name + '. Drag or use arrow keys to move.'"
            (pointerdown)="startDrag($event, t)"
            (keydown)="onKey($event, t)"
          >
            <span class="truncate font-mono text-[15px] font-bold text-ink-900">{{ t.name }}</span>
            <span class="shrink-0 text-xs text-ink-500">{{ t.columns.length }} cols</span>
          </button>
          <ul>
            @for (c of t.columns; track c.id) {
              <li
                class="flex items-center gap-2 border-t border-ink-100 px-3 font-mono text-[13px]"
                [style.height.px]="row"
              >
                <span class="w-6 shrink-0 text-[10px] font-bold">
                  @if (c.primaryKey) {
                    <span class="rounded bg-highlight px-1 text-ink-900" title="Primary key"
                      >PK</span
                    >
                  } @else if (fkColumns().has(c.id)) {
                    <span class="rounded bg-ink-900 px-1 text-white" title="Foreign key">FK</span>
                  }
                </span>
                <span
                  class="min-w-0 flex-1 truncate text-ink-900"
                  [class.font-bold]="c.primaryKey"
                  >{{ c.name }}</span
                >
                <span class="shrink-0 text-ink-400">{{ store.typeLabel?.(c) ?? c.type }}</span>
              </li>
            }
          </ul>
        </section>
      }

      @if (store.model().tables.length === 0) {
        <div class="absolute inset-0 grid place-items-center p-8 text-center text-ink-500">
          <p>{{ emptyText() }}</p>
        </div>
      }
    </div>
  `,
})
export class ErCanvas {
  protected readonly store: DiagramSource =
    inject(DIAGRAM_SOURCE, { optional: true }) ?? inject(PlaygroundStore);
  /** Shown when there are no tables. */
  readonly emptyText = input('Add a table or pick a template to start designing.');
  protected readonly cardW = CARD_W;
  protected readonly header = HEADER;
  protected readonly row = ROW;

  protected readonly fkColumns = computed(
    () => new Set(this.store.model().relations.map((r) => r.fromColumnId)),
  );

  protected readonly size = computed(() => {
    const tables = this.store.model().tables;
    const w = Math.max(900, ...tables.map((t) => t.x + CARD_W + 120));
    const h = Math.max(560, ...tables.map((t) => t.y + HEADER + t.columns.length * ROW + 120));
    return { w, h };
  });

  protected readonly edges = computed(() =>
    buildEdges(this.store.model(), this.store.selectedTableId()),
  );

  private drag: {
    id: string;
    startX: number;
    startY: number;
    x0: number;
    y0: number;
    moved: boolean;
    before: SchemaModel;
  } | null = null;

  protected startDrag(event: PointerEvent, t: TableDef): void {
    if (event.button !== 0) return;
    event.stopPropagation();
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);
    this.drag = {
      id: t.id,
      startX: event.clientX,
      startY: event.clientY,
      x0: t.x,
      y0: t.y,
      moved: false,
      before: this.store.model(),
    };
    const move = (e: PointerEvent) => {
      const d = this.drag;
      if (!d) return;
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      if (!d.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      d.moved = true;
      this.store.moveTableLive(d.id, Math.round(d.x0 + dx), Math.round(d.y0 + dy));
    };
    const up = () => {
      const d = this.drag;
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
      this.drag = null;
      if (!d) return;
      if (d.moved) this.store.commitMove(d.before);
      this.store.selectedTableId.set(d.id);
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  }

  protected onKey(event: KeyboardEvent, t: TableDef): void {
    const step = event.shiftKey ? 48 : 16;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const m = moves[event.key];
    if (m) {
      event.preventDefault();
      this.store.updateTable(t.id, { x: Math.max(0, t.x + m[0]), y: Math.max(0, t.y + m[1]) });
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.store.selectedTableId.set(t.id);
    }
  }

  protected onBackground(event: PointerEvent): void {
    if (event.target === event.currentTarget) this.store.selectedTableId.set(null);
  }
}

function rowY(t: TableDef, columnId: string): number {
  const i = Math.max(
    0,
    t.columns.findIndex((c) => c.id === columnId),
  );
  return t.y + HEADER + i * ROW + ROW / 2;
}

export function buildEdges(model: SchemaModel, selectedId: string | null): Edge[] {
  const edges: Edge[] = [];
  for (const r of model.relations) {
    const child = findTable(model, r.fromTableId);
    const parent = findTable(model, r.toTableId);
    const fk = findColumn(child, r.fromColumnId);
    const pk = findColumn(parent, r.toColumnId);
    if (!child || !parent || !fk || !pk) continue;
    const sy = rowY(child, fk.id);
    const ey = rowY(parent, pk.id);
    let sx: number, ex: number, d: number, pd: number, path: string;
    const childCenter = child.x + CARD_W / 2;
    const parentCenter = parent.x + CARD_W / 2;
    if (child.id === parent.id || Math.abs(childCenter - parentCenter) < CARD_W + 40) {
      // Same table, or cards stacked above each other: leave and enter on the right side.
      sx = child.x + CARD_W;
      ex = parent.x + CARD_W;
      d = 1;
      pd = -1;
      const out = Math.max(sx, ex) + 56;
      path = `M${sx} ${sy} C${out} ${sy}, ${out} ${ey}, ${ex} ${ey}`;
    } else {
      const childLeft = childCenter < parentCenter;
      d = childLeft ? 1 : -1;
      pd = d;
      sx = childLeft ? child.x + CARD_W : child.x;
      ex = childLeft ? parent.x : parent.x + CARD_W;
      const bend = Math.max(48, Math.abs(ex - sx) / 2);
      path = `M${sx} ${sy} C${sx + d * bend} ${sy}, ${ex - d * bend} ${ey}, ${ex} ${ey}`;
    }
    const many =
      !fk.unique && !fk.primaryKey
        ? true
        : fk.primaryKey && child.columns.filter((c) => c.primaryKey).length > 1;
    const childMark = many
      ? `M${sx + d * 14} ${sy} L${sx} ${sy - 7} M${sx + d * 14} ${sy} L${sx} ${sy} M${sx + d * 14} ${sy} L${sx} ${sy + 7} M${sx + d * 18} ${sy - 7} L${sx + d * 18} ${sy + 7}`
      : `M${sx + d * 10} ${sy - 7} L${sx + d * 10} ${sy + 7} M${sx + d * 16} ${sy - 7} L${sx + d * 16} ${sy + 7}`;
    const parentMark = `M${ex - pd * 10} ${ey - 7} L${ex - pd * 10} ${ey + 7} M${ex - pd * 16} ${ey - 7} L${ex - pd * 16} ${ey + 7}`;
    edges.push({
      id: r.id,
      path,
      childMark,
      parentMark,
      active: selectedId === child.id || selectedId === parent.id,
      label: `${child.name}.${fk.name} references ${parent.name}.${pk.name}`,
    });
  }
  return edges;
}
