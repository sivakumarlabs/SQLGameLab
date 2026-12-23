import type { Chapter } from '../core/levels/level';

/**
 * Chapter 1: The Dark Lighthouse. Single-table queries: SELECT, WHERE, ORDER BY, LIMIT,
 * DISTINCT, LIKE and NULL. Story, places and people are original to SQLGameLab.
 */
export const CHAPTER_1: Chapter = {
  id: 'c1',
  title: 'The Dark Lighthouse',
  intro:
    'On the foggy night of 14 March, the great lens of the Port Lumen lighthouse vanished. ' +
    'You are the new clerk at the Harbor Records Office. The records hold the answer, ' +
    'if you can ask them the right questions.',
  seedSql: `
CREATE TABLE ships (
  id       integer PRIMARY KEY,
  name     text    NOT NULL,
  flag     text    NOT NULL,
  tonnage  integer NOT NULL,
  captain  text    NOT NULL
);

CREATE TABLE harbor_log (
  id           integer PRIMARY KEY,
  ship_id      integer NOT NULL REFERENCES ships(id),
  arrived_on   date    NOT NULL,
  departed_on  date,
  berth        text    NOT NULL
);

CREATE TABLE crew (
  id       integer PRIMARY KEY,
  name     text    NOT NULL,
  role     text    NOT NULL,
  ship_id  integer NOT NULL REFERENCES ships(id)
);

INSERT INTO ships VALUES
  (1, 'Morning Star',   'Lumen',    1200, 'Ada Brannock'),
  (2, 'Grey Gull',      'Calderra', 1850, 'Silas Wren'),
  (3, 'Iron Tern',      'Norvane',  7400, 'Mira Holt'),
  (4, 'Salt Whisper',   'Esterhal',  950, 'Tomas Quill'),
  (5, 'Northern Lark',  'Norvane',  5300, 'Edda Fenn'),
  (6, 'Copper Kettle',  'Lumen',     600, 'Rosa Dunmore'),
  (7, 'Seagull''s Wake', 'Calderra', 3100, 'Ivo Marsh'),
  (8, 'Blue Heron',     'Esterhal', 8800, 'Petra Lund');

INSERT INTO harbor_log VALUES
  (1, 1, '2026-03-10', '2026-03-12', 'A1'),
  (2, 3, '2026-03-12', '2026-03-15', 'B2'),
  (3, 2, '2026-03-14', NULL,         'C3'),
  (4, 4, '2026-03-14', '2026-03-14', 'A2'),
  (5, 5, '2026-03-13', '2026-03-16', 'B1'),
  (6, 7, '2026-03-14', '2026-03-15', 'C1'),
  (7, 6, '2026-03-15', NULL,         'A1'),
  (8, 8, '2026-03-11', '2026-03-13', 'B3'),
  (9, 1, '2026-03-16', NULL,         'A3');

INSERT INTO crew VALUES
  (1,  'Ada Brannock',  'captain',   1),
  (2,  'Joss Pellow',   'deckhand',  1),
  (3,  'Silas Wren',    'captain',   2),
  (4,  'Nell Garrow',   'navigator', 2),
  (5,  'Bram Tully',    'deckhand',  2),
  (6,  'Mira Holt',     'captain',   3),
  (7,  'Otto Grieve',   'engineer',  3),
  (8,  'Tomas Quill',   'captain',   4),
  (9,  'Lise Morrow',   'cook',      4),
  (10, 'Edda Fenn',     'captain',   5),
  (11, 'Kit Arden',     'navigator', 5),
  (12, 'Rosa Dunmore',  'captain',   6),
  (13, 'Ivo Marsh',     'captain',   7),
  (14, 'Wynn Calder',   'cook',      7),
  (15, 'Petra Lund',    'captain',   8),
  (16, 'Hal Brisk',     'engineer',  8);
`,
  levels: [
    {
      id: 'c1-01',
      title: 'The records room',
      concept: 'SELECT *',
      story:
        'The harbor master drops a key on your desk. "Every ship that docked this month is in the ships table. Start there."',
      task: 'Show every column of every row in the ships table.',
      starterSql: '-- Press Run, or Ctrl+Enter\nSELECT * FROM ships;',
      solutionSql: 'SELECT * FROM ships;',
      hints: [
        'The query is already written for you. Just run it.',
        'SELECT * means "all columns". FROM ships says which table.',
      ],
      takeaway:
        'SELECT picks columns, FROM picks the table, and * means every column. Every query you write starts here.',
    },
    {
      id: 'c1-02',
      title: 'Names and captains',
      concept: 'SELECT columns',
      story:
        'Too much paper. The harbor master only wants to know which ships came in and who commanded them.',
      task: 'Show only the name and captain of every ship.',
      starterSql: 'SELECT \nFROM ships;',
      solutionSql: 'SELECT name, captain FROM ships;',
      hints: [
        'Replace * with the column names you want.',
        'Separate column names with commas.',
        'SELECT name, captain FROM ships;',
      ],
      takeaway: 'List columns after SELECT, separated by commas, to return only what you need.',
    },
    {
      id: 'c1-03',
      title: 'The night of the fog',
      concept: 'WHERE',
      story:
        'The lens vanished on the night of 14 March. Whoever took it arrived that day. The harbor_log records every arrival.',
      task: "Show every column from harbor_log for ships that arrived on '2026-03-14'.",
      starterSql: 'SELECT *\nFROM harbor_log\nWHERE ;',
      solutionSql: "SELECT * FROM harbor_log WHERE arrived_on = '2026-03-14';",
      hints: [
        'WHERE keeps only the rows where a condition is true.',
        'Dates are written in single quotes, like text.',
        "WHERE arrived_on = '2026-03-14'",
      ],
      takeaway: 'WHERE filters rows. Text and dates go in single quotes; numbers do not.',
    },
    {
      id: 'c1-04',
      title: 'Under the chain',
      concept: 'Comparison',
      story:
        'At night a chain blocks the harbor mouth. Only a ship under 2000 tonnes could slip beneath it unseen.',
      task: 'Show the name and tonnage of every ship under 2000 tonnes.',
      starterSql: 'SELECT name, tonnage\nFROM ships\nWHERE ;',
      solutionSql: 'SELECT name, tonnage FROM ships WHERE tonnage < 2000;',
      hints: ['Use a comparison operator: <, >, <=, >= or <>.', 'WHERE tonnage < 2000'],
      takeaway: 'Compare numbers with <, >, <=, >=, = and <> (not equal).',
    },
    {
      id: 'c1-05',
      title: 'Foreign flags',
      concept: 'AND',
      story:
        'Local boats were all checked by the watch. The thief sailed under a foreign flag, on a ship small enough for the chain.',
      task: "Show the name and flag of ships under 2000 tonnes whose flag is not 'Lumen'.",
      starterSql: 'SELECT name, flag\nFROM ships\nWHERE ;',
      solutionSql: "SELECT name, flag FROM ships WHERE tonnage < 2000 AND flag <> 'Lumen';",
      hints: [
        'Join two conditions with AND. Both must be true.',
        'Not equal is written <> (or !=).',
        "WHERE tonnage < 2000 AND flag <> 'Lumen'",
      ],
      takeaway: 'AND needs both conditions to be true; OR needs at least one.',
    },
    {
      id: 'c1-06',
      title: 'Heaviest first',
      concept: 'ORDER BY',
      story:
        'The tug crews want to know which hulls are hardest to move, so they can plan a search of the harbor.',
      task: 'Show the name and tonnage of every ship, heaviest first.',
      starterSql: 'SELECT name, tonnage\nFROM ships\n;',
      solutionSql: 'SELECT name, tonnage FROM ships ORDER BY tonnage DESC;',
      ordered: true,
      hints: [
        'ORDER BY sorts rows by a column.',
        'Add DESC for largest first. ASC (the default) is smallest first.',
        'ORDER BY tonnage DESC',
      ],
      takeaway: 'ORDER BY sorts results. Without it, Postgres may return rows in any order.',
    },
    {
      id: 'c1-07',
      title: 'Only three tugs',
      concept: 'LIMIT',
      story: 'There are only three tugs. They will search the three heaviest ships first.',
      task: 'Show the name and tonnage of the three heaviest ships, heaviest first.',
      starterSql: 'SELECT name, tonnage\nFROM ships\nORDER BY tonnage DESC\n;',
      solutionSql: 'SELECT name, tonnage FROM ships ORDER BY tonnage DESC LIMIT 3;',
      ordered: true,
      hints: ['LIMIT n returns at most n rows.', 'Put LIMIT 3 after ORDER BY.'],
      takeaway:
        'LIMIT caps how many rows come back. Pair it with ORDER BY so you know which rows you get.',
    },
    {
      id: 'c1-08',
      title: 'Every job on deck',
      concept: 'DISTINCT',
      story:
        'A witness saw "someone in work clothes" near the lighthouse. Which jobs do the crews even have?',
      task: 'Show each crew role once.',
      starterSql: 'SELECT role\nFROM crew;',
      solutionSql: 'SELECT DISTINCT role FROM crew;',
      hints: [
        'Run the starter query. Notice the repeats.',
        'DISTINCT removes duplicate rows.',
        'SELECT DISTINCT role FROM crew;',
      ],
      takeaway: 'SELECT DISTINCT returns each unique row once.',
    },
    {
      id: 'c1-09',
      title: 'A bird on the hull',
      concept: 'LIKE',
      story:
        'The lamp keeper remembers a painted gull on the bow of a ship slipping into the fog. The name had "gull" in it.',
      task: "Show the name and captain of every ship whose name contains 'gull', in any letter case.",
      starterSql: 'SELECT name, captain\nFROM ships\nWHERE ;',
      solutionSql: "SELECT name, captain FROM ships WHERE name ILIKE '%gull%';",
      hints: [
        'LIKE matches patterns. % stands for any run of characters.',
        'ILIKE is the same as LIKE but ignores upper and lower case.',
        "WHERE name ILIKE '%gull%'",
      ],
      takeaway: 'LIKE and ILIKE match patterns: \'%gull%\' means "gull" anywhere in the text.',
    },
    {
      id: 'c1-10',
      title: 'Still in the harbor',
      concept: 'IS NULL',
      story:
        'A ship that never left still has the lens on board. A missing departure date means the ship is still docked.',
      task: 'Show the ship_id and berth of every harbor_log entry with no departure date.',
      starterSql: 'SELECT ship_id, berth\nFROM harbor_log\nWHERE ;',
      solutionSql: 'SELECT ship_id, berth FROM harbor_log WHERE departed_on IS NULL;',
      hints: [
        'An empty value in SQL is NULL.',
        '= NULL never matches anything. Use IS NULL instead.',
        'WHERE departed_on IS NULL',
      ],
      takeaway:
        'NULL means "unknown", so test it with IS NULL or IS NOT NULL. Ship 2, the Grey Gull, fits every clue. It waits at berth C3. Chapter 2 will connect the tables to prove it.',
    },
  ],
};

export const CHAPTERS: Chapter[] = [CHAPTER_1];

export function findLevel(levelId: string) {
  for (const chapter of CHAPTERS) {
    const index = chapter.levels.findIndex((l) => l.id === levelId);
    if (index >= 0) {
      return { chapter, level: chapter.levels[index]!, index };
    }
  }
  return null;
}
