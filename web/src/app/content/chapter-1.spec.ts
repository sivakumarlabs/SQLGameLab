import { PGlite } from '@electric-sql/pglite';
import { checkAnswer } from '../core/levels/check-answer';
import { pgliteParsers, resetDatabase, runQuery } from '../core/sql/run-sql';
import { CHAPTERS } from './chapters';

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

  it('has level ids that are unique across the whole story', () => {
    const ids = CHAPTERS.flatMap((c) => c.levels.map((l) => l.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps the ships and harbor log the same in every chapter', async () => {
    const snapshot = async (seed: string) => {
      await resetDatabase(db, seed);
      const ships = await runQuery(db, 'SELECT * FROM ships ORDER BY id;');
      const log = await runQuery(db, 'SELECT * FROM harbor_log ORDER BY id;');
      return JSON.stringify([ships.ok && ships.result.rows, log.ok && log.result.rows]);
    };
    const first = await snapshot(CHAPTERS[0]!.seedSql);
    for (const chapter of CHAPTERS.slice(1)) {
      expect(await snapshot(chapter.seedSql)).toBe(first);
    }
  });

  it('chapter 2 clues point to the story the takeaways tell', async () => {
    const chapter = CHAPTERS.find((c) => c.id === 'c2')!;
    await resetDatabase(db, chapter.seedSql);
    const rows = async (id: string) => {
      const level = chapter.levels.find((l) => l.id === id)!;
      const outcome = await runQuery(db, level.solutionSql);
      return outcome.ok ? outcome.result.rows.map((r) => r.map(String).join(' | ')) : [];
    };
    expect(await rows('c2-05')).toEqual(['Grey Gull', 'Copper Kettle']);
    expect((await rows('c2-07')).filter((r) => r.includes('23:40'))).toHaveLength(2);
    expect(await rows('c2-08')).toContainEqual(
      expect.stringMatching(/^Seagull's Wake \| lamp oil \| 140 \| Wynn Calder/),
    );
    expect(await rows('c2-10')).toEqual(['Nell Garrow']);
  });

  it('chapter 3 clues point to the story the takeaways tell', async () => {
    const chapter = CHAPTERS.find((c) => c.id === 'c3')!;
    await resetDatabase(db, chapter.seedSql);
    const rows = async (id: string) => {
      const level = chapter.levels.find((l) => l.id === id)!;
      const outcome = await runQuery(db, level.solutionSql);
      return outcome.ok ? outcome.result.rows.map((r) => r.map(String).join(' | ')) : [];
    };
    expect(await rows('c3-01')).toEqual(['4']);
    expect(await rows('c3-05')).toContain('Corvin Ashe | 140');
    expect(await rows('c3-06')).toEqual(['lamp oil | 5']);
    expect((await rows('c3-09'))[1]).toBe('Corvin Ashe | 6300');
    expect(await rows('c3-10')).toEqual(["Corvin Ashe | Fennmouth | Seagull's Wake"]);
  });

  it('chapter 4 clues point to the story the takeaways tell', async () => {
    const chapter = CHAPTERS.find((c) => c.id === 'c4')!;
    await resetDatabase(db, chapter.seedSql);
    const rows = async (id: string) => {
      const level = chapter.levels.find((l) => l.id === id)!;
      const outcome = await runQuery(db, level.solutionSql);
      return outcome.ok ? outcome.result.rows.map((r) => r.map(String).join(' | ')) : [];
    };
    expect(await rows('c4-01')).toContain('Corvin Ashe');
    expect(await rows('c4-02')).toEqual(['Mirela Voss']);
    expect(await rows('c4-04')).toHaveLength(4);
    expect((await rows('c4-08')).sort()).toEqual(['Nell Garrow', 'Otto Grieve', 'Wynn Calder']);
    expect(await rows('c4-10')).toEqual(['Mirela Voss']);
  });

  it('chapter 5 clues point to the story the takeaways tell', async () => {
    const chapter = CHAPTERS.find((c) => c.id === 'c5')!;
    await resetDatabase(db, chapter.seedSql);
    const rows = async (id: string) => {
      const level = chapter.levels.find((l) => l.id === id)!;
      const outcome = await runQuery(db, level.solutionSql);
      return outcome.ok ? outcome.result.rows.map((r) => r.map(String).join(' | ')) : [];
    };
    expect(await rows('c5-04')).toContain('5 | 5');
    expect(await rows('c5-08')).toContain('2026-03-20 | 31 | 27');
    expect(await rows('c5-09')).toContain('Mirela Voss | 3 | 3');
    expect(await rows('c5-10')).toEqual(['2026-03-20 | Mirela Voss | lamp oil']);
  });

  it('chapter 6 cleans the exhibits the way the takeaways say', async () => {
    const chapter = CHAPTERS.find((c) => c.id === 'c6')!;
    await resetDatabase(db, chapter.seedSql);
    const rows = async (id: string) => {
      const level = chapter.levels.find((l) => l.id === id)!;
      const outcome = await runQuery(db, level.solutionSql);
      return outcome.ok ? outcome.result.rows.map((r) => r.map(String).join(' | ')) : [];
    };
    expect((await rows('c6-02')).sort()).toEqual([
      'Esterhal Quay | 1',
      'Fennmouth | 7',
      'Norvane Sound | 1',
      'Port Lumen | 4',
    ]);
    expect(await rows('c6-06')).toContain('lamp oil sample | 2');
    expect(await rows('c6-08')).toHaveLength(4);
    const bundle = await rows('c6-10');
    expect(bundle[0]).toBe(
      'Exhibit 8: bank draft to Nell Garrow | Fennmouth | 10 March 2026 | document',
    );
    expect(bundle).toContain('Exhibit 1: great lens | Fennmouth | 24 March 2026 | heavy');
  });

  it('chapter 7 changes the records the way the takeaways say', async () => {
    const chapter = CHAPTERS.find((c) => c.id === 'c7')!;
    await resetDatabase(db, chapter.seedSql);
    const rows = async (id: string) => {
      const level = chapter.levels.find((l) => l.id === id)!;
      const outcome = await runQuery(db, level.solutionSql);
      return outcome.ok ? outcome.result.rows.map((r) => r.map(String).join(' | ')) : [];
    };
    expect(await rows('c7-03')).toEqual(['Nell Garrow', 'Bram Tully', 'Wynn Calder']);
    expect(await rows('c7-05')).toContain('logbook | 5');
    expect(await rows('c7-08')).toEqual(['lamp mechanism | repaired', 'storm shutters | new']);
    expect(await rows('c7-09')).toContain('lamp room | 4');
    expect(await rows('c7-10')).toEqual(['storm lantern', 'paraffin lamp']);
    // Changes are rolled back, so the next run starts from the seed again.
    expect(await rows('c7-07')).toHaveLength(3);
    expect(await rows('c7-07')).toHaveLength(3);
  });

  it('every solution gives the same result when run twice', async () => {
    for (const chapter of CHAPTERS) {
      await resetDatabase(db, chapter.seedSql);
      for (const level of chapter.levels) {
        const first = await runQuery(db, level.solutionSql);
        const second = await runQuery(db, level.solutionSql);
        expect(first.ok && second.ok && first.result.rows, level.id).toEqual(
          second.ok && second.result.rows,
        );
      }
    }
  });

  it('no starter query already solves its level', async () => {
    for (const chapter of CHAPTERS) {
      await resetDatabase(db, chapter.seedSql);
      for (const level of chapter.levels.slice(chapter === CHAPTERS[0] ? 1 : 0)) {
        const actual = await runQuery(db, level.starterSql);
        const expected = await runQuery(db, level.solutionSql);
        const solved =
          actual.ok &&
          expected.ok &&
          checkAnswer(actual.result, expected.result, level.ordered).correct;
        expect(solved, level.id).toBe(false);
      }
    }
  });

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
