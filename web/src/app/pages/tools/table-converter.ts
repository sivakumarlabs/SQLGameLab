import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, model, signal } from '@angular/core';
import { Router } from '@angular/router';
import { QUERY_FILES } from '../../content/tools';
import { saveFile } from '../../core/save-file';
import { DataDraft } from '../../core/tools/data-draft';
import { COLUMN_KINDS, ColumnKind, DataColumn, ReadOutcome } from '../../core/tools/data-table';
import {
  SQL_TARGETS,
  SqlTarget,
  canBeKey,
  cleanName,
  columnNames,
  tableToSql,
} from '../../core/tools/table-to-sql';
import { CopyButton } from '../../shared/copy-button';
import { SqlEditor } from '../../shared/sql-editor';

/** The editor stays quick by showing only this much of a long script. */
const SHOWN_CHARACTERS = 60_000;

/** Turns rows that were read from a file into SQL. Used by the CSV, Excel and JSON converters. */
@Component({
  selector: 'app-table-converter',
  imports: [CopyButton, DecimalPipe, SqlEditor],
  templateUrl: './table-converter.html',
})
export class TableConverter {
  private readonly draft = inject(DataDraft);
  private readonly router = inject(Router);

  readonly source = input.required<ReadOutcome>();
  readonly tableName = model.required<string>();

  protected readonly targets = SQL_TARGETS;
  protected readonly kinds = COLUMN_KINDS;
  protected readonly target = signal<SqlTarget>('postgresql');
  protected readonly createTable = signal(true);

  protected readonly failure = computed(() => {
    const s = this.source();
    return s.kind === 'failed' ? s.message : null;
  });
  protected readonly warning = computed(() => {
    const s = this.source();
    return s.kind === 'table' ? s.warning : null;
  });
  protected readonly rowCount = computed(() => {
    const s = this.source();
    return s.kind === 'table' ? s.rowCount : 0;
  });

  /** The columns with any types the visitor changed. New data starts from the detected types. */
  protected readonly columns = linkedSignal<ReadOutcome, DataColumn[]>({
    source: this.source,
    computation: (s) => (s.kind === 'table' ? s.columns : []),
  });
  protected readonly names = computed(() => columnNames(this.columns()));
  protected readonly keyChoices = computed(() =>
    this.columns().flatMap((column, i) => (canBeKey(column) ? [i] : [])),
  );
  /** A column called id is almost always the key, so it is picked when it can be. */
  protected readonly primaryKey = linkedSignal<number[], number | null>({
    source: this.keyChoices,
    computation: (choices) => choices.find((i) => this.names()[i] === 'id') ?? null,
  });

  protected readonly sql = computed(() => this.write(this.target()));
  protected readonly shown = computed(() => {
    const sql = this.sql();
    return sql.length > SHOWN_CHARACTERS
      ? sql.slice(0, sql.lastIndexOf('\n', SHOWN_CHARACTERS))
      : sql;
  });

  protected setKind(index: number, kind: ColumnKind): void {
    this.columns.update((all) => all.map((c, i) => (i === index ? { ...c, kind } : c)));
  }

  protected download(): void {
    const name = cleanName(this.tableName()) || 'my_table';
    saveFile(new Blob([this.sql()], { type: 'text/sql' }), `${name}.sql`);
  }

  protected query(): void {
    this.draft.put({
      name: this.tableName(),
      columns: this.columns(),
      rowCount: this.rowCount(),
      warning: this.warning(),
    });
    void this.router.navigate(['/tools', QUERY_FILES.slug]);
  }

  private write(target: SqlTarget): string {
    if (this.columns().length === 0) return '';
    return tableToSql(this.columns(), {
      target,
      tableName: this.tableName(),
      createTable: this.createTable(),
      primaryKey: this.primaryKey(),
    });
  }
}
