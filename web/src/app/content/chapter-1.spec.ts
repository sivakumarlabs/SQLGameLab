import { PGlite } from '@electric-sql/pglite';
import { checkAnswer } from '../core/levels/check-answer';
import { pgliteParsers, resetDatabase, runQuery } from '../core/sql/run-sql';
import { CHAPTERS } from './chapter-1';

/** Runs every level's solution on real PostgreSQL to prove the content is solvable. */
describe('chapter content', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite({ parsers: pgliteParsers });
    await db.waitReady;
  }, 60_000);

  afterAll(async () => {
    await db.close();
  });

  for (const chapter of CHAPTERS) {
    it(`${chapter.id}: has unique level ids`, () => {
      const ids = chapter.levels.map((l) => l.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    for (const level of chapter.levels) {
      it(`${level.id}: solution runs, returns rows and passes its own check`, async () => {
        await resetDatabase(db, chapter.seedSql);
        const outcome = await runQuery(db, level.solutionSql);
        expect(outcome.ok).toBe(true);
        if (!outcome.ok) return;
        expect(outcome.result.rows.length).toBeGreaterThan(0);
        expect(checkAnswer(outcome.result, outcome.result, level.ordered).correct).toBe(true);
        expect(level.hints.length).toBeGreaterThan(0);
      });
    }
  }

  it('level 1 starter query already solves level 1', async () => {
    const chapter = CHAPTERS[0]!;
    const level = chapter.levels[0]!;
    await resetDatabase(db, chapter.seedSql);
    const actual = await runQuery(db, level.starterSql);
    const expected = await runQuery(db, level.solutionSql);
    expect(actual.ok && expected.ok && checkAnswer(actual.result, expected.result).correct).toBe(
      true,
    );
  });

  it('rolls back learner changes between runs', async () => {
    await resetDatabase(db, CHAPTERS[0]!.seedSql);
    await runQuery(db, 'DELETE FROM ships;');
    const after = await runQuery(db, 'SELECT count(*) FROM ships;');
    expect(after.ok && after.result.rows[0]![0]).toBe(8);
  });

  it('returns Postgres errors with a position', async () => {
    const outcome = await runQuery(db, 'SELECT nme FROM ships;');
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.error.message).toContain('nme');
      expect(outcome.error.position).toBe(8);
    }
  });
});
