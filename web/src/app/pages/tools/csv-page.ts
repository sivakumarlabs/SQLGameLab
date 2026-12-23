import { Component, computed, signal } from '@angular/core';
import { CSV_TO_SQL } from '../../content/tools';
import { readCsv } from '../../core/tools/read-csv';
import { ToolPage } from '../../shared/tool-page';
import { DataInput } from './data-input';
import { TableConverter } from './table-converter';

const EXAMPLE = `id,name,city,joined on,balance,active
1,Ines Calloway,Port Lumen,2026-01-14,120.50,true
2,Dov Harrick,Calderra,2026-02-03,,true
3,"Oake, Maren",Port Lumen,2026-02-20,75.00,false
`;

@Component({
  selector: 'app-csv-page',
  imports: [DataInput, TableConverter, ToolPage],
  template: `
    <app-tool-page [tool]="tool">
      <app-data-input
        heading="Your CSV"
        hint="Paste CSV, or cells copied from a spreadsheet"
        accept=".csv,.tsv,.txt,text/csv"
        [(text)]="text"
        (opened)="tableName.set($event)"
      />
      <label class="mt-3 inline-flex items-center gap-2 font-bold text-ink-700">
        <input
          type="checkbox"
          class="h-5 w-5 accent-cobalt"
          [checked]="hasHeader()"
          (change)="hasHeader.set($any($event.target).checked)"
        />
        The first row has column names
      </label>
      <app-table-converter [source]="source()" [(tableName)]="tableName" />
    </app-tool-page>
  `,
})
export class CsvPage {
  protected readonly tool = CSV_TO_SQL;
  protected readonly text = signal(EXAMPLE);
  protected readonly hasHeader = signal(true);
  protected readonly tableName = signal('customers');
  protected readonly source = computed(() => readCsv(this.text(), this.hasHeader()));
}
