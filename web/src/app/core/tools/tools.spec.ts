import { routes } from '../../app.routes';
import { TOOLS } from '../../content/tools';
import { findQuiz } from '../../content/quizzes';
import { DEFAULT_STYLE, FORMAT_LANGUAGES, formatSql, parseStyle } from './format-sql';
import { checkSyntax } from './syntax-checker';
import * as parser from 'libpg-query';
import { minifySql } from './minify-sql';
import { CHAPTERS } from '../../content/chapters';
import { DAILY_PUZZLES } from '../../content/daily-puzzles';
import { DATASETS } from '../../content/datasets';
import { DRILLS, TOPICS, findDrill } from '../../content/drills';
import { isOneSlipAway } from './syntax-tip';

describe('tool pages', () => {
  it.each(TOOLS.map((t) => t.slug))('%s has a route with its search text', (slug) => {
    const tool = TOOLS.find((t) => t.slug === slug)!;
    const route = routes.find((r) => r.path === `tools/${slug}`);
    expect(route?.title).toBe(tool.title);
    expect(route?.data?.['description']).toBe(tool.description);
  });

  it('links to lessons that exist', () => {
    for (const { link } of TOOLS.flatMap((t) => t.learn)) {
      const [, area, id] = link.split('/');
      if (!id) expect(routes.map((r) => r.path)).toContain(area);
      else if (area === 'practice')
        expect(findDrill(id) ?? TOPICS.find((t) => t.slug === id) ?? null, link).not.toBeNull();
      else if (area === 'quiz') expect(findQuiz(id), link).not.toBeNull();
      else throw new Error(`Unexpected link ${link}`);
    }
  });
});

describe('formatSql', () => {
  it('indents and uppercases', () => {
    const out = formatSql("select a, count(*) from t where b = 'from' group by a", DEFAULT_STYLE);
    expect(out).toEqual({
      ok: true,
      sql: "SELECT\n  a,\n  count(*)\nFROM\n  t\nWHERE\n  b = 'from'\nGROUP BY\n  a",
    });
  });

  it('follows the chosen style', () => {
    const out = formatSql('SELECT 1', { ...DEFAULT_STYLE, keywordCase: 'lower', indent: 'tab' });
    expect(out).toEqual({ ok: true, sql: 'select\n\t1' });
  });

  it('accepts every dialect in the menu', () => {
    expect(FORMAT_LANGUAGES).toHaveLength(11);
    for (const { id } of FORMAT_LANGUAGES) {
      expect(formatSql('select 1', { ...DEFAULT_STYLE, language: id }).ok, id).toBe(true);
    }
  });

  it('explains SQL it cannot read in one sentence', () => {
    const out = formatSql('select (1', DEFAULT_STYLE);
    expect(out.ok).toBe(false);
    if (!out.ok) {
      expect(out.message).toContain('near line 1');
      expect(out.message).not.toContain('based on');
    }
  });

  it('ignores damaged or unknown saved styles', () => {
    expect(parseStyle('{oops')).toEqual(DEFAULT_STYLE);
    expect(parseStyle('null')).toEqual(DEFAULT_STYLE);
    expect(parseStyle('{"language":"klingon","indent":"4"}')).toEqual({
      ...DEFAULT_STYLE,
      indent: '4',
    });
  });
});

describe('checkSyntax', () => {
  beforeAll(() => parser.loadModule());

  it('accepts valid PostgreSQL and counts statements', () => {
    const sql = "SELECT data->>'a' FROM t; WITH x AS (SELECT 1) SELECT * FROM x;";
    expect(checkSyntax(parser, sql)).toEqual({ kind: 'valid', statements: 2 });
  });

  it('treats blank text and comments as empty', () => {
    expect(checkSyntax(parser, '  \n')).toEqual({ kind: 'empty' });
    expect(checkSyntax(parser, '-- nothing here')).toEqual({ kind: 'empty' });
  });

  it('reports line and column, counting emoji as the editor does', () => {
    const sql = "SELECT '😀',\nFROM t";
    expect(checkSyntax(parser, sql)).toMatchObject({
      kind: 'invalid',
      line: 2,
      column: 1,
      error: { position: sql.indexOf('FROM') + 1 },
    });
  });

  it.each([
    ['SELECT a, FROM t', 'comma'],
    ['CREATE TABLE t (id int PRIMARY KEY,)', 'comma'],
    ['SELECT * FORM users', 'FROM'],
    ['SELECT * FROM t WHER x = 1', 'WHERE'],
    ['SELCT 1', 'SELECT'],
    ['SELECT `a` FROM t', 'Backticks'],
    ['SELECT [a] FROM t', 'Square brackets'],
    ['SELECT TOP 5 * FROM t', 'TOP'],
    ['SELECT a FROM t LIMIT 5, 10', 'OFFSET'],
    ['CREATE TABLE t (id int AUTO_INCREMENT PRIMARY KEY)', 'IDENTITY'],
    ["SELECT 'abc", 'closing quote'],
    ["SELECT * FROM t WHERE a = 'it's'", 'Double the quote'],
    ['INSERT INTO t VALUES (1, 2', 'stops too early'],
  ])('gives a tip for %s', (sql, tip) => {
    const out = checkSyntax(parser, sql);
    expect(out.kind).toBe('invalid');
    if (out.kind === 'invalid') expect(out.tip).toContain(tip);
  });

  it('gives no tip rather than a wrong one', () => {
    expect(checkSyntax(parser, 'SELECT a b c FROM t')).toMatchObject({
      kind: 'invalid',
      tip: null,
    });
  });
});

describe('isOneSlipAway', () => {
  it.each([
    ['form', 'from', true],
    ['wher', 'where', true],
    ['wheree', 'where', true],
    ['whare', 'where', true],
    ['from', 'from', false],
    ['users', 'where', false],
  ])('%s and %s: %s', (a, b, expected) => {
    expect(isOneSlipAway(a, b)).toBe(expected);
  });
});

describe('minifySql', () => {
  beforeAll(() => parser.loadModule());
  const pg = (sql: string) => minifySql(sql, { mysql: false });
  const mysql = (sql: string) => minifySql(sql, { mysql: true });

  /** What PostgreSQL understood, without the positions of each word. */
  const meaning = (sql: string) =>
    JSON.stringify(parser.parseSync(sql), (key, value) =>
      /location$|^stmt_len$|list_(start|end)$/.test(key) ? undefined : value,
    );

  it.each([
    ['SELECT a , b\n  FROM t -- note\nWHERE a = 1 ;', 'SELECT a,b FROM t WHERE a=1;'],
    [
      'SELECT count( * ) FROM t /* x\n */ WHERE b IN ( 1, 2 )',
      'SELECT count(*)FROM t WHERE b IN(1,2)',
    ],
    ['SELECT \'a  -- b\' , "my  col" FROM t', 'SELECT \'a  -- b\',"my  col" FROM t'],
    ['SELECT [my  col] FROM t', 'SELECT [my  col] FROM t'],
    ['SELECT /*+ INDEX(t) */ a FROM t', 'SELECT /*+ INDEX(t) */ a FROM t'],
    ['SELECT 1 /* a /* b */ c */ , 2', 'SELECT 1,2'],
    ['SELECT 1 /* a /* b */ , 2', 'SELECT 1,2'],
    ['-- only a comment', ''],
  ])('%s', (sql, expected) => {
    expect(pg(sql)).toBe(expected);
  });

  it('follows MySQL rules for backslashes, # and brackets', () => {
    expect(mysql("SELECT 'it\\'s  ok' , 2 # note")).toBe("SELECT 'it\\'s  ok',2");
    expect(mysql('SELECT 5--1 , count (a)')).toBe('SELECT 5--1,count (a)');
  });

  it.each([
    'SELECT 1 - -2, 3 - - 4, a < -1, b >= -2, @ -5 FROM t',
    "SELECT 'one'\n  'two', E'it\\'s  -- fine', 'back\\'  , 2",
    'DO $body$ BEGIN\n  PERFORM 1; -- kept\nEND $body$  ;  SELECT $1 + 2',
    "SELECT data -> 'a' ->> 'b', (ARRAY[1, 2])  [1], x :: text FROM t WHERE NOT (a) AND (b) IS NULL",
    'SELECT a*-1, 2 * 3, "A  b" . c FROM "A  b" AS "q" WHERE a <> ALL (ARRAY [ 1 ])',
  ])('keeps the meaning of %s', (sql) => {
    expect(meaning(pg(sql))).toBe(meaning(sql));
  });

  it('keeps the meaning of every query and table in the game', () => {
    const all = [
      ...CHAPTERS.flatMap((c) => [c.seedSql, ...c.levels.map((l) => l.solutionSql)]),
      ...Object.values(DATASETS).map((d) => d.seedSql),
      ...[...DRILLS, ...DAILY_PUZZLES].map((d) => d.solutionSql),
    ];
    for (const sql of all) {
      expect(meaning(pg(sql))).toBe(meaning(sql));
      expect(pg(sql).length).toBeLessThanOrEqual(sql.length);
    }
  });
});
