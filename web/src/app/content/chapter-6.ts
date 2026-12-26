import type { Chapter } from '../core/levels/level';

/**
 * Chapter 6: The Trial Bundle. Cleaning and formatting data: TRIM and INITCAP, grouping by an
 * expression, joining text with ||, COALESCE, CASE, NULLIF, EXTRACT, subtracting dates,
 * to_char, and all of them in one ordered list. Follows the case closed in chapter 5. Story,
 * places and people are original.
 */
export const CHAPTER_6: Chapter = {
  id: 'c6',
  title: 'The Trial Bundle',
  intro:
    'The lens is home, and four people will stand trial. The court needs one tidy list of ' +
    'every exhibit, but the evidence was logged by clerks in four towns, each in their own ' +
    'style: odd capitals, stray spaces, blanks and a zero where nobody knew. The defense will ' +
    'pounce on any mistake. Clean the list without changing a single record.',
  // ships and harbor_log are the same as in chapter 1 (chapter-1.spec.ts checks this).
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

CREATE TABLE exhibits (
  id            integer   PRIMARY KEY,
  item          text      NOT NULL,
  town          text      NOT NULL,
  found_on      date      NOT NULL,
  logged_at     timestamp NOT NULL,
  weight_kg     integer,
  value_crowns  integer,
  clerk         text      NOT NULL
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

INSERT INTO exhibits VALUES
  (1,  'great lens',             '  FENNMOUTH',   '2026-03-24', '2026-03-24 13:05', 132,  NULL, 'ilse cordray'),
  (2,  'packing crate',          'fennmouth ',    '2026-03-24', '2026-03-24 13:40', 8,    NULL, 'ilse cordray'),
  (3,  'lighthouse door log',    'Port Lumen',    '2026-03-15', '2026-03-15 08:10', NULL, NULL, 'ORLA MEEK'),
  (4,  'shore pass, Bram Tully', 'port lumen',    '2026-03-15', '2026-03-16 09:00', NULL, NULL, 'ORLA MEEK'),
  (5,  'shore pass, Wynn Calder','PORT LUMEN',    '2026-03-15', '2026-03-16 09:05', NULL, NULL, 'orla meek'),
  (6,  'cargo list',             'Port Lumen ',   '2026-03-15', '2026-03-15 11:30', NULL, NULL, 'Orla Meek'),
  (7,  'customs entry',          'Fennmouth',     '2026-03-17', '2026-03-25 10:00', NULL, 6300, 'ilse cordray'),
  (8,  'bank draft to Nell Garrow',  'fennmouth', '2026-03-10', '2026-03-25 15:20', NULL, 4000, 'Ilse Cordray'),
  (9,  'bank draft to Wynn Calder',  'Fennmouth', '2026-03-14', '2026-03-25 15:25', NULL, 1500, 'Ilse Cordray'),
  (10, 'inn guest book',         'Fennmouth',     '2026-03-19', '2026-03-24 22:45', NULL, NULL, 'ilse cordray'),
  (11, 'ship''s log book',       'norvane sound', '2026-03-21', '2026-03-23 23:30', NULL, NULL, 'Anselm Kyte'),
  (12, 'lamp oil sample',        'Esterhal Quay', '2026-03-19', '2026-03-22 10:10', 1,    2,    'anselm kyte'),
  (13, 'Tower Room key',         'FENNMOUTH',     '2026-03-24', '2026-03-24 14:10', 0,    15,   'ilse cordray');
`,
  levels: [
    {
      id: 'c6-01',
      title: 'One town, four spellings',
      concept: 'TRIM and INITCAP',
      story:
        'The same town is written FENNMOUTH, fennmouth and Fennmouth, some with spaces at the ends. To a computer those are different words.',
      task: 'Show each exhibit’s id with its town tidied: spaces removed from both ends, and each word starting with a capital.',
      starterSql: 'SELECT id, trim(town)\nFROM exhibits;',
      solutionSql: 'SELECT id, initcap(trim(town)) FROM exhibits;',
      hints: [
        'trim() removes spaces from both ends. initcap() makes each word start with a capital and lowers the rest.',
        'Functions can be nested: the inner one runs first.',
        'initcap(trim(town))',
      ],
      takeaway:
        'String functions return a new value and leave the stored data alone. Ten different spellings become four towns.',
    },
    {
      id: 'c6-02',
      title: 'Exhibits by town',
      concept: 'Grouping by an expression',
      story:
        'The judge wants to know how many exhibits each town sent. Group on the raw column and Fennmouth turns up four times.',
      task: 'Show each tidied town with its number of exhibits, so each town appears once.',
      starterSql: 'SELECT town, count(*)\nFROM exhibits\nGROUP BY town;',
      solutionSql:
        'SELECT initcap(trim(town)), count(*) FROM exhibits GROUP BY initcap(trim(town));',
      hints: [
        'Run the starter: the spellings make separate groups.',
        'GROUP BY can use an expression, not only a column. Use the same one in SELECT.',
        'GROUP BY initcap(trim(town))',
      ],
      takeaway:
        'Group by the cleaned value and the spellings merge. Fennmouth sent 7 exhibits, Port Lumen 4, and the other two towns 1 each.',
    },
    {
      id: 'c6-03',
      title: 'Exhibit labels',
      concept: 'Joining text with ||',
      story:
        'Every exhibit gets a printed label, such as “Exhibit 1: great lens”. The printer wants the label text, one row per exhibit.',
      task: 'Show one label per exhibit in the form: Exhibit, a space, the id, a colon and a space, then the item.',
      starterSql: "SELECT 'Exhibit ' || id\nFROM exhibits;",
      solutionSql: "SELECT 'Exhibit ' || id || ': ' || item FROM exhibits;",
      hints: [
        '|| joins two values into one piece of text. Numbers are turned into text on the way.',
        "Keep adding pieces: the text ': ' and then the item column.",
        "'Exhibit ' || id || ': ' || item",
      ],
      takeaway:
        '|| joins values into one text. One catch: if any piece is NULL, the whole result is NULL.',
    },
    {
      id: 'c6-04',
      title: 'No blanks allowed',
      concept: 'COALESCE',
      story:
        'The court’s form has a value column, and a blank looks like a missing record. Where an exhibit has no value, the form must say 0.',
      task: 'Show each item with its value_crowns, using 0 where the value is missing.',
      starterSql: 'SELECT item, value_crowns\nFROM exhibits;',
      solutionSql: 'SELECT item, coalesce(value_crowns, 0) FROM exhibits;',
      hints: [
        'coalesce() returns the first of its arguments that is not NULL.',
        'Give it the column first, then the fallback.',
        'coalesce(value_crowns, 0)',
      ],
      takeaway:
        'coalesce(a, b) gives a unless it is NULL, and b otherwise. It is the usual way to replace a missing value.',
    },
    {
      id: 'c6-05',
      title: 'Documents and objects',
      concept: 'CASE',
      story:
        'Exhibits are stored by kind. Papers go in the file room. Small objects go in the evidence locker. The lens needs the strong room.',
      task: "Show each item with its kind: 'document' when weight_kg is missing, 'heavy' when it is 100 or more, and 'object' otherwise.",
      starterSql:
        "SELECT item,\n  CASE\n    WHEN weight_kg IS NULL THEN 'document'\n    \n  END\nFROM exhibits;",
      solutionSql:
        "SELECT item, CASE WHEN weight_kg IS NULL THEN 'document' WHEN weight_kg >= 100 THEN 'heavy' ELSE 'object' END FROM exhibits;",
      hints: [
        'CASE tests each WHEN in order and uses the first that is true.',
        'Add another WHEN for 100 kg or more, and an ELSE for everything left.',
        "WHEN weight_kg >= 100 THEN 'heavy' ELSE 'object'",
      ],
      takeaway:
        'CASE picks a value by testing conditions in order. Only the great lens needs the strong room.',
    },
    {
      id: 'c6-06',
      title: 'A zero that means unknown',
      concept: 'NULLIF',
      story:
        'The defense will ask what each valued exhibit is worth per kilo. But the Tower Room key was too light for the crate scale, so the Fennmouth clerk wrote its weight as 0, and dividing by zero is an error.',
      task: 'For exhibits that have a value_crowns, show the item and value_crowns divided by weight_kg. Where the weight is 0, the result must be empty instead of an error.',
      starterSql:
        'SELECT item, value_crowns / weight_kg\nFROM exhibits\nWHERE value_crowns IS NOT NULL;',
      solutionSql:
        'SELECT item, value_crowns / nullif(weight_kg, 0) FROM exhibits WHERE value_crowns IS NOT NULL;',
      hints: [
        'Run the starter to see the error.',
        'nullif(a, b) gives NULL when a equals b, and a otherwise. Dividing by NULL gives NULL, not an error.',
        'value_crowns / nullif(weight_kg, 0)',
      ],
      takeaway:
        'nullif turns a stand-in value, such as 0, back into NULL. Only the lamp oil sample has a real figure: 2 crowns a kilo, the price that gave the crate away.',
    },
    {
      id: 'c6-07',
      title: 'Logged after dark',
      concept: 'EXTRACT',
      story:
        'The defense claims some exhibits were logged in a hurry, late at night. The judge wants to see which ones.',
      task: 'Show the item and logged_at of every exhibit logged at 22:00 or later.',
      starterSql: 'SELECT item, logged_at\nFROM exhibits\nWHERE ;',
      solutionSql: 'SELECT item, logged_at FROM exhibits WHERE extract(hour FROM logged_at) >= 22;',
      hints: [
        'extract(part FROM value) takes one part out of a date or time, such as the year, the day or the hour.',
        'The hour is a number from 0 to 23.',
        'WHERE extract(hour FROM logged_at) >= 22',
      ],
      takeaway:
        'extract pulls one part out of a date or timestamp. Two exhibits were logged after dark: the inn guest book and the ship’s log book. Both clerks will be asked to explain.',
    },
    {
      id: 'c6-08',
      title: 'Days on the road',
      concept: 'Subtracting dates',
      story:
        'Court rules say an exhibit logged more than 3 days after it was found needs a written reason.',
      task: 'Show the item and the number of days between found_on and the date part of logged_at, for every exhibit where that is more than 3 days.',
      starterSql: 'SELECT item, logged_at::date - found_on\nFROM exhibits\nWHERE ;',
      solutionSql:
        'SELECT item, logged_at::date - found_on FROM exhibits WHERE logged_at::date - found_on > 3;',
      hints: [
        '::date turns a timestamp into a date. Subtracting one date from another gives a number of days.',
        'Repeat the same expression in WHERE.',
        'WHERE logged_at::date - found_on > 3',
      ],
      takeaway:
        'date minus date gives whole days. Four exhibits need a reason, all from Fennmouth, where nobody knew they were evidence until the lens was found.',
    },
    {
      id: 'c6-09',
      title: 'Dates the way the court writes them',
      concept: 'to_char',
      story:
        'The court writes dates out in full, like “24 March 2026”. PostgreSQL shows 2026-03-24.',
      task: "Show each item with its found_on written as day, month name and year, such as '24 March 2026'.",
      starterSql: "SELECT item, to_char(found_on, '')\nFROM exhibits;",
      solutionSql: "SELECT item, to_char(found_on, 'FMDD FMMonth YYYY') FROM exhibits;",
      hints: [
        'to_char(value, pattern) writes a date as text. DD is the day, Month the month name and YYYY the year.',
        'Month is padded with spaces to the length of the longest month name. FM in front of a code removes the padding and leading zeros of that code only.',
        "to_char(found_on, 'FMDD FMMonth YYYY')",
      ],
      takeaway:
        'to_char formats dates and numbers as text with a pattern. FM works on the code right after it, so the day and the month each need their own.',
    },
    {
      id: 'c6-10',
      title: 'The bundle',
      concept: 'Putting it together',
      story:
        'The bundle is printed tonight. One row per exhibit, in the order the events happened.',
      task: "Show, for every exhibit, the label 'Exhibit <id>: <item>', the tidied town, found_on written like '24 March 2026', and the kind from “Documents and objects”. Order by found_on, then id.",
      starterSql:
        "SELECT 'Exhibit ' || id || ': ' || item,\n       ,\n       ,\n       \nFROM exhibits\nORDER BY ;",
      solutionSql:
        "SELECT 'Exhibit ' || id || ': ' || item, initcap(trim(town)), to_char(found_on, 'FMDD FMMonth YYYY'), CASE WHEN weight_kg IS NULL THEN 'document' WHEN weight_kg >= 100 THEN 'heavy' ELSE 'object' END FROM exhibits ORDER BY found_on, id;",
      ordered: true,
      hints: [
        'Reuse the pieces from this chapter: the label, initcap(trim(town)), to_char and the CASE.',
        'ORDER BY can sort by columns that are not shown.',
        'ORDER BY found_on, id',
      ],
      takeaway:
        'The bundle runs from the draft of 10 March to the lens of 24 March, every town spelled one way and every date written out. The court sits on 1 April. Nell Garrow, Bram Tully, Wynn Calder and Mirela Voss will answer for the dark lighthouse.',
    },
  ],
};
