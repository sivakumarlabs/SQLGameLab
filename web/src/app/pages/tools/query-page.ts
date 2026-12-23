import { DecimalPipe } from '@angular/common';
import { Component, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { SAMPLE_FILES } from '../../content/sample-files';
import { QUERY_FILES } from '../../content/tools';
import { MAX_ROWS } from '../../core/sql/run-sql';
import { readSchema, toSchemaMap } from '../../core/sql/schema';
import { SqlEngine } from '../../core/sql/sql-engine';
import type { QueryResult, SqlError } from '../../core/sql/sql-types';
import { DataDraft } from '../../core/tools/data-draft';
import { COLUMN_KINDS, ColumnKind } from '../../core/tools/data-table';
import {
  TableSummary,
  describeTable,
  showRows,
  starterQueries,
} from '../../core/tools/describe-table';
import { loadTable } from '../../core/tools/load-table';
import { DATA_FILES, OpenedTable, openFile } from '../../core/tools/open-file';
import { cleanName } from '../../core/tools/table-to-sql';
import { RunOutput } from '../../shared/run-output';
import { SqlEditor } from '../../shared/sql-editor';
import type { TableInfo } from '../../shared/schema-browser';
import { ToolPage } from '../../shared/tool-page';
import { DownloadRows } from './download-rows';
import { FileDrop } from './file-drop';

/** Rows kept from a query, so a download holds more than the page shows. Excel's own limit is near. */
const MAX_DOWNLOAD_ROWS = 1_000_000;

/** Something the visitor opened. Kept so the tables can be built again after a restart. */
interface Source {
  from: File | OpenedTable;
  /** Sheets the visitor removed. */
  removed: Set<string>;
}

interface LoadedTable extends TableSummary {
  source: Source;
  /** The name before it was cleaned up for SQL. */
  title: string;
  warning: string | null;
}

/** Opens data files as PostgreSQL tables in the browser, to query, join and download. */
@Component({
  selector: 'app-query-page',
  imports: [DecimalPipe, DownloadRows, FileDrop, RunOutput, SqlEditor, ToolPage],
  templateUrl: './query-page.html',
})
export class QueryPage {
  private readonly engine = inject(SqlEngine);
  private readonly carried = inject(DataDraft).take();

  protected readonly tool = QUERY_FILES;
  protected readonly accept = DATA_FILES;
  protected readonly kindLabels = Object.fromEntries(
    COLUMN_KINDS.map((k) => [k.id, k.label]),
  ) as Record<ColumnKind, string>;
  protected readonly editor = viewChild(SqlEditor);

  protected readonly hasHeader = signal(true);
  protected readonly tables = signal<LoadedTable[]>([]);
  /** What is being opened right now, or empty. */
  protected readonly loading = signal('');
  protected readonly problems = signal<string[]>([]);

  protected readonly sql = signal('');
  protected readonly running = signal(false);
  protected readonly error = signal<SqlError | null>(null);
  protected readonly results = signal<QueryResult[]>([]);
  protected readonly shown = computed(() => this.results().map(firstRows));
  protected readonly lastRows = computed(
    () =>
      this.results()
        .filter((r) => r.columns.length > 0)
        .at(-1) ?? null,
  );

  private readonly schema = signal<TableInfo[]>([]);
  protected readonly schemaMap = computed(() => toSchemaMap(this.schema()));
  /** The table the questions are about: the one shown last. */
  private readonly current = signal('');
  protected readonly starters = computed(() => {
    const tables = this.tables();
    const table = tables.find((t) => t.name === this.current()) ?? tables[0];
    return table ? starterQueries(table, tables) : [];
  });

  private sources: Source[] = [];
  /** Goes up whenever the database starts again, so work from before it is ignored. */
  private session = 0;
  /** Files are opened one after another, once the database is empty. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor() {
    afterNextRender(() => {
      if (this.carried) this.sources = [{ from: this.carried, removed: new Set() }];
      this.rebuild();
    });
  }

  protected add(files: File[]): void {
    const sources = files.map((from): Source => ({ from, removed: new Set() }));
    this.problems.set([]);
    this.sources.push(...sources);
    this.open(sources);
  }

  protected openSample(): void {
    this.add(SAMPLE_FILES.map(({ name, text }) => new File([text], name)));
  }

  protected setHeader(hasHeader: boolean): void {
    this.hasHeader.set(hasHeader);
    if (this.sources.length) this.rebuild();
  }

  protected show(table: TableSummary): void {
    this.current.set(table.name);
    this.ask(showRows(table));
  }

  protected ask(sql: string): void {
    this.sql.set(sql);
    void this.run();
  }

  protected async run(): Promise<void> {
    if (this.running()) return;
    const session = this.session;
    this.running.set(true);
    const outcome = await this.engine.run(this.sql(), true, MAX_DOWNLOAD_ROWS);
    if (session !== this.session) return;
    this.error.set(outcome.ok ? null : outcome.error);
    this.results.set(outcome.ok ? outcome.results : []);
    if (outcome.ok) await this.readTables(session);
    if (session === this.session) this.running.set(false);
  }

  /** A running query cannot be interrupted, so this restarts PostgreSQL and opens the files again. */
  protected stop(): void {
    this.engine.stop();
    this.rebuild(false);
  }

  protected async remove(table: LoadedTable): Promise<void> {
    const session = this.session;
    table.source.removed.add(table.title);
    this.tables.update((all) => all.filter((t) => t !== table));
    if (!this.tables().some((t) => t.source === table.source)) {
      this.sources = this.sources.filter((s) => s !== table.source);
    }
    if (this.tables().length === 0) {
      this.sql.set('');
      this.results.set([]);
      this.error.set(null);
    }
    await this.engine.run(`DROP TABLE IF EXISTS ${table.sql} CASCADE`, true);
    await this.readTables(session);
  }

  /** Empties the database and opens every file again. Changes made with SQL are lost. */
  private rebuild(runAfter = true): void {
    this.session++;
    this.tables.set([]);
    this.results.set([]);
    this.error.set(null);
    this.problems.set([]);
    this.running.set(false);
    this.loading.set('');
    this.queue = this.engine.load('').then((loaded) => {
      if (!loaded.ok) this.problems.set([`PostgreSQL could not start. ${loaded.error.message}`]);
    });
    // A copy, because files opened while PostgreSQL starts are added to the list too.
    this.open([...this.sources], runAfter);
  }

  private open(sources: readonly Source[], runAfter = true): void {
    if (sources.length) this.loading.set(`Opening ${sources[0]!.from.name}…`);
    const session = this.session;
    this.queue = this.queue.then(async () => {
      const first = this.tables().length === 0;
      for (const source of sources) {
        if (session !== this.session) return;
        await this.openSource(source, session);
      }
      if (session !== this.session) return;
      this.loading.set('');
      await this.readTables(session);
      const table = this.tables()[0];
      if (!first || !table || !runAfter) return;
      if (this.sql().trim()) void this.run();
      else this.show(table);
    });
  }

  private async openSource(source: Source, session: number): Promise<void> {
    const { from } = source;
    this.loading.set(`Opening ${from.name}…`);
    let opened = false;
    try {
      const found = from instanceof File ? await openFile(from, this.hasHeader()) : [from];
      for (const table of found) {
        if (source.removed.has(table.name)) continue;
        const name = this.freeName(table.name);
        const failure = await loadTable(this.engine, name, table.columns);
        if (session !== this.session) return;
        if (failure) throw new Error(`PostgreSQL could not load it. ${failure.message}`);
        opened = true;
        const summary = describeTable(name, table.columns, table.rowCount);
        this.tables.update((all) => [
          ...all,
          { ...summary, source, title: table.name, warning: table.warning },
        ]);
      }
    } catch (e) {
      if (session !== this.session) return;
      if (!opened) this.sources = this.sources.filter((s) => s !== source);
      this.problems.update((all) => [...all, `${from.name}: ${(e as Error).message}`]);
    }
  }

  private freeName(title: string): string {
    const base = cleanName(title) || 'my_table';
    const used = new Set(this.tables().map((t) => t.name));
    let name = base;
    for (let n = 2; used.has(name); n++) name = `${base}_${n}`;
    return name;
  }

  private async readTables(session: number): Promise<void> {
    const schema = await readSchema(this.engine, true);
    if (session === this.session) this.schema.set(schema);
  }
}

/** The page stays quick by showing only the start of a long result. */
function firstRows(result: QueryResult): QueryResult {
  if (result.rows.length <= MAX_ROWS) return result;
  return { ...result, rows: result.rows.slice(0, MAX_ROWS), truncated: true };
}
