import { Component, computed, signal } from '@angular/core';
import { JSON_TO_SQL } from '../../content/tools';
import { readJson } from '../../core/tools/read-json';
import { ToolPage } from '../../shared/tool-page';
import { DataInput } from './data-input';
import { TableConverter } from './table-converter';

const EXAMPLE = `[
  { "id": 1, "name": "Copper kettle", "price": 39.5, "tags": ["kitchen", "gift"] },
  { "id": 2, "name": "Rope lamp", "price": 64, "tags": [], "sold_out": true }
]
`;

@Component({
  selector: 'app-json-page',
  imports: [DataInput, TableConverter, ToolPage],
  template: `
    <app-tool-page [tool]="tool">
      <app-data-input
        heading="Your JSON"
        hint="Paste a JSON list of objects"
        accept=".json,.jsonl,.ndjson,application/json"
        [(text)]="text"
        (opened)="tableName.set($event)"
      />
      <app-table-converter [source]="source()" [(tableName)]="tableName" />
    </app-tool-page>
  `,
})
export class JsonPage {
  protected readonly tool = JSON_TO_SQL;
  protected readonly text = signal(EXAMPLE);
  protected readonly tableName = signal('products');
  protected readonly source = computed(() => readJson(this.text()));
}
