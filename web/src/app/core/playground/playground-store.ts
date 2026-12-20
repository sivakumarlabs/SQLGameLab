import { Injectable, computed, signal } from '@angular/core';
import { generateDdl } from './generate-ddl';
import { addRelationship, removeColumn, removeRelation, removeTable } from './relationships';
import { generateSampleInserts } from './sample-data';
import {
  Cardinality,
  ColumnDef,
  DeleteRule,
  SchemaModel,
  TableDef,
  column,
  emptyModel,
  newId,
  validate,
} from './schema-model';
import { TEMPLATES } from './templates';

const STORAGE_KEY = 'sqlgamelab.playground.v1';
const SHARE_PREFIX = '#schema=';
const HISTORY_LIMIT = 50;

/** Holds the schema being designed. Autosaves in this browser and supports undo. */
@Injectable({ providedIn: 'root' })
export class PlaygroundStore {
  readonly model = signal<SchemaModel>(emptyModel());
  readonly selectedTableId = signal<string | null>(null);
  readonly includeSampleData = signal(true);

  readonly ddl = computed(() => generateDdl(this.model()));
  readonly sampleSql = computed(() =>
    this.includeSampleData() ? generateSampleInserts(this.model()) : '',
  );
  readonly problems = computed(() => validate(this.model()));
  readonly selectedTable = computed(
    () => this.model().tables.find((t) => t.id === this.selectedTableId()) ?? null,
  );

  private readonly past = signal<SchemaModel[]>([]);
  readonly canUndo = computed(() => this.past().length > 0);

  constructor() {
    const saved = this.readSaved();
    if (saved) this.model.set(saved);
    else this.model.set(TEMPLATES.find((t) => t.id === 'shop')!.build());
  }

  /** Applies a change, records it for undo and saves. */
  change(fn: (m: SchemaModel) => SchemaModel): void {
    const before = this.model();
    const after = fn(before);
    if (after === before) return;
    this.past.update((p) => [...p.slice(-HISTORY_LIMIT + 1), before]);
    this.model.set(after);
    this.save();
  }

  undo(): void {
    const past = this.past();
    const previous = past.at(-1);
    if (!previous) return;
    this.past.set(past.slice(0, -1));
    this.model.set(previous);
    if (!previous.tables.some((t) => t.id === this.selectedTableId()))
      this.selectedTableId.set(null);
    this.save();
  }

  loadTemplate(templateId: string): void {
    const template = TEMPLATES.find((t) => t.id === templateId);
    if (!template) return;
    this.change(() => template.build());
    this.selectedTableId.set(null);
  }

  addTable(): void {
    const model = this.model();
    let n = model.tables.length + 1;
    let name = `table_${n}`;
    while (model.tables.some((t) => t.name === name)) name = `table_${++n}`;
    const { x, y } = freeSpot(model);
    const table: TableDef = {
      id: newId('t'),
      name,
      x,
      y,
      columns: [column('id', 'serial', { primaryKey: true })],
    };
    this.change((m) => ({ ...m, tables: [...m.tables, table] }));
    this.selectedTableId.set(table.id);
  }

  updateTable(tableId: string, patch: Partial<Omit<TableDef, 'id' | 'columns'>>): void {
    this.change((m) => ({
      ...m,
      tables: m.tables.map((t) => (t.id === tableId ? { ...t, ...patch } : t)),
    }));
  }

  /** Moves a card without recording undo history (used while dragging). */
  moveTableLive(tableId: string, x: number, y: number): void {
    this.model.update((m) => ({
      ...m,
      tables: m.tables.map((t) =>
        t.id === tableId ? { ...t, x: Math.max(0, x), y: Math.max(0, y) } : t,
      ),
    }));
  }

  /** Records a finished drag as one undo step. */
  commitMove(before: SchemaModel): void {
    this.past.update((p) => [...p.slice(-HISTORY_LIMIT + 1), before]);
    this.save();
  }

  deleteTable(tableId: string): void {
    this.change((m) => removeTable(m, tableId));
    if (this.selectedTableId() === tableId) this.selectedTableId.set(null);
  }

  addColumn(tableId: string): void {
    this.change((m) => ({
      ...m,
      tables: m.tables.map((t) => {
        if (t.id !== tableId) return t;
        let n = t.columns.length + 1;
        let name = `column_${n}`;
        while (t.columns.some((c) => c.name === name)) name = `column_${++n}`;
        return { ...t, columns: [...t.columns, column(name, 'text')] };
      }),
    }));
  }

  updateColumn(tableId: string, columnId: string, patch: Partial<ColumnDef>): void {
    this.change((m) => ({
      ...m,
      tables: m.tables.map((t) =>
        t.id !== tableId
          ? t
          : {
              ...t,
              columns: t.columns.map((c) => {
                if (c.id !== columnId) return c;
                const next = { ...c, ...patch };
                if (patch.primaryKey) next.notNull = true;
                return next;
              }),
            },
      ),
    }));
  }

  deleteColumn(tableId: string, columnId: string): void {
    this.change((m) => removeColumn(m, tableId, columnId));
  }

  /** Returns an error message, or null when the relationship was added. */
  connect(
    oneTableId: string,
    otherTableId: string,
    kind: Cardinality,
    onDelete: DeleteRule,
  ): string | null {
    const result = addRelationship(this.model(), oneTableId, otherTableId, kind, onDelete);
    if (!result.ok) return result.message;
    this.change(() => result.model);
    return null;
  }

  disconnect(relationId: string): void {
    this.change((m) => removeRelation(m, relationId));
  }

  /** A link that opens this exact schema in anyone's browser. Nothing is uploaded. */
  shareUrl(base: string): string {
    return base + SHARE_PREFIX + encode(this.model());
  }

  /** Loads a schema from a share link hash. Returns true when one was found. */
  loadFromHash(hash: string): boolean {
    if (!hash.startsWith(SHARE_PREFIX)) return false;
    try {
      const model = decode(hash.slice(SHARE_PREFIX.length));
      if (!Array.isArray(model.tables) || !Array.isArray(model.relations)) return false;
      this.change(() => model);
      this.selectedTableId.set(null);
      return true;
    } catch {
      return false;
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.model()));
    } catch {
      // Storage can be blocked; the design then lasts for this visit only.
    }
  }

  private readSaved(): SchemaModel | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SchemaModel) : null;
    } catch {
      return null;
    }
  }
}

/** First grid slot, left to right then down, where a new card does not overlap another. */
function freeSpot(model: SchemaModel): { x: number; y: number } {
  const w = 236;
  const h = (t: TableDef) => 42 + Math.max(t.columns.length, 3) * 26;
  for (let row = 0; row < 20; row++) {
    for (let col = 0; col < 4; col++) {
      const x = 40 + col * 320;
      const y = 40 + row * 240;
      const clash = model.tables.some(
        (t) => x < t.x + w + 24 && x + w + 24 > t.x && y < t.y + h(t) + 24 && y + 150 > t.y,
      );
      if (!clash) return { x, y };
    }
  }
  return { x: 40, y: 40 };
}

function encode(model: SchemaModel): string {
  const bytes = new TextEncoder().encode(JSON.stringify(model));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decode(text: string): SchemaModel {
  const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as SchemaModel;
}
