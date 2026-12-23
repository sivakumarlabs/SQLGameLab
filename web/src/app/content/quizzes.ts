import type { Quiz, QuizTable } from '../core/quiz/quiz';

const BOATS: QuizTable = {
  name: 'boats',
  columns: ['name text', 'crew integer', 'port text'],
  rows: [
    ['Wren', 4, 'Lumen'],
    ['Osprey', 9, 'Norvane'],
    ['Plover', 2, 'Lumen'],
    ['Heron', 9, null],
  ],
};

const CATCHES: QuizTable = {
  name: 'catches',
  columns: ['boat text', 'fish text', 'kilos integer'],
  rows: [
    ['Wren', 'cod', 30],
    ['Wren', 'hake', 10],
    ['Osprey', 'cod', 50],
    ['Osprey', 'cod', null],
  ],
};

const KEEPERS: QuizTable = {
  name: 'keepers',
  columns: ['id integer', 'name text'],
  rows: [
    [1, 'Ada'],
    [2, 'Bo'],
    [3, 'Cy'],
  ],
};

const SHIFTS: QuizTable = {
  name: 'shifts',
  columns: ['keeper_id integer', 'night text'],
  rows: [
    [1, 'Mon'],
    [1, 'Tue'],
    [2, 'Wed'],
    [null, 'Thu'],
  ],
};

const SCORES: QuizTable = {
  name: 'scores',
  columns: ['player text', 'points integer'],
  rows: [
    ['Ada', 30],
    ['Bo', 20],
    ['Cy', 20],
    ['Di', 10],
  ],
};

/** All content is original. In choice and predict questions the first option is the right one. */
export const QUIZZES: readonly Quiz[] = [
  {
    id: 'basics',
    title: 'Reading a table',
    about: 'SELECT, WHERE, ORDER BY, LIMIT and patterns.',
    questions: [
      {
        kind: 'predict',
        id: 'q-basics-1',
        prompt: 'What does this query return?',
        tables: [BOATS],
        sql: "SELECT name\nFROM boats\nWHERE port = 'Lumen';",
        options: [
          [['Wren'], ['Plover']],
          [['Wren'], ['Plover'], ['Heron']],
          [['Osprey'], ['Heron']],
          [['Lumen'], ['Lumen']],
        ],
        explanation:
          "WHERE keeps rows whose port is 'Lumen'. Heron has no port (NULL), so it does not match.",
      },
      {
        kind: 'order',
        id: 'q-basics-2',
        prompt: 'Put the clauses in the order PostgreSQL expects.',
        tables: [BOATS],
        parts: [
          'SELECT name, crew',
          'FROM boats',
          'WHERE crew > 2',
          'ORDER BY crew DESC',
          'LIMIT 2',
        ],
        explanation: 'Filter with WHERE, sort with ORDER BY, then cut the list with LIMIT.',
      },
      {
        kind: 'bug',
        id: 'q-basics-3',
        prompt: 'This should list boats with no port. It returns nothing. Which line is wrong?',
        tables: [BOATS],
        lines: ['SELECT name, crew', 'FROM boats', 'WHERE port = NULL', 'ORDER BY name;'],
        bugLine: 2,
        fixedLine: 'WHERE port IS NULL',
        explanation: 'Comparing with NULL never gives true. Use IS NULL.',
      },
      {
        kind: 'choice',
        id: 'q-basics-4',
        prompt: 'Which pattern matches names that end in "er"?',
        options: ["LIKE '%er'", "LIKE 'er%'", "LIKE '%er%'", "LIKE '_er'"],
        explanation:
          "% stands for any text, so '%er' means anything, then er at the very end. '%er%' also matches names with er in the middle.",
      },
      {
        kind: 'predict',
        id: 'q-basics-5',
        prompt: 'What does this query return?',
        tables: [BOATS],
        sql: 'SELECT DISTINCT crew\nFROM boats\nORDER BY crew;',
        options: [
          [[2], [4], [9]],
          [[2], [4], [9], [9]],
          [[9], [4], [2]],
          [[4], [9], [2]],
        ],
        explanation: 'DISTINCT keeps one row per value, and ORDER BY sorts from low to high.',
      },
      {
        kind: 'choice',
        id: 'q-basics-6',
        prompt: 'Without ORDER BY, in what order does PostgreSQL return rows?',
        options: [
          'No order is guaranteed',
          'By primary key',
          'In the order they were inserted',
          'Alphabetically by the first column',
        ],
        explanation:
          'It often looks like insert order on small tables, but nothing guarantees it. Add ORDER BY when order matters.',
      },
      {
        kind: 'predict',
        id: 'q-basics-7',
        prompt: 'What does this query return?',
        tables: [BOATS],
        sql: "SELECT name\nFROM boats\nWHERE port = 'Norvane'\n   OR port = 'Lumen' AND crew > 3\nORDER BY name;",
        options: [
          [['Osprey'], ['Wren']],
          [['Osprey']],
          [['Osprey'], ['Plover'], ['Wren']],
          [['Wren']],
        ],
        explanation:
          'AND is applied before OR: Norvane boats, or Lumen boats with more than 3 crew.',
      },
      {
        kind: 'bug',
        id: 'q-basics-8',
        prompt: 'PostgreSQL says: column "Lumen" does not exist. Which line is wrong?',
        tables: [BOATS],
        lines: ['SELECT name', 'FROM boats', 'WHERE port = "Lumen"', 'LIMIT 5;'],
        bugLine: 2,
        fixedLine: "WHERE port = 'Lumen'",
        explanation:
          'Text values need single quotes. Double quotes are for table and column names.',
      },
    ],
  },
  {
    id: 'groups',
    title: 'Counting and grouping',
    about: 'Aggregates, GROUP BY, HAVING and how NULL behaves.',
    questions: [
      {
        kind: 'predict',
        id: 'q-groups-1',
        prompt: 'What does this query return?',
        tables: [CATCHES],
        sql: 'SELECT count(*), count(kilos)\nFROM catches;',
        options: [[[4, 3]], [[4, 4]], [[3, 3]], [[3, 4]]],
        explanation: 'count(*) counts rows. count(kilos) skips the row where kilos is NULL.',
      },
      {
        kind: 'predict',
        id: 'q-groups-2',
        prompt: 'What does this query return?',
        tables: [CATCHES],
        sql: 'SELECT boat, sum(kilos)\nFROM catches\nGROUP BY boat\nORDER BY boat;',
        options: [
          [
            ['Osprey', 50],
            ['Wren', 40],
          ],
          [
            ['Osprey', null],
            ['Wren', 40],
          ],
          [['Osprey', 90]],
          [
            ['Wren', 40],
            ['Osprey', 50],
          ],
        ],
        explanation: 'sum() ignores NULL, so Osprey is 50. ORDER BY boat puts Osprey first.',
      },
      {
        kind: 'order',
        id: 'q-groups-3',
        prompt: 'Put the clauses in the order PostgreSQL expects.',
        tables: [CATCHES],
        parts: [
          'SELECT boat, sum(kilos)',
          'FROM catches',
          "WHERE fish = 'cod'",
          'GROUP BY boat',
          'HAVING sum(kilos) > 20',
          'ORDER BY boat',
        ],
        explanation: 'WHERE filters rows, GROUP BY builds groups, and HAVING filters those groups.',
      },
      {
        kind: 'bug',
        id: 'q-groups-4',
        prompt:
          'This should list boats with at least 2 catches, but it fails. Which line is wrong?',
        tables: [CATCHES],
        lines: ['SELECT boat, count(*)', 'FROM catches', 'GROUP BY boat', 'WHERE count(*) >= 2;'],
        bugLine: 3,
        fixedLine: 'HAVING count(*) >= 2;',
        explanation: 'A condition on a group goes in HAVING, after GROUP BY.',
      },
      {
        kind: 'choice',
        id: 'q-groups-5',
        prompt: 'What is avg(kilos) for the values 10, 20 and NULL?',
        options: ['15', '10', 'NULL', '0'],
        explanation: 'avg skips NULL: (10 + 20) / 2 is 15. It does not treat NULL as 0.',
      },
      {
        kind: 'bug',
        id: 'q-groups-6',
        prompt:
          'PostgreSQL says "fish" must appear in the GROUP BY clause. The report needs one row per boat. Which line is wrong?',
        tables: [CATCHES],
        lines: ['SELECT boat, fish, count(*)', 'FROM catches', 'GROUP BY boat', 'ORDER BY boat;'],
        bugLine: 0,
        fixedLine: 'SELECT boat, count(*)',
        explanation:
          'Every selected column must be grouped or inside an aggregate. A boat can have many fish, so Postgres cannot pick one.',
      },
      {
        kind: 'predict',
        id: 'q-groups-7',
        prompt: 'What does this query return?',
        tables: [CATCHES],
        sql: 'SELECT count(DISTINCT fish)\nFROM catches;',
        options: [[[2]], [[4]], [[3]], [['cod'], ['hake']]],
        explanation: 'There are two different fish: cod and hake.',
      },
      {
        kind: 'choice',
        id: 'q-groups-8',
        prompt: 'A table is empty. What does SELECT count(*), sum(kilos) return?',
        options: ['One row: 0 and NULL', 'One row: 0 and 0', 'No rows', 'An error'],
        explanation:
          'Without GROUP BY there is always one row. count gives 0, but sum of nothing is NULL. Use coalesce(sum(kilos), 0) for a zero.',
      },
    ],
  },
  {
    id: 'joins',
    title: 'Joining tables',
    about: 'INNER, LEFT and self joins, and the rows they keep.',
    questions: [
      {
        kind: 'predict',
        id: 'q-joins-1',
        prompt: 'What does this query return?',
        tables: [KEEPERS, SHIFTS],
        sql: 'SELECT k.name, s.night\nFROM keepers AS k\nJOIN shifts AS s ON s.keeper_id = k.id\nORDER BY s.night;',
        options: [
          [
            ['Ada', 'Mon'],
            ['Ada', 'Tue'],
            ['Bo', 'Wed'],
          ],
          [
            ['Ada', 'Mon'],
            ['Bo', 'Wed'],
          ],
          [
            ['Ada', 'Mon'],
            ['Cy', null],
            ['Ada', 'Tue'],
            ['Bo', 'Wed'],
          ],
          [
            ['Ada', 'Mon'],
            [null, 'Thu'],
            ['Ada', 'Tue'],
            ['Bo', 'Wed'],
          ],
        ],
        explanation:
          'JOIN keeps only matching pairs. Ada matches twice, Cy has no shift, and the Thu shift has no keeper.',
      },
      {
        kind: 'choice',
        id: 'q-joins-2',
        prompt: 'How many rows does this query return?',
        tables: [KEEPERS, SHIFTS],
        sql: 'SELECT k.name, s.night\nFROM keepers AS k\nLEFT JOIN shifts AS s ON s.keeper_id = k.id;',
        options: ['4', '3', '5', '12'],
        explanation: 'The three matches, plus Cy with a NULL night. LEFT JOIN keeps every keeper.',
      },
      {
        kind: 'bug',
        id: 'q-joins-3',
        prompt: 'This should show keepers with 0 shifts as 0, but Cy shows 1. Which line is wrong?',
        tables: [KEEPERS, SHIFTS],
        lines: [
          'SELECT k.name, count(*)',
          'FROM keepers AS k',
          'LEFT JOIN shifts AS s ON s.keeper_id = k.id',
          'GROUP BY k.name;',
        ],
        bugLine: 0,
        fixedLine: 'SELECT k.name, count(s.keeper_id)',
        explanation:
          'Cy still has one row after the LEFT JOIN, filled with NULL. Counting a shifts column skips it.',
      },
      {
        kind: 'order',
        id: 'q-joins-4',
        prompt: 'Put the lines in order to find keepers with no shifts.',
        tables: [KEEPERS, SHIFTS],
        parts: [
          'SELECT k.name',
          'FROM keepers AS k',
          'LEFT JOIN shifts AS s',
          'ON s.keeper_id = k.id',
          'WHERE s.keeper_id IS NULL',
        ],
        explanation: 'Join first, then keep the rows where the shifts side came back empty.',
      },
      {
        kind: 'choice',
        id: 'q-joins-5',
        prompt: 'Table a has 3 rows and table b has 4. How many rows does a CROSS JOIN b return?',
        options: ['12', '7', '4', '3'],
        explanation:
          'A cross join pairs every row with every row: 3 × 4. A forgotten join condition does the same by accident.',
      },
      {
        kind: 'predict',
        id: 'q-joins-6',
        prompt: 'What does this query return?',
        tables: [KEEPERS, SHIFTS],
        sql: "SELECT k.name, s.night\nFROM keepers AS k\nLEFT JOIN shifts AS s\n  ON s.keeper_id = k.id AND s.night = 'Mon'\nORDER BY k.name;",
        options: [
          [
            ['Ada', 'Mon'],
            ['Bo', null],
            ['Cy', null],
          ],
          [['Ada', 'Mon']],
          [
            ['Ada', 'Mon'],
            ['Bo', 'Wed'],
            ['Cy', null],
          ],
          [
            ['Ada', 'Mon'],
            ['Ada', 'Tue'],
            ['Bo', 'Wed'],
            ['Cy', null],
          ],
        ],
        explanation:
          'A condition in ON decides what matches, but LEFT JOIN still keeps every keeper. In WHERE it would remove Bo and Cy.',
      },
      {
        kind: 'choice',
        id: 'q-joins-7',
        prompt: 'Which join keeps unmatched rows from both tables?',
        options: ['FULL JOIN', 'INNER JOIN', 'LEFT JOIN', 'CROSS JOIN'],
        explanation: 'FULL JOIN keeps everything and fills the missing side with NULL.',
      },
      {
        kind: 'bug',
        id: 'q-joins-8',
        prompt:
          'This should pair each keeper with their nights. It returns 12 rows. Which line is wrong?',
        tables: [KEEPERS, SHIFTS],
        lines: [
          'SELECT k.name, s.night',
          'FROM keepers AS k',
          'JOIN shifts AS s ON k.id = k.id',
          'ORDER BY k.name, s.night;',
        ],
        bugLine: 2,
        fixedLine: 'JOIN shifts AS s ON s.keeper_id = k.id',
        explanation:
          'k.id = k.id is always true, so every keeper meets every shift. The condition must link the two tables.',
      },
    ],
  },
  {
    id: 'advanced',
    title: 'Subqueries and windows',
    about: 'EXISTS, CTEs, CASE and window functions.',
    questions: [
      {
        kind: 'predict',
        id: 'q-advanced-1',
        prompt: 'What does this query return?',
        tables: [SCORES],
        sql: 'SELECT player\nFROM scores\nWHERE points > (SELECT avg(points) FROM scores);',
        options: [[['Ada']], [['Ada'], ['Bo'], ['Cy']], [['Ada'], ['Bo']], [['Di']]],
        explanation: 'The average is 20. Bo and Cy equal it, and only Ada is above it.',
      },
      {
        kind: 'predict',
        id: 'q-advanced-2',
        prompt: 'What does this query return?',
        tables: [SCORES],
        sql: 'SELECT player, rank() OVER (ORDER BY points DESC)\nFROM scores\nORDER BY player;',
        options: [
          [
            ['Ada', 1],
            ['Bo', 2],
            ['Cy', 2],
            ['Di', 4],
          ],
          [
            ['Ada', 1],
            ['Bo', 2],
            ['Cy', 2],
            ['Di', 3],
          ],
          [
            ['Ada', 1],
            ['Bo', 2],
            ['Cy', 3],
            ['Di', 4],
          ],
          [
            ['Ada', 4],
            ['Bo', 2],
            ['Cy', 2],
            ['Di', 1],
          ],
        ],
        explanation:
          'rank() gives ties the same number and then skips: 1, 2, 2, 4. dense_rank() would give 3.',
      },
      {
        kind: 'choice',
        id: 'q-advanced-3',
        prompt: 'How many rows does this query return?',
        tables: [KEEPERS, SHIFTS],
        sql: 'SELECT name\nFROM keepers\nWHERE id NOT IN (SELECT keeper_id FROM shifts);',
        options: ['0', '1', '2', '3'],
        explanation:
          'The list contains a NULL, so NOT IN can never be sure and returns no rows. NOT EXISTS would find Cy.',
      },
      {
        kind: 'order',
        id: 'q-advanced-4',
        prompt: 'Put the lines in order to build a CTE and query it.',
        tables: [SCORES],
        parts: [
          'WITH top AS (',
          'SELECT player, points FROM scores',
          'WHERE points >= 20',
          ')',
          'SELECT count(*) FROM top',
        ],
        explanation: 'WITH names the inner query first; the main query then reads from that name.',
      },
      {
        kind: 'bug',
        id: 'q-advanced-5',
        prompt:
          'This should label scores of 30 or more "gold", but Ada gets "silver". Which line is wrong?',
        tables: [SCORES],
        lines: [
          'SELECT player, CASE',
          "  WHEN points >= 20 THEN 'silver'",
          "  WHEN points >= 30 THEN 'gold'",
          "  ELSE 'bronze' END",
          'FROM scores;',
        ],
        bugLine: 1,
        fixedLine: "  WHEN points BETWEEN 20 AND 29 THEN 'silver'",
        explanation:
          'CASE stops at the first true line, and 30 is also at least 20. Limit the silver line, or check gold first.',
      },
      {
        kind: 'choice',
        id: 'q-advanced-6',
        prompt: 'What is the main difference between GROUP BY and a window function?',
        options: [
          'A window function keeps every row',
          'A window function runs before WHERE',
          'Only GROUP BY can use sum()',
          'A window function needs a subquery',
        ],
        explanation:
          'GROUP BY folds each group into one row. A window function adds a value beside every row.',
      },
      {
        kind: 'predict',
        id: 'q-advanced-7',
        prompt: 'What does this query return?',
        tables: [SCORES],
        sql: 'SELECT player, lag(points) OVER (ORDER BY player)\nFROM scores\nORDER BY player\nLIMIT 2;',
        options: [
          [
            ['Ada', null],
            ['Bo', 30],
          ],
          [
            ['Ada', 20],
            ['Bo', 20],
          ],
          [
            ['Ada', 0],
            ['Bo', 30],
          ],
          [
            ['Ada', 30],
            ['Bo', 20],
          ],
        ],
        explanation: 'lag() reads the previous row. Ada has no previous row, so it gives NULL.',
      },
      {
        kind: 'choice',
        id: 'q-advanced-8',
        prompt: 'When does EXISTS (subquery) return true?',
        options: [
          'When the subquery returns at least one row',
          'When the subquery returns the value true',
          'When no column in the subquery is NULL',
          'When the subquery returns exactly one row',
        ],
        explanation:
          'EXISTS only checks for a row. The values in it do not matter, so SELECT 1 is common.',
      },
    ],
  },
];

export function findQuiz(quizId: string): Quiz | null {
  return QUIZZES.find((q) => q.id === quizId) ?? null;
}
