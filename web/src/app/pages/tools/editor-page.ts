import { DOCUMENT } from '@angular/common';
import { Component, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { DatabaseId, EDITOR_DATABASES } from '../../content/editor-databases';
import { POSTGRESQL_EDITOR } from '../../content/tools';
import { readSchema, toSchemaMap } from '../../core/sql/schema';
import { SqlEngine } from '../../core/sql/sql-engine';
import type { QueryResult, SqlError } from '../../core/sql/sql-types';
import { readShareLink, toShareLink } from '../../core/tools/editor-share';
import { ToolDraft } from '../../core/tools/tool-draft';
import { RunOutput } from '../../shared/run-output';
import { SchemaBrowser, TableInfo } from '../../shared/schema-browser';
import { SqlEditor } from '../../shared/sql-editor';
import { ToolPage } from '../../shared/tool-page';

/** A PostgreSQL console. Changes to the data last until the visitor resets or leaves. */
@Component({
  selector: 'app-editor-page',
  imports: [RunOutput, SchemaBrowser, SqlEditor, ToolPage],
  templateUrl: './editor-page.html',
})
export class EditorPage {
  private readonly engine = inject(SqlEngine);
  private readonly document = inject(DOCUMENT);

  protected readonly tool = POSTGRESQL_EDITOR;
  protected readonly databases = EDITOR_DATABASES;
  protected readonly editor = viewChild(SqlEditor);

  protected readonly database = signal(EDITOR_DATABASES[0]!);
  protected readonly sql = signal(inject(ToolDraft).take() ?? EDITOR_DATABASES[0]!.exampleSql);
  protected readonly tables = signal<TableInfo[]>([]);
  protected readonly schemaMap = computed(() => toSchemaMap(this.tables()));
  protected readonly results = signal<QueryResult[]>([]);
  protected readonly error = signal<SqlError | null>(null);
  protected readonly running = signal(false);
  protected readonly notice = signal('');
  protected readonly status = computed(() => {
    switch (this.engine.status()) {
      case 'ready':
        return 'PostgreSQL is ready';
      case 'broken':
        return 'PostgreSQL could not start';
      default:
        return 'Starting PostgreSQL…';
    }
  });

  /** Goes up on every reset or stop, so answers from before it are ignored. */
  private session = 0;
  private setup: Promise<boolean> = Promise.resolve(false);

  constructor() {
    afterNextRender(() => {
      const shared = readShareLink(this.document.location.hash);
      if (shared) {
        this.database.set(this.find(shared.database));
        this.sql.set(shared.sql);
        this.flash('Opened a shared query. Press Run to try it.');
      }
      this.start();
    });
  }

  protected open(id: DatabaseId): void {
    // Keep what the visitor wrote; swap only an example they never changed.
    const untouched = this.sql() === this.database().exampleSql || !this.sql().trim();
    this.database.set(this.find(id));
    if (untouched) this.sql.set(this.database().exampleSql);
    this.start();
  }

  protected reset(): void {
    this.start();
    this.flash('The database is back to how it started.');
  }

  protected async run(): Promise<void> {
    if (this.running()) return;
    const session = this.session;
    this.running.set(true);
    if (!(await this.setup) || session !== this.session) {
      if (session === this.session) this.running.set(false);
      return;
    }
    const outcome = await this.engine.run(this.sql(), true);
    if (session !== this.session) return;
    this.error.set(outcome.ok ? null : outcome.error);
    this.results.set(outcome.ok ? outcome.results : []);
    if (outcome.ok) {
      const tables = await readSchema(this.engine, true);
      if (session !== this.session) return;
      this.tables.set(tables);
    }
    this.running.set(false);
  }

  /** A running query cannot be interrupted, so this restarts PostgreSQL. */
  protected stop(): void {
    this.engine.stop();
    this.start();
    this.flash('Stopped. The database was reset.');
  }

  protected async share(): Promise<void> {
    const { origin, pathname } = this.document.location;
    const link = toShareLink(origin + pathname, { database: this.database().id, sql: this.sql() });
    if (!link) {
      this.flash('This SQL is too long for a link. Copy the text instead.');
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      this.flash('Link copied. It holds your SQL, but not changes you made to the data.');
    } catch {
      this.flash('Your browser blocked the clipboard.');
    }
  }

  /** Fills the database from scratch. */
  private start(): void {
    const session = ++this.session;
    this.running.set(false);
    this.results.set([]);
    this.error.set(null);
    this.setup = this.fill(session);
  }

  private async fill(session: number): Promise<boolean> {
    const loaded = await this.engine.load(this.database().seedSql);
    if (session !== this.session) return false;
    if (!loaded.ok) {
      this.error.set(loaded.error);
      return false;
    }
    const tables = await readSchema(this.engine, true);
    if (session !== this.session) return false;
    this.tables.set(tables);
    return true;
  }

  private find(id: DatabaseId) {
    return EDITOR_DATABASES.find((d) => d.id === id)!;
  }

  private flash(message: string): void {
    this.notice.set(message);
    setTimeout(() => {
      if (this.notice() === message) this.notice.set('');
    }, 5000);
  }
}
