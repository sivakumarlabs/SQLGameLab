import { Component, computed, signal } from '@angular/core';
import { EXCEL_TO_SQL } from '../../content/tools';
import { WorkbookSheet, readSheet, readWorkbook } from '../../core/tools/read-excel';
import { ToolPage } from '../../shared/tool-page';
import { FileDrop } from './file-drop';
import { TableConverter } from './table-converter';

const day = (text: string) => new Date(`${text}T00:00:00Z`);
const EXAMPLE: WorkbookSheet = {
  name: 'Customers',
  rows: [
    ['ID', 'Name', 'City', 'Joined on', 'Balance'],
    [1, 'Ines Calloway', 'Port Lumen', day('2026-01-14'), 120.5],
    [2, 'Dov Harrick', 'Calderra', day('2026-02-03'), null],
    [3, 'Maren Oake', 'Port Lumen', day('2026-02-20'), 75],
  ],
};

/** A sheet turns into far more text as SQL, so this is lower than on the query page. */
const MAX_MB = 20;

@Component({
  selector: 'app-excel-page',
  imports: [FileDrop, TableConverter, ToolPage],
  template: `
    <app-tool-page [tool]="tool">
      <app-file-drop
        label="Open an Excel file"
        detail="or drop an .xlsx file here. It stays on your device."
        accept=".xlsx,.xlsm"
        (opened)="open($event[0])"
      />
      <p class="mt-3 text-ink-700" role="status">{{ notice() }}</p>
      @if (problem()) {
        <p class="mt-3 rounded-lg border-l-4 border-redpen bg-white p-4" role="alert">
          {{ problem() }}
        </p>
      }
      <div class="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3 font-bold text-ink-700">
        @if (sheets().length > 1) {
          <label class="flex items-center gap-2">
            Sheet
            <select
              class="max-w-60 rounded-lg border-2 border-ink-200 bg-white px-3 py-2"
              (change)="choose(+$any($event.target).value)"
            >
              @for (s of sheets(); track $index) {
                <option [value]="$index" [selected]="$index === chosen()">{{ s.name }}</option>
              }
            </select>
          </label>
        }
        <label class="flex items-center gap-2">
          <input
            type="checkbox"
            class="h-5 w-5 accent-cobalt"
            [checked]="hasHeader()"
            (change)="hasHeader.set($any($event.target).checked)"
          />
          The first row has column names
        </label>
      </div>
      <app-table-converter [source]="source()" [(tableName)]="tableName" />
    </app-tool-page>
  `,
})
export class ExcelPage {
  protected readonly tool = EXCEL_TO_SQL;
  protected readonly sheets = signal<WorkbookSheet[]>([EXAMPLE]);
  protected readonly chosen = signal(0);
  protected readonly hasHeader = signal(true);
  protected readonly tableName = signal('customers');
  protected readonly notice = signal('This is an example. Open a file to convert your own.');
  protected readonly problem = signal('');
  protected readonly source = computed(() =>
    readSheet(this.sheets()[this.chosen()]!.rows, this.hasHeader()),
  );

  private latest: File | null = null;

  protected async open(file: File | undefined): Promise<void> {
    if (!file) return;
    this.latest = file;
    this.problem.set('');
    if (file.size > MAX_MB * 1024 * 1024) {
      this.problem.set(`This file is over ${MAX_MB} MB, which is too large for a browser tab.`);
      return;
    }
    this.notice.set(`Reading ${file.name}…`);
    try {
      const sheets = await readWorkbook(file);
      if (this.latest !== file) return;
      this.sheets.set(sheets);
      this.chosen.set(0);
      this.tableName.set(sheets.length === 1 ? file.name.replace(/\.[^.]*$/, '') : sheets[0]!.name);
      this.notice.set(`${file.name} is open.`);
    } catch (e) {
      if (this.latest !== file) return;
      this.notice.set('');
      this.problem.set((e as Error).message);
    }
  }

  protected choose(index: number): void {
    this.chosen.set(index);
    this.tableName.set(this.sheets()[index]!.name);
  }
}
