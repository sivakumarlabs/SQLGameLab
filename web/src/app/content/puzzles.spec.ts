import { PGlite } from '@electric-sql/pglite';
import { checkAnswer } from '../core/levels/check-answer';
import type { Puzzle } from '../core/levels/level';
import { pgliteParsers, resetDatabase, runQuery } from '../core/sql/run-sql';
import { DAILY_PUZZLES } from './daily-puzzles';
import { DATASETS, DatasetId } from './datasets';
import { DRILLS, TOPICS } from './drills';

/** Runs every drill and daily puzzle on real PostgreSQL to prove the content is solvable. */
describe('drills and daily puzzles', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite({ parsers: pgliteParsers });
    await db.waitReady;
  }, 60_000);

  afterAll(async () => {
    await db.close();
  });

  const sets: { dataset: DatasetId; puzzles: readonly Puzzle[] }[] = [
    { dataset: 'market', puzzles: DRILLS },
    { dataset: 'market', puzzles: DAILY_PUZZLES.filter((p) => p.dataset === 'market') },
    { dataset: 'railway', puzzles: DAILY_PUZZLES.filter((p) => p.dataset === 'railway') },
  ];

  for (const { dataset, puzzles } of sets) {
    for (const puzzle of puzzles) {
      it(`${puzzle.id}: is solvable, and not solved by its starter query`, async () => {
        await resetDatabase(db, DATASETS[dataset].seedSql);
        const solution = await runQuery(db, puzzle.solutionSql);
        if (!solution.ok) throw new Error(solution.error.message);
        expect(solution.result.rows.length).toBeGreaterThan(0);
        expect(checkAnswer(solution.result, solution.result, puzzle.ordered).correct).toBe(true);

        const starter = await runQuery(db, puzzle.starterSql);
        if (starter.ok) {
          expect(checkAnswer(starter.result, solution.result, puzzle.ordered).correct).toBe(false);
        }
        expect(puzzle.hints.length).toBeGreaterThan(0);
      });
    }
  }

  it('has unique ids', () => {
    const ids = [...DRILLS, ...DAILY_PUZZLES].map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every topic five drills', () => {
    for (const topic of TOPICS) {
      expect(DRILLS.filter((d) => d.topic === topic.id).length).toBe(5);
    }
  });
});
