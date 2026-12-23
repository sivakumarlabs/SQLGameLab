import { PGlite } from '@electric-sql/pglite';
import { pgliteParsers, resetDatabase, runQuery } from './run-sql';
import { splitStatements } from './split-statements';

describe('splitStatements', () => {
  it('splits on top-level semicolons and drops empty pieces', () => {
    expect(splitStatements('SELECT 1; SELECT 2;;\n')).toEqual(['SELECT 1', 'SELECT 2']);
  });

  it('ignores semicolons in strings, identifiers, dollar quotes and comments', () => {
    const sql = `SELECT 'a;b', "x;y" FROM t; -- note; here
/* block; */ SELECT $$c;d$$; SELECT $fn$e;f$fn$`;
    expect(splitStatements(sql)).toEqual([
      `SELECT 'a;b', "x;y" FROM t`,
      `-- note; here\n/* block; */ SELECT $$c;d$$`,
      'SELECT $fn$e;f$fn$',
    ]);
  });

  it('drops a trailing comment-only piece', () => {
    expect(splitStatements('SELECT 1;\n-- done')).toEqual(['SELECT 1']);
  });
});

describe('runQuery with several statements', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite({ parsers: pgliteParsers });
    await db.waitReady;
    await resetDatabase(db, 'CREATE TABLE pets (id int, name text);');
  }, 60_000);

  afterAll(async () => {
    await db.close();
  });

  it('returns one result per statement, in order, labelled with its SQL', async () => {
    const outcome = await runQuery(
      db,
      "INSERT INTO pets VALUES (1, 'Rex'), (2, 'Tom');\nSELECT name FROM pets ORDER BY id;\nSELECT count(*) AS n FROM pets;",
      500,
      true,
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.results).toHaveLength(3);
    const [insert, names, count] = outcome.results;
    expect(insert.command).toBe('INSERT');
    expect(insert.affectedRows).toBe(2);
    expect(insert.statement).toBe("INSERT INTO pets VALUES (1, 'Rex'), (2, 'Tom')");
    expect(names.rows).toEqual([['Rex'], ['Tom']]);
    expect(count.columns).toEqual(['n']);
    expect(outcome.result).toBe(count);
  });

  it('leaves a single statement unlabelled', async () => {
    const outcome = await runQuery(db, 'SELECT 1 AS one');
    expect(outcome.ok && outcome.results.length).toBe(1);
    expect(outcome.ok && outcome.result.statement).toBeUndefined();
  });
});
