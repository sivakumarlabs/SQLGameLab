import { PGlite } from '@electric-sql/pglite';
import { EDITOR_DATABASES } from '../../content/editor-databases';
import { POSTGRESQL_EDITOR } from '../../content/tools';
import { pgliteParsers, resetDatabase, runQuery } from '../sql/run-sql';
import { readShareLink, toShareLink } from './editor-share';

describe('share links', () => {
  const page = 'https://sqlgamelab.com/tools/postgresql-online-editor';

  it('carries the database and the SQL, whatever characters it holds', () => {
    const query = { database: 'railway' as const, sql: "SELECT 'é 😀 #?&'\n-- done" };
    const link = toShareLink(page, query)!;
    expect(link).toMatch(/^[\x21-\x7e]+$/);
    expect(readShareLink(new URL(link).hash)).toEqual(query);
  });

  it('refuses links too long to send', () => {
    expect(toShareLink(page, { database: 'empty', sql: 'x'.repeat(9000) })).toBeNull();
  });

  it.each([
    '',
    '#schema=abc',
    '#sql=',
    '#sql=%%%',
    '#sql=bnVsbA',
    '#sql=WyJub3BlIiwiU0VMRUNUIDEiXQ',
  ])('ignores %j', (hash) => {
    expect(readShareLink(hash)).toBeNull();
  });
});

describe('online editor databases', () => {
  let db: PGlite;
  beforeAll(async () => {
    db = new PGlite({ parsers: pgliteParsers });
    await db.waitReady;
  }, 60_000);
  afterAll(() => db.close());

  it.each(EDITOR_DATABASES.map((d) => d.label))('%s: the example returns rows', async (label) => {
    const { seedSql, exampleSql } = EDITOR_DATABASES.find((d) => d.label === label)!;
    await resetDatabase(db, seedSql);
    const outcome = await runQuery(db, exampleSql, undefined, true);
    expect(outcome).toMatchObject({ ok: true });
    if (outcome.ok) expect(outcome.result.rows.length).toBeGreaterThan(1);
  });

  it('runs the PostgreSQL version the page names', async () => {
    const { rows } = await db.query<{ server_version: string }>('SHOW server_version');
    const major = rows[0]!.server_version.split('.')[0];
    expect(POSTGRESQL_EDITOR.questions[0]!.a).toContain(`PostgreSQL ${major}.`);
  });

  it.each([
    ['a failed transaction', 'BEGIN; SELECT 1/0;'],
    ['an open transaction', 'BEGIN; CREATE TABLE a (i int);'],
    [
      'another schema and settings',
      'CREATE SCHEMA x; CREATE TABLE x.a (i int); SET search_path = x;',
    ],
    ['a role without rights', 'CREATE ROLE guest; SET ROLE guest;'],
    ['no public schema', 'DROP SCHEMA public CASCADE;'],
  ])('resets cleanly after %s', async (_name, sql) => {
    await runQuery(db, sql, undefined, true);
    await resetDatabase(db, 'CREATE TABLE a (i int); INSERT INTO a VALUES (7);');
    const outcome = await runQuery(db, 'SELECT * FROM a');
    expect(outcome).toMatchObject({ ok: true, result: { rows: [[7]] } });
    const schemas = await db.query("SELECT 1 FROM pg_namespace WHERE nspname = 'x'");
    expect(schemas.rows).toHaveLength(0);
  });
});
