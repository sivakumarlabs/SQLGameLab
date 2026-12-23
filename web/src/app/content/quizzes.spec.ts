import { PGlite } from '@electric-sql/pglite';
import type { Question, QuizTable } from '../core/quiz/quiz';
import { pgliteParsers, resetDatabase, runQuery } from '../core/sql/run-sql';
import type { Cell } from '../core/sql/sql-types';
import { QUIZZES } from './quizzes';

const literal = (cell: Cell) =>
  cell === null ? 'NULL' : typeof cell === 'string' ? `'${cell.replaceAll("'", "''")}'` : `${cell}`;

const seed = (tables: QuizTable[] = []) =>
  tables
    .map(
      (t) =>
        `CREATE TABLE ${t.name} (${t.columns.join(', ')});` +
        `INSERT INTO ${t.name} VALUES ${t.rows.map((r) => `(${r.map(literal).join(', ')})`).join(', ')};`,
    )
    .join('\n');

/** Checks quiz answers against real PostgreSQL, so no question can teach something wrong. */
describe('quizzes', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite({ parsers: pgliteParsers });
    await db.waitReady;
  }, 60_000);

  afterAll(async () => {
    await db.close();
  });

  const questions: Question[] = QUIZZES.flatMap((q) => q.questions);

  it('has unique ids', () => {
    const ids = questions.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const q of questions) {
    it(`${q.id}: the marked answer is right`, async () => {
      await resetDatabase(db, seed(q.tables));
      const rowsOf = async (sql: string) => {
        const outcome = await runQuery(db, sql);
        if (!outcome.ok) throw new Error(outcome.error.message);
        return outcome.result.rows.map((r) => r.map(String));
      };

      switch (q.kind) {
        case 'predict': {
          expect(await rowsOf(q.sql)).toEqual(q.options[0]!.map((r) => r.map(String)));
          const distinct = new Set(q.options.map((o) => JSON.stringify(o)));
          expect(distinct.size).toBe(q.options.length);
          break;
        }
        case 'choice':
          expect(new Set(q.options).size).toBe(q.options.length);
          if (q.sql) expect((await rowsOf(q.sql)).length).toBe(Number(q.options[0]));
          break;
        case 'order':
          expect(new Set(q.parts).size).toBe(q.parts.length);
          await rowsOf(q.parts.join('\n'));
          break;
        case 'bug': {
          const fixed = await rowsOf(
            q.lines.map((l, i) => (i === q.bugLine ? q.fixedLine : l)).join('\n'),
          );
          const broken = await runQuery(db, q.lines.join('\n'));
          if (broken.ok) {
            expect(broken.result.rows.map((r) => r.map(String))).not.toEqual(fixed);
          }
          break;
        }
      }
    });
  }
});
