import { DOCUMENT } from '@angular/common';
import { Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { PlaygroundStore } from '../../core/playground/playground-store';
import { TEMPLATES } from '../../core/playground/templates';
import { readSchema, toSchemaMap } from '../../core/sql/schema';
import { SqlEngine } from '../../core/sql/sql-engine';
import type { QueryResult, SqlError } from '../../core/sql/sql-types';
import { ResultTable } from '../../shared/result-table';
import { SchemaMap, SqlEditor } from '../../shared/sql-editor';
import { ConnectForm } from './connect-form';
import { ErCanvas } from './er-canvas';
import { TableEditor } from './table-editor';

type Tab = 'design' | 'sql' | 'query';

@Component({
  selector: 'app-playground-page',
  imports: [ErCanvas, TableEditor, ConnectForm, SqlEditor, ResultTable],
  templateUrl: './playground-page.html',
})
export class PlaygroundPage implements OnInit {
  protected readonly store = inject(PlaygroundStore);
  private readonly engine = inject(SqlEngine);
  private readonly document = inject(DOCUMENT);

  protected readonly templates = TEMPLATES;
  protected readonly tab = signal<Tab>('design');
  protected readonly notice = signal<string | null>(null);

  protected readonly query = signal('SELECT *\nFROM customers;');
  protected readonly results = signal<QueryResult[]>([]);
  protected readonly error = signal<SqlError | null>(null);
  protected readonly running = signal(false);
  protected readonly schemaMap = signal<SchemaMap>({});
  /** The DDL + data currently loaded in PostgreSQL, so unchanged designs are not reloaded. */
  private applied: string | null = null;

  ngOnInit(): void {
    if (this.store.loadFromHash(this.document.location.hash)) {
      this.flash('Loaded the shared schema. Your previous design is one Undo away.');
      history.replaceState(null, '', location.pathname);
    }
    const first = this.store.model().tables[0];
    if (first) this.query.set(`SELECT *\nFROM ${first.name};`);
  }

  @HostListener('window:keydown', ['$event'])
  protected onKeydown(e: KeyboardEvent): void {
    const inField = (e.target as HTMLElement).closest('input, select, textarea, .cm-editor');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !inField) {
      e.preventDefault();
      this.store.undo();
    }
  }

  protected pickTemplate(id: string): void {
    if (!id) return;
    this.store.loadTemplate(id);
    const first = this.store.model().tables[0];
    if (first) this.query.set(`SELECT *\nFROM ${first.name};`);
    this.results.set([]);
    this.error.set(null);
  }

  protected async openQuery(): Promise<void> {
    this.tab.set('query');
    await this.apply();
  }

  /** Creates the designed tables (and sample rows) in PostgreSQL. */
  protected async apply(force = false): Promise<boolean> {
    if (this.store.problems().length) {
      this.error.set({
        message: 'Fix the problems in your design first: ' + this.store.problems()[0],
      });
      return false;
    }
    const sql = this.store.ddl() + '\n' + this.store.sampleSql();
    if (!force && sql === this.applied) return true;
    const loaded = await this.engine.load(force ? sql + '\n-- reload ' + Date.now() : sql);
    if (!loaded.ok) {
      this.error.set({ message: 'PostgreSQL rejected the design: ' + loaded.error.message });
      this.applied = null;
      return false;
    }
    this.applied = sql;
    this.error.set(null);
    this.schemaMap.set(toSchemaMap(await readSchema(this.engine)));
    return true;
  }

  protected async run(): Promise<void> {
    if (this.running()) return;
    this.running.set(true);
    try {
      if (!(await this.apply())) return;
      const outcome = await this.engine.run(this.query(), true);
      this.error.set(outcome.ok ? null : outcome.error);
      this.results.set(outcome.ok ? outcome.results : []);
    } finally {
      this.running.set(false);
    }
  }

  protected async resetData(): Promise<void> {
    this.applied = null;
    await this.apply(true);
    this.results.set([]);
    this.flash('Tables and sample rows were recreated.');
  }

  protected download(): void {
    const sql =
      '-- Schema designed in SQLGameLab\n\n' +
      this.store.ddl() +
      (this.store.includeSampleData() ? '\n-- Sample data\n\n' + this.store.sampleSql() : '');
    const url = URL.createObjectURL(new Blob([sql], { type: 'text/sql' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'schema.sql';
    a.click();
    URL.revokeObjectURL(url);
  }

  protected async copy(text: string, done: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.flash(done);
    } catch {
      this.flash('Your browser blocked the clipboard. Select the text and copy it instead.');
    }
  }

  protected shareLink(): Promise<void> {
    return this.copy(
      this.store.shareUrl(location.origin + location.pathname),
      'Link copied. Anyone who opens it sees this design.',
    );
  }

  private flash(message: string): void {
    this.notice.set(message);
    setTimeout(() => this.notice.set(null), 4000);
  }
}
