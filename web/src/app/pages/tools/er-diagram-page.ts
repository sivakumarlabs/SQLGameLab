import {
  Component,
  afterNextRender,
  computed,
  forwardRef,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { schemaShareHash } from '../../core/playground/playground-store';
import { ColumnDef, SchemaModel, emptyModel } from '../../core/playground/schema-model';
import { saveFile } from '../../core/save-file';
import { SQL_TO_ER_DIAGRAM } from '../../content/tools';
import { ParsedSchema, parseSchema, withoutPsqlCommands } from '../../core/tools/ddl-to-schema';
import {
  PgParser,
  SyntaxChecker,
  SyntaxOutcome,
  checkSyntax,
} from '../../core/tools/syntax-checker';
import { ToolDraft } from '../../core/tools/tool-draft';
import { SqlEditor } from '../../shared/sql-editor';
import { ToolPage } from '../../shared/tool-page';
import { diagramSvg, svgToPng } from '../playground/diagram-svg';
import { DIAGRAM_SOURCE, DiagramSource, ErCanvas } from '../playground/er-canvas';

/** A small lending library: one-to-many links, a link table and a self reference. */
const EXAMPLE = `CREATE TABLE authors (
  id serial PRIMARY KEY,
  name text NOT NULL,
  born date
);

CREATE TABLE books (
  id serial PRIMARY KEY,
  author_id integer NOT NULL REFERENCES authors (id),
  title varchar(200) NOT NULL,
  isbn char(13) UNIQUE,
  published smallint
);

CREATE TABLE members (
  id serial PRIMARY KEY,
  email text NOT NULL UNIQUE,
  referred_by integer REFERENCES members (id)
);

CREATE TABLE loans (
  book_id integer REFERENCES books (id) ON DELETE CASCADE,
  member_id integer REFERENCES members (id),
  borrowed_on date NOT NULL DEFAULT current_date,
  returned_on date,
  PRIMARY KEY (book_id, member_id, borrowed_on)
);`;

type Reading =
  | { kind: 'ok'; parsed: ParsedSchema }
  | { kind: 'invalid'; outcome: Extract<SyntaxOutcome, { kind: 'invalid' }> }
  | { kind: 'empty' }
  | { kind: 'crashed' };

@Component({
  selector: 'app-er-diagram-page',
  imports: [SqlEditor, ToolPage, ErCanvas],
  providers: [{ provide: DIAGRAM_SOURCE, useExisting: forwardRef(() => ErDiagramPage) }],
  templateUrl: './er-diagram-page.html',
})
export class ErDiagramPage implements DiagramSource {
  private readonly checker = inject(SyntaxChecker);
  private readonly draft = inject(ToolDraft);

  protected readonly tool = SQL_TO_ER_DIAGRAM;
  protected readonly sql = signal(this.draft.take() ?? EXAMPLE);
  private readonly parser = signal<PgParser | null>(null);
  protected readonly loadFailed = signal(false);
  protected readonly downloadFailed = signal(false);

  protected readonly reading = computed<Reading | null>(() => {
    const parser = this.parser();
    if (!parser) return null;
    const sql = this.sql();
    if (!sql.trim()) return { kind: 'empty' };
    try {
      return { kind: 'ok', parsed: parseSchema(parser, sql) };
    } catch (e) {
      if (!parser.hasSqlDetails(e)) return { kind: 'crashed' };
      const outcome = checkSyntax(parser, withoutPsqlCommands(sql));
      return outcome.kind === 'invalid' ? { kind: 'invalid', outcome } : { kind: 'crashed' };
    }
  });

  protected readonly error = computed(() => {
    const r = this.reading();
    return r?.kind === 'invalid' ? r.outcome.error : null;
  });

  /** The last schema that was read without errors, so the diagram stays while you type. */
  protected readonly parsed = linkedSignal<Reading | null, ParsedSchema | null>({
    source: this.reading,
    computation: (r, previous) =>
      r?.kind === 'ok' ? r.parsed : r?.kind === 'empty' ? null : (previous?.value ?? null),
  });

  /** The drawn schema. Tables keep the place they were dragged to when the SQL changes. */
  readonly model = linkedSignal<ParsedSchema | null, SchemaModel>({
    source: this.parsed,
    computation: (parsed, previous) => {
      if (!parsed) return emptyModel();
      const placed = new Map(previous?.value.tables.map((t) => [t.name, t]) ?? []);
      return {
        ...parsed.model,
        tables: parsed.model.tables.map((t) => {
          const before = placed.get(t.name);
          return before ? { ...t, x: before.x, y: before.y } : t;
        }),
      };
    },
  });
  readonly selectedTableId = signal<string | null>(null);

  protected readonly summary = computed(() => {
    const m = this.model();
    const tables = m.tables.length === 1 ? '1 table' : `${m.tables.length} tables`;
    const links =
      m.relations.length === 1 ? '1 relationship' : `${m.relations.length} relationships`;
    return `${tables}, ${links}`;
  });

  protected readonly playgroundLink = computed(() => '/playground' + schemaShareHash(this.model()));

  constructor() {
    afterNextRender(() => {
      this.checker.load().then(
        (parser) => this.parser.set(parser),
        () => this.loadFailed.set(true),
      );
    });
  }

  typeLabel(column: ColumnDef): string {
    return this.parsed()?.typeLabels[column.id] ?? column.type;
  }

  moveTableLive(tableId: string, x: number, y: number): void {
    this.updateTable(tableId, { x, y });
  }

  commitMove(): void {
    // Nothing to save: the diagram lasts while the page is open.
  }

  updateTable(tableId: string, patch: { x: number; y: number }): void {
    this.model.update((m) => ({
      ...m,
      tables: m.tables.map((t) =>
        t.id === tableId ? { ...t, x: Math.max(0, patch.x), y: Math.max(0, patch.y) } : t,
      ),
    }));
  }

  protected downloadSvg(): void {
    const { svg } = diagramSvg(this.model(), (c) => this.typeLabel(c));
    saveFile(new Blob([svg], { type: 'image/svg+xml' }), 'er-diagram.svg');
  }

  protected async downloadPng(): Promise<void> {
    this.downloadFailed.set(false);
    const { svg, width, height } = diagramSvg(this.model(), (c) => this.typeLabel(c));
    try {
      saveFile(await svgToPng(svg, width, height), 'er-diagram.png');
    } catch {
      this.downloadFailed.set(true);
    }
  }
}
