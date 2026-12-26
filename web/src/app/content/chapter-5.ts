import type { Chapter } from '../core/levels/level';

/**
 * Chapter 5: The Tower Room. Window functions: ROW_NUMBER, an aggregate OVER (), PARTITION BY,
 * the latest row per group, LAG, LEAD, running totals, the change from the previous row, RANK,
 * and a window in a CTE joined to other tables. Ends the case begun in chapter 1. Story,
 * places and people are original.
 */
export const CHAPTER_5: Chapter = {
  id: 'c5',
  title: 'The Tower Room',
  intro:
    'The Fennmouth Sea Museum is a narrow old building with a tower on top. With a warrant in ' +
    'hand, you have its storeroom log: every crate, every move from room to room, and the ' +
    'daily meter readings for the tower. To read a history, each row has to be compared with ' +
    'the rows around it. Window functions do that without collapsing the rows.',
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

CREATE TABLE rooms (
  id     integer PRIMARY KEY,
  name   text    NOT NULL,
  floor  integer NOT NULL
);

CREATE TABLE crates (
  id          integer PRIMARY KEY,
  label       text    NOT NULL,
  weight_kg   integer NOT NULL,
  arrived_on  date    NOT NULL
);

CREATE TABLE crate_moves (
  id        integer   PRIMARY KEY,
  crate_id  integer   NOT NULL REFERENCES crates(id),
  room_id   integer   NOT NULL REFERENCES rooms(id),
  moved_at  timestamp NOT NULL,
  moved_by  text      NOT NULL
);

CREATE TABLE tower_meter (
  read_on  date    PRIMARY KEY,
  kwh      integer NOT NULL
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

INSERT INTO rooms VALUES
  (1, 'Main Hall',  0),
  (2, 'Map Room',   1),
  (3, 'East Store', 0),
  (4, 'Workshop',   0),
  (5, 'Tower Room', 2),
  (6, 'Cellar',    -1);

INSERT INTO crates VALUES
  (1, 'ship models',    60,  '2026-02-11'),
  (2, 'old charts',     25,  '2026-02-26'),
  (3, 'brass sextants', 40,  '2026-03-03'),
  (4, 'figurehead',     210, '2026-03-12'),
  (5, 'lamp oil',       140, '2026-03-19'),
  (6, 'diving helmet',  35,  '2026-03-21');

INSERT INTO crate_moves VALUES
  (1,  1, 3, '2026-02-11 10:00', 'Tobin Hale'),
  (2,  1, 1, '2026-02-20 09:30', 'Tobin Hale'),
  (3,  2, 3, '2026-02-26 11:00', 'Greta Munn'),
  (4,  2, 2, '2026-03-02 14:00', 'Greta Munn'),
  (5,  3, 3, '2026-03-03 10:15', 'Tobin Hale'),
  (6,  4, 3, '2026-03-12 16:00', 'Tobin Hale'),
  (7,  3, 4, '2026-03-13 09:00', 'Greta Munn'),
  (8,  4, 1, '2026-03-16 10:00', 'Greta Munn'),
  (9,  3, 2, '2026-03-19 15:00', 'Greta Munn'),
  (10, 5, 6, '2026-03-19 18:40', 'Mirela Voss'),
  (11, 5, 4, '2026-03-19 23:10', 'Mirela Voss'),
  (12, 5, 5, '2026-03-20 06:30', 'Mirela Voss'),
  (13, 6, 3, '2026-03-21 11:00', 'Tobin Hale');

INSERT INTO tower_meter VALUES
  ('2026-03-15', 4),
  ('2026-03-16', 5),
  ('2026-03-17', 4),
  ('2026-03-18', 5),
  ('2026-03-19', 4),
  ('2026-03-20', 31),
  ('2026-03-21', 29),
  ('2026-03-22', 33),
  ('2026-03-23', 30);
`,
  levels: [
    {
      id: 'c5-01',
      title: 'In order of arrival',
      concept: 'ROW_NUMBER()',
      story:
        'The museum numbers nothing, so the storeroom log is a jumble. Give each crate a number by the day it arrived.',
      task: "Show each crate's label and arrived_on, with a number counting the crates in order of arrival.",
      starterSql: 'SELECT label, arrived_on, row_number()\nFROM crates;',
      solutionSql: 'SELECT label, arrived_on, row_number() OVER (ORDER BY arrived_on) FROM crates;',
      hints: [
        'row_number() is a window function, so it needs OVER (...) after it. A window function looks across rows but keeps every row.',
        'Inside OVER, ORDER BY says which row is number 1.',
        'row_number() OVER (ORDER BY arrived_on)',
      ],
      takeaway:
        'row_number() numbers rows in the order set by OVER (ORDER BY ...). The lamp oil crate came fifth, on 19 March, the day Corvin Ashe left the Anchor Inn.',
    },
    {
      id: 'c5-02',
      title: 'Part of the whole',
      concept: 'An aggregate OVER ()',
      story:
        'The storeroom floor takes only so much weight. The porters want each crate next to the weight of everything together.',
      task: "Show each crate's label and weight_kg, with the total weight_kg of all crates on every row.",
      starterSql: 'SELECT label, weight_kg, sum(weight_kg)\nFROM crates;',
      solutionSql: 'SELECT label, weight_kg, sum(weight_kg) OVER () FROM crates;',
      hints: [
        'As written, sum() needs GROUP BY and would collapse the rows.',
        'Add OVER () after sum(weight_kg). Empty brackets mean the window is every row.',
        'sum(weight_kg) OVER ()',
      ],
      takeaway:
        'An aggregate with OVER () adds a total to every row instead of collapsing them. The six crates weigh 510 kg, and the lamp oil is more than a quarter of it.',
    },
    {
      id: 'c5-03',
      title: 'Restless crates',
      concept: 'PARTITION BY',
      story:
        'Most crates are moved once into the store and once onto display. A crate that moves more than that is being handled for a reason.',
      task: 'Show the crate_id and moved_at of every move, with the number of moves made by the same crate.',
      starterSql: 'SELECT crate_id, moved_at, count(*) OVER ()\nFROM crate_moves;',
      solutionSql:
        'SELECT crate_id, moved_at, count(*) OVER (PARTITION BY crate_id) FROM crate_moves;',
      hints: [
        'OVER () counts every move. PARTITION BY splits the rows into groups first.',
        'Each window should hold only the moves of one crate.',
        'count(*) OVER (PARTITION BY crate_id)',
      ],
      takeaway:
        'PARTITION BY gives each group its own window while keeping every row. Crates 3 and 5 moved three times. Crate 3 took two weeks. Crate 5, the lamp oil, took less than twelve hours.',
    },
    {
      id: 'c5-04',
      title: 'Where everything is now',
      concept: 'Latest row per group',
      story:
        'The warrant covers one search, so you have to know where to look. A crate is wherever its last move put it.',
      task: 'Show the crate_id and room_id of each crate’s most recent move.',
      starterSql:
        'WITH ranked AS (\n  SELECT crate_id, room_id,\n         row_number() OVER (PARTITION BY crate_id ORDER BY ) AS n\n  FROM crate_moves\n)\nSELECT crate_id, room_id\nFROM ranked\nWHERE ;',
      solutionSql:
        'WITH ranked AS (SELECT crate_id, room_id, row_number() OVER (PARTITION BY crate_id ORDER BY moved_at DESC) AS n FROM crate_moves) SELECT crate_id, room_id FROM ranked WHERE n = 1;',
      hints: [
        'Number each crate’s moves newest first, so the latest move is number 1.',
        'ORDER BY moved_at DESC inside OVER, then keep the rows where n is 1.',
        'WHERE n = 1',
      ],
      takeaway:
        'Number the rows of each group newest first and keep number 1 to get the latest row per group. Every crate is on display or in the East Store, except crate 5. It is in room 5, the Tower Room, which visitors never enter.',
    },
    {
      id: 'c5-05',
      title: 'Room by room',
      concept: 'LAG',
      story:
        'Crate 5 went from room to room on its first night. Lay its moves side by side to see the path.',
      task: 'For crate 5 only, show the moved_at and room name of each move, with the name of the room it was in before.',
      starterSql:
        'SELECT m.moved_at, r.name, lag() OVER (ORDER BY m.moved_at)\nFROM crate_moves AS m\nJOIN rooms AS r ON r.id = m.room_id\nWHERE m.crate_id = 5;',
      solutionSql:
        'SELECT m.moved_at, r.name, lag(r.name) OVER (ORDER BY m.moved_at) FROM crate_moves AS m JOIN rooms AS r ON r.id = m.room_id WHERE m.crate_id = 5;',
      hints: [
        'lag(column) reads that column from the row before, in the order OVER gives.',
        'The first row has no row before it, so lag gives NULL there.',
        'lag(r.name) OVER (ORDER BY m.moved_at)',
      ],
      takeaway:
        'lag looks back one row. The crate went down to the Cellar, then to the Workshop, then up to the Tower Room. Mirela Voss moved it each time, at night.',
    },
    {
      id: 'c5-06',
      title: 'How long it stayed',
      concept: 'LEAD',
      story:
        'A lens wrapped for a sea voyage has to be unpacked and cleaned before it can be used.',
      task: 'For crate 5 only, show each moved_at with the time until its next move.',
      starterSql:
        'SELECT moved_at, lead(moved_at) OVER (ORDER BY moved_at) \nFROM crate_moves\nWHERE crate_id = 5;',
      solutionSql:
        'SELECT moved_at, lead(moved_at) OVER (ORDER BY moved_at) - moved_at FROM crate_moves WHERE crate_id = 5;',
      hints: [
        'lead(column) reads the next row, the way lag reads the one before.',
        'Subtracting one timestamp from another gives an interval.',
        'lead(moved_at) OVER (ORDER BY moved_at) - moved_at',
      ],
      takeaway:
        'lead looks forward one row. The crate spent 4.5 hours in the Cellar and more than 7 in the Workshop, long enough to unpack a lens and clean it. Its last row is empty: it has not moved since.',
    },
    {
      id: 'c5-07',
      title: 'The meter runs',
      concept: 'Running total',
      story:
        'The Tower Room has its own electricity meter. The town bills the museum for the total, and the clerk wants it day by day.',
      task: "Show each tower_meter row's read_on and kwh, with the running total of kwh up to and including that day.",
      starterSql: 'SELECT read_on, kwh, sum(kwh) OVER ()\nFROM tower_meter;',
      solutionSql: 'SELECT read_on, kwh, sum(kwh) OVER (ORDER BY read_on) FROM tower_meter;',
      hints: [
        'With ORDER BY inside OVER, sum adds up the rows from the first one to the current one.',
        'Order by the reading date.',
        'sum(kwh) OVER (ORDER BY read_on)',
      ],
      takeaway:
        'A window with ORDER BY makes a running total. The tower used 22 kWh in five days, then more than that in a single day.',
    },
    {
      id: 'c5-08',
      title: 'The jump',
      concept: 'Change from the row before',
      story:
        'A storeroom uses a little power for its lights. A lighthouse lamp uses a great deal. Find the day the tower’s use changed.',
      task: 'Show each read_on and kwh, with the change in kwh from the day before.',
      starterSql: 'SELECT read_on, kwh, kwh - \nFROM tower_meter;',
      solutionSql: 'SELECT read_on, kwh, kwh - lag(kwh) OVER (ORDER BY read_on) FROM tower_meter;',
      hints: [
        'The day before is the row before when the rows are ordered by read_on.',
        'Subtract lag(kwh) from kwh.',
        'kwh - lag(kwh) OVER (ORDER BY read_on)',
      ],
      takeaway:
        'Subtracting lag from the current value gives the change from the row before. On 20 March the tower jumped by 27 kWh and stayed high. Something in the Tower Room is being lit every night.',
    },
    {
      id: 'c5-09',
      title: 'Who carries the crates',
      concept: 'RANK',
      story:
        'Museums have porters for heavy lifting. Curators do not carry crates up tower stairs at dawn.',
      task: 'Show each moved_by with their number of moves and their rank, the busiest first.',
      starterSql: 'SELECT moved_by, count(*), \nFROM crate_moves\nGROUP BY moved_by;',
      solutionSql:
        'SELECT moved_by, count(*), rank() OVER (ORDER BY count(*) DESC) FROM crate_moves GROUP BY moved_by;',
      hints: [
        'Window functions run after GROUP BY, so they can use count(*).',
        'rank() gives tied rows the same rank and skips the next one.',
        'rank() OVER (ORDER BY count(*) DESC)',
      ],
      takeaway:
        'rank() ranks rows, and ties share a rank: the two porters are both first, and Mirela Voss is third, not second. All three of her moves were the same crate.',
    },
    {
      id: 'c5-10',
      title: 'The lamp in the tower',
      concept: 'Windows with joins',
      story:
        'One last check before the search. Put the day the tower’s power jumped next to the move that took a crate into the tower that same day.',
      task: 'Find the days whose kwh is more than twice the day before. For each, show the read_on, the moved_by and the crate label of any move into room 5 on that day.',
      starterSql:
        'WITH daily AS (\n  SELECT read_on, kwh, lag(kwh) OVER (ORDER BY read_on) AS before\n  FROM tower_meter\n)\nSELECT d.read_on, m.moved_by, c.label\nFROM daily AS d\nJOIN crate_moves AS m ON \nJOIN crates AS c ON c.id = m.crate_id\nWHERE ;',
      solutionSql:
        'WITH daily AS (SELECT read_on, kwh, lag(kwh) OVER (ORDER BY read_on) AS before FROM tower_meter) SELECT d.read_on, m.moved_by, c.label FROM daily AS d JOIN crate_moves AS m ON m.moved_at::date = d.read_on AND m.room_id = 5 JOIN crates AS c ON c.id = m.crate_id WHERE d.kwh > 2 * d.before;',
      hints: [
        'moved_at is a timestamp and read_on a date. m.moved_at::date keeps only the date, so the two can be compared.',
        'Join on the same day and room 5: ON m.moved_at::date = d.read_on AND m.room_id = 5',
        'WHERE d.kwh > 2 * d.before',
      ],
      takeaway:
        'At dawn on 20 March Mirela Voss carried the lamp oil crate into the Tower Room, and that night its lamp began to burn. The warrant is served at noon. In the Tower Room, under a dust sheet, stands the great lens of Port Lumen. Case closed: the light is going home.',
    },
  ],
};
