import { PGlite } from '@electric-sql/pglite';
import { pgliteParsers } from '../sql/run-sql';
import { ColumnKind, ReadOutcome, detectKind } from './data-table';
import { readValues, toInList } from './in-list';
import { readCsv } from './read-csv';
import { readJson } from './read-json';
import {
  POSTGRES_RESERVED,
  SqlTarget,
  canBeKey,
  cleanName,
  columnNames,
  tableToSql,
} from './table-to-sql';

function columnsOf(outcome: ReadOutcome) {
  if (outcome.kind !== 'table') throw new Error(JSON.stringify(outcome));
  return outcome.columns;
}
const kinds = (outcome: ReadOutcome) => columnsOf(outcome).map((c) => c.kind);
const sqlFor = (outcome: ReadOutcome, target: SqlTarget, primaryKey: number | null = null) =>
  tableToSql(columnsOf(outcome), { target, tableName: 't', createTable: true, primaryKey });

describe('detectKind', () => {
  it.each<[(string | null)[], ColumnKind]>([
    [['1', '-20', null], 'integer'],
    [['1', '3000000000'], 'bigint'],
    [['1', '99999999999999999999'], 'decimal'],
    [['1', '2.50'], 'decimal'],
    [['007', '12'], 'text'],
    [['true', 'FALSE'], 'boolean'],
    [['yes', 'no'], 'text'],
    [['2026-02-28'], 'date'],
    [['2026-02-30'], 'text'],
    [['01/02/2026'], 'text'],
    [['2026-02-28 10:15', '2026-02-28T10:15:30.5'], 'timestamp'],
    [['2026-02-28T10:15:30Z'], 'timestamptz'],
    [['1', '2026-02-28'], 'text'],
    [[null, null], 'text'],
  ])('%j is %s', (values, kind) => {
    expect(detectKind(values)).toBe(kind);
  });
});

describe('readCsv', () => {
  it('finds the separator, including cells pasted from a spreadsheet', () => {
    expect(kinds(readCsv('a\tb\n1\tx', true))).toEqual(['integer', 'text']);
    expect(kinds(readCsv('a;b\n1,5;x', true))).toEqual(['text', 'text']);
  });

  it('reads quoted commas and line breaks, and turns blanks into missing values', () => {
    const [name, note] = columnsOf(readCsv('\uFEFFname,note\n"Oake, M","one\ntwo"\nTeo,', true));
    expect(name).toMatchObject({ name: 'name', values: ['Oake, M', 'Teo'] });
    expect(note!.values).toEqual(['one\ntwo', null]);
  });

  it('names columns itself when there is no header', () => {
    expect(columnsOf(readCsv('1,2', false)).map((c) => c.name)).toEqual(['column_1', 'column_2']);
  });

  it('warns about uneven rows and refuses broken quotes', () => {
    expect(readCsv('a,b\n1\n2,3', true)).toMatchObject({
      warning: expect.stringContaining('1 row'),
    });
    expect(readCsv('a,b\n"1,2', true).kind).toBe('failed');
    expect(readCsv('a,b', true).kind).toBe('failed');
    expect(readCsv(' \n', true).kind).toBe('empty');
  });
});

describe('readJson', () => {
  it('takes types from the JSON, so text that looks like a number stays text', () => {
    const json = '[{"a":1,"b":"1","c":{"d":[1]},"e":true},{"a":2.5,"f":"2026-01-01"}]';
    expect(kinds(readJson(json))).toEqual(['decimal', 'text', 'json', 'boolean', 'date']);
  });

  it('accepts a wrapped list, one object, plain values and JSON Lines', () => {
    expect(readJson('{"total":2,"users":[{"id":1},{"id":2}]}')).toMatchObject({ rowCount: 2 });
    expect(readJson('{"id":1}')).toMatchObject({ rowCount: 1 });
    expect(columnsOf(readJson('[1,2]'))[0]!.name).toBe('value');
    expect(readJson('{"id":1}\n{"id":2}')).toMatchObject({ rowCount: 2 });
  });

  it('keeps large whole numbers exact', () => {
    expect(columnsOf(readJson('[{"id":9007199254740993}]'))[0]!.values).toEqual([
      '9007199254740993',
    ]);
  });

  it('explains what is wrong', () => {
    expect(readJson('[{]')).toMatchObject({ message: expect.stringContaining('not valid JSON') });
    expect(readJson('[]')).toMatchObject({ message: expect.stringContaining('no rows') });
    expect(readJson('')).toEqual({ kind: 'empty' });
  });
});

describe('tableToSql', () => {
  const sample = readCsv(
    'id,Full Name,on,ok,at\n1,"O\'Neil \\ é",1.25,true,2026-01-02T03:04',
    true,
  );

  it('writes each database its own types, names and values', () => {
    expect(sqlFor(sample, 'mysql', 0)).toBe(
      'CREATE TABLE `t` (\n  `id` integer PRIMARY KEY,\n  `full_name` varchar(100),\n' +
        '  `on` decimal(5, 2),\n  `ok` boolean,\n  `at` datetime(6)\n);\n\n' +
        'INSERT INTO `t` (`id`, `full_name`, `on`, `ok`, `at`) VALUES\n' +
        "  (1, 'O''Neil \\\\ é', 1.25, TRUE, '2026-01-02 03:04');\n",
    );
    expect(sqlFor(sample, 'sqlserver')).toContain(
      "(1, N'O''Neil \\ é', 1.25, 1, N'2026-01-02T03:04')",
    );
    expect(sqlFor(sample, 'sqlite')).toContain('"ok" integer');
    expect(sqlFor(sample, 'postgresql')).toContain('  "on" numeric');
  });

  it('starts a new INSERT every 500 rows', () => {
    const csv = 'n\n' + Array.from({ length: 1001 }, (_, i) => i).join('\n');
    expect(sqlFor(readCsv(csv, true), 'sqlserver').match(/INSERT INTO/g)).toHaveLength(3);
  });

  it('makes safe, unique column names', () => {
    const names = ['Order Date', 'order-date', '', '"; DROP TABLE x; --', 'Straße', '名前'];
    expect(columnNames(names.map((name) => ({ name })))).toEqual([
      'order_date',
      'order_date_2',
      'column_3',
      'drop_table_x',
      'straße',
      '名前',
    ]);
    expect(new TextEncoder().encode(cleanName('名'.repeat(50))).length).toBeLessThanOrEqual(60);
  });

  it('offers only columns with a different value in every row as the key', () => {
    const csv = 'a,b,c\n1,x,1\n2,X,\n3,z,3';
    expect(columnsOf(readCsv(csv, true)).map(canBeKey)).toEqual([true, false, false]);
  });
});

describe('converted data in real PostgreSQL', () => {
  let db: PGlite;
  beforeAll(async () => {
    db = new PGlite({ parsers: pgliteParsers });
    await db.waitReady;
  }, 60_000);
  afterAll(() => db.close());
  afterEach(() => db.exec('DROP TABLE IF EXISTS t'));

  const load = async (outcome: ReadOutcome) => {
    await db.exec(sqlFor(outcome, 'postgresql', 0));
    return (await db.query('SELECT * FROM t', [], { rowMode: 'array' })).rows;
  };

  it('stores a CSV without changing a value', async () => {
    const csv =
      'id,when,at,zip,note,big\n' +
      '1,2026-01-14,2026-01-14 09:30:00,00123,"it\'s ""quoted"" \\n, ok",3000000000\n' +
      '2,,,99,"two\nlines; DROP TABLE t; --",\n';
    expect(await load(readCsv(csv, true))).toEqual([
      [1, '2026-01-14', '2026-01-14 09:30:00', '00123', 'it\'s "quoted" \\n, ok', 3000000000],
      [2, null, null, '99', 'two\nlines; DROP TABLE t; --', null],
    ]);
  });

  it('stores JSON, with nested values as jsonb', async () => {
    const json = '[{"id":1,"tags":["it\'s",{"n":null}],"at":"2026-01-01T00:00:00Z"},{"id":2}]';
    const rows = await load(readJson(json));
    expect(rows).toEqual([
      [1, ["it's", { n: null }], expect.stringContaining('2026-01-01')],
      [2, null, null],
    ]);
  });

  it('quotes every word PostgreSQL reserves', async () => {
    const { rows } = await db.query<{ word: string }>(
      "SELECT word FROM pg_get_keywords() WHERE catcode IN ('R', 'T')",
    );
    expect(rows.map((r) => r.word).filter((w) => !POSTGRES_RESERVED.has(w))).toEqual([]);
  });

  it('finds the listed values, whatever quotes they hold', async () => {
    await db.exec("CREATE TABLE t (city text); INSERT INTO t VALUES ('Smith''s Landing'), ('b')");
    const { sql } = toInList("Smith's Landing\nx, y", {
      column: 'city',
      alwaysQuote: false,
      removeDuplicates: true,
      splitForOracle: false,
    });
    expect((await db.query(`SELECT city FROM t WHERE ${sql}`)).rows).toHaveLength(1);
  });
});

describe('toInList', () => {
  const options = {
    column: 'id',
    alwaysQuote: false,
    removeDuplicates: true,
    splitForOracle: false,
  };

  it('splits one line on commas, and many lines only on line breaks', () => {
    expect(readValues('1, 2;3\t4')).toEqual(['1', '2', '3', '4']);
    expect(readValues("Lima, Peru\n'Oslo',\r\n\n")).toEqual(['Lima, Peru', 'Oslo']);
  });

  it('leaves numbers bare unless one value is text', () => {
    expect(toInList('3\n1\n3', options)).toEqual({
      sql: 'id IN (3, 1)',
      count: 2,
      duplicates: 1,
    });
    expect(toInList('1\n007', options).sql).toBe("id IN ('1', '007')");
    expect(toInList('1', { ...options, alwaysQuote: true, column: ' ' }).sql).toBe("id IN ('1')");
    expect(toInList(' ', options).sql).toBe('');
  });

  it('splits long lists for Oracle', () => {
    const text = Array.from({ length: 1001 }, (_, i) => i).join('\n');
    const { sql } = toInList(text, { ...options, splitForOracle: true });
    expect(sql).toMatch(/^\(id IN \(0, .*\)\n {2}OR id IN \(1000\)\)$/);
  });
});
