import { PGlite } from '@electric-sql/pglite';
import { SAMPLE_FILES } from '../../content/sample-files';
import { importTable, pgliteParsers, resetDatabase, runQuery, toSqlError } from '../sql/run-sql';
import type { QueryResult } from '../sql/sql-types';
import { DataColumn, ReadOutcome } from './data-table';
import { describeTable, showRows, starterQueries } from './describe-table';
import { toCsv, toExcel, toJson } from './export-rows';
import { loadTable } from './load-table';
import { openFile } from './open-file';
import { SheetCell, readSheet, readWorkbook } from './read-excel';
import { cleanName } from './table-to-sql';

let db: PGlite;
beforeAll(async () => {
  db = new PGlite({ parsers: pgliteParsers });
  await db.waitReady;
}, 60_000);
beforeEach(() => resetDatabase(db, ''));
afterAll(() => db.close());

/** The same calls the worker makes. */
const engine = {
  importTable: (table: string, createSql: string, rows: Blob) =>
    importTable(db, table, createSql, rows).then(() => null, toSqlError),
};
async function query(sql: string): Promise<QueryResult> {
  const outcome = await runQuery(db, sql, undefined, true);
  if (!outcome.ok) throw new Error(`${outcome.error.message}\n${sql}`);
  return outcome.result;
}
function columnsOf(outcome: ReadOutcome): DataColumn[] {
  if (outcome.kind !== 'table') throw new Error(JSON.stringify(outcome));
  return outcome.columns;
}
const at = (text: string) => new Date(`${text}Z`);

describe('readSheet', () => {
  it('finds types from the cells, not from how they look', () => {
    const rows: SheetCell[][] = [
      ['id', 'code', 'price', 'day', 'seen', 'opens', 'ok', 'mixed'],
      [
        1,
        '42',
        0.1 + 0.2,
        at('2026-01-31T00:00:00'),
        at('2026-01-31T00:00:00'),
        at('1899-12-31T09:30:00'),
        true,
        5,
      ],
      [2, '007', 3, null, at('2026-01-31T10:14:59.9996'), null, false, 'n/a'],
    ];
    expect(columnsOf(readSheet(rows, true)).map((c) => [c.name, c.kind, ...c.values])).toEqual([
      ['id', 'integer', '1', '2'],
      ['code', 'text', '42', '007'],
      ['price', 'decimal', '0.3', '3'],
      ['day', 'date', '2026-01-31', null],
      ['seen', 'timestamp', '2026-01-31 00:00:00', '2026-01-31 10:15:00'],
      ['opens', 'text', '09:30:00', null],
      ['ok', 'boolean', 'true', 'false'],
      ['mixed', 'text', '5', 'n/a'],
    ]);
  });

  it('skips blank rows and columns, and turns formula errors into missing values', () => {
    const outcome = readSheet([[null], ['a', null, null], [1, null, 7], [null], ['#DIV/0!']], true);
    expect(outcome).toMatchObject({
      kind: 'table',
      rowCount: 2,
      columns: [
        { name: 'a', kind: 'integer', values: ['1', null] },
        { name: 'column_3', kind: 'integer', values: ['7', null] },
      ],
    });
    expect(outcome.kind === 'table' && outcome.warning).toContain('1 cell holds');
  });

  it('says so when there is nothing to convert', () => {
    expect(readSheet([[null, '']], true).kind).toBe('empty');
    expect(readSheet([['a', 'b']], true).kind).toBe('failed');
  });
});

describe('opening files', () => {
  it('explains old and damaged workbooks', async () => {
    const old = new Blob([new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0, 0])]);
    await expect(readWorkbook(old, false)).rejects.toThrow('save it as .xlsx');
    await expect(readWorkbook(new Blob(['hello']), false)).rejects.toThrow('could not be read');
  });

  it('reads CSV and JSON by their ending, and refuses other files', async () => {
    const [csv] = await openFile(new File(['a,b\n1,x'], 'My data.csv'), true);
    expect(csv).toMatchObject({ name: 'My data', rowCount: 1 });
    const [lines] = await openFile(new File(['{"a":1}\n{"a":2}'], 'log.jsonl'), true);
    expect(lines).toMatchObject({ name: 'log', rowCount: 2 });
    await expect(openFile(new File(['a\0b'], 'photo.png'), true)).rejects.toThrow('not a CSV');
    await expect(openFile(new File([''], 'a.csv'), true)).rejects.toThrow('empty');
  });
});

describe('loadTable', () => {
  const text = (...values: (string | null)[]): DataColumn => ({ name: 'v', kind: 'text', values });

  it('keeps quotes, line breaks, missing and empty values apart', async () => {
    const values = ['say "hi"', 'a,b', 'one\ntwo', null, '', '\\.', 'NULL', "it's"];
    expect(await loadTable(engine, 'select', [text(...values)])).toBeNull();
    const { rows } = await query('SELECT v FROM "select"');
    expect(rows.map((r) => r[0])).toEqual(values);
  });

  it('falls back to text when PostgreSQL refuses a value', async () => {
    const day: DataColumn = { name: 'd', kind: 'date', values: ['0000-01-01'] };
    expect(await loadTable(engine, 't', [day])).toBeNull();
    expect((await query('SELECT d FROM t')).rows).toEqual([['0000-01-01']]);
  });

  it('works after the visitor left a failed transaction open', async () => {
    await runQuery(db, 'BEGIN; SELECT 1/0;', undefined, true);
    expect(await loadTable(engine, 't', [text('x')])).toBeNull();
  });
});

describe('starter queries', () => {
  async function openSamples() {
    const tables = [];
    for (const { name, text } of SAMPLE_FILES) {
      const [table] = await openFile(new File([text], name), true);
      const sqlName = cleanName(table!.name);
      expect(await loadTable(engine, sqlName, table!.columns)).toBeNull();
      tables.push(describeTable(sqlName, table!.columns, table!.rowCount));
    }
    return tables;
  }

  it('writes questions that fit the sample files, and all of them run', async () => {
    const tables = await openSamples();
    const [sales, plants] = tables as [(typeof tables)[0], (typeof tables)[0]];
    const questions = starterQueries(sales, tables);
    expect(questions.map((q) => q.label)).toEqual([
      'Count rows by city',
      'Total amount by city',
      'Top 10 by amount',
      'Count rows by month of sold_on',
      'Rows with no note',
      'Join sales with plants',
    ]);
    const all = [...questions, ...starterQueries(plants, tables)].map((q) => q.sql);
    for (const sql of [showRows(sales), ...all]) {
      expect((await query(sql)).rows.length, sql).toBeGreaterThan(0);
    }
    expect((await query(questions[5]!.sql)).rowCount).toBe(sales.rowCount);
  });

  it('describes numbers by size and counts gaps', () => {
    const column: DataColumn = { name: 'n', kind: 'integer', values: ['9', '10', null, '9'] };
    expect(describeTable('t', [column], 4).columns[0]).toMatchObject({
      empty: 1,
      distinct: 2,
      range: ['9', '10'],
    });
  });

  it('does not add up ids or join on unrelated ids', () => {
    const id: DataColumn = { name: 'id', kind: 'integer', values: ['1', '2'] };
    const [a, b] = ['a', 'b'].map((name) => describeTable(name, [id], 2));
    expect(starterQueries(a!, [a!, b!])).toEqual([]);
  });
});

describe('downloads', () => {
  const SQL = `SELECT 1 AS id, 'a "b", c' AS name, 12.50::numeric AS price, DATE '2026-01-31' AS day,
    TIMESTAMP '2026-01-31 10:15:00' AS seen, true AS ok, NULL::text AS gap,
    12345678901234567890::numeric AS long, '{"a": [1]}'::jsonb AS extra, 2 AS id`;

  it('writes CSV', async () => {
    expect(toCsv(await query(SQL))).toBe(
      'id,name,price,day,seen,ok,gap,long,extra,id\n' +
        '1,"a ""b"", c",12.50,2026-01-31,2026-01-31 10:15:00,true,,12345678901234567890,"{""a"":[1]}",2\n',
    );
  });

  it('writes JSON with real numbers, nested values and a key for every column', async () => {
    const json = toJson(await query(SQL));
    expect(json).toContain('"long": 12345678901234567890');
    expect(JSON.parse(json)).toEqual([
      expect.objectContaining({ id: 1, id_2: 2, price: 12.5, gap: null, extra: { a: [1] } }),
    ]);
    expect(toJson(await query('SELECT 1 AS a WHERE false'))).toBe('[]\n');
  });

  it('writes a workbook that reads back the same', async () => {
    const blob = await toExcel(await query(SQL), false);
    const [sheet] = await readWorkbook(blob, false);
    const columns = columnsOf(readSheet(sheet!.rows, true));
    expect(columns.map((c) => [c.name, c.kind, c.values[0]])).toEqual([
      ['id', 'integer', '1'],
      ['name', 'text', 'a "b", c'],
      ['price', 'decimal', '12.5'],
      ['day', 'date', '2026-01-31'],
      ['seen', 'timestamp', '2026-01-31 10:15:00'],
      ['ok', 'boolean', 'true'],
      ['gap', 'text', null],
      ['long', 'text', '12345678901234567890'],
      ['extra', 'text', '{"a":[1]}'],
      ['id', 'integer', '2'],
    ]);
  });
});
