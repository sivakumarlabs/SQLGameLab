import type { Chapter } from '../core/levels/level';

/**
 * Chapter 7: The Light Returns. Changing data: INSERT with RETURNING, several rows, INSERT ...
 * SELECT, UPDATE, UPDATE with an expression, UPDATE with a subquery, DELETE, ON CONFLICT,
 * several statements in one run, and a DELETE inside WITH. Learner SQL is always rolled back,
 * so every attempt starts from the same data. No identity or serial columns: sequences are not
 * rolled back, and a generated id would change from run to run. Story, places and people are
 * original.
 */
export const CHAPTER_7: Chapter = {
  id: 'c7',
  title: 'The Light Returns',
  intro:
    'The trial is over, and the great lens is back in Port Lumen. Before the lighthouse is ' +
    'lit again, the harbor master wants every record put right: the lens back on the ' +
    'inventory, new keepers on the roster, the guilty off the crew lists. Until now you have ' +
    'only read the records. This chapter changes them. Every change is undone after each run, ' +
    'so try as often as you like.',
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

CREATE TABLE crew (
  id       integer PRIMARY KEY,
  name     text    NOT NULL,
  role     text    NOT NULL,
  ship_id  integer NOT NULL REFERENCES ships(id)
);

CREATE TABLE verdicts (
  crew_id  integer PRIMARY KEY,
  verdict  text    NOT NULL
);

CREATE TABLE banned (
  crew_id  integer PRIMARY KEY,
  name     text    NOT NULL
);

CREATE TABLE keepers (
  id     integer PRIMARY KEY,
  name   text    NOT NULL,
  shift  text    NOT NULL
);

CREATE TABLE inventory (
  id            integer PRIMARY KEY,
  item          text    NOT NULL,
  location      text    NOT NULL,
  condition     text    NOT NULL,
  value_crowns  integer NOT NULL
);

CREATE TABLE archive (
  id           integer PRIMARY KEY,
  item         text    NOT NULL,
  archived_on  date    NOT NULL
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

INSERT INTO verdicts VALUES
  (3,  'cleared'),
  (4,  'guilty'),
  (5,  'guilty'),
  (14, 'guilty');

INSERT INTO keepers VALUES
  (1, 'Aldous Penn', 'night');

INSERT INTO inventory VALUES
  (1, 'lamp mechanism', 'lamp room',  'jammed', 3000),
  (2, 'spare wicks',    'store',      'good',   40),
  (3, 'storm lantern',  'lamp room',  'broken', 60),
  (4, 'fog bell',       'gallery',    'good',   900),
  (5, 'paraffin lamp',  'lamp room',  'broken', 120),
  (6, 'logbook',        'watch room', 'good',   5);
`,
  levels: [
    {
      id: 'c7-01',
      title: 'Back on the books',
      concept: 'INSERT and RETURNING',
      story:
        'The great lens is home, but the inventory still lists it as missing: it has no row at all. Put it back.',
      task: "Insert the lens into inventory with id 7, item 'great lens', location 'lamp room', condition 'cleaned' and value_crowns 90000. Return the new row.",
      starterSql: 'INSERT INTO inventory\nVALUES ();',
      solutionSql:
        "INSERT INTO inventory VALUES (7, 'great lens', 'lamp room', 'cleaned', 90000) RETURNING *;",
      hints: [
        'VALUES takes one value per column, in the order the columns were created: id, item, location, condition, value_crowns.',
        'RETURNING * at the end shows the row you inserted, the way SELECT shows rows.',
        "VALUES (7, 'great lens', 'lamp room', 'cleaned', 90000) RETURNING *",
      ],
      takeaway:
        'INSERT adds rows, and RETURNING shows what was written. Here every run is undone afterwards. In a real database the row would stay.',
    },
    {
      id: 'c7-02',
      title: 'New keepers',
      concept: 'Several rows at once',
      story:
        'Aldous Penn kept the light alone, and he will not do it again. Two sailors cleared of any part in the theft have signed on as keepers.',
      task: "Add two keepers in one INSERT: id 2, 'Joss Pellow', 'day', and id 3, 'Lise Morrow', 'night'. Return their names.",
      starterSql: "INSERT INTO keepers\nVALUES (2, 'Joss Pellow', 'day')\nRETURNING name;",
      solutionSql:
        "INSERT INTO keepers VALUES (2, 'Joss Pellow', 'day'), (3, 'Lise Morrow', 'night') RETURNING name;",
      hints: [
        'One INSERT can add many rows: separate them with commas.',
        'Each row goes in its own brackets.',
        "VALUES (2, 'Joss Pellow', 'day'), (3, 'Lise Morrow', 'night')",
      ],
      takeaway:
        'List several rows after VALUES to insert them together. The roster now has a keeper for every shift.',
    },
    {
      id: 'c7-03',
      title: 'Never again',
      concept: 'INSERT ... SELECT',
      story:
        'The harbor master keeps a list of sailors banned from Port Lumen. The court’s verdicts say who belongs on it.',
      task: "Insert into banned the id and name of every crew member whose verdict is 'guilty'. Return the names.",
      starterSql:
        "INSERT INTO banned (crew_id, name)\nSELECT \nFROM crew\nWHERE id IN (SELECT crew_id FROM verdicts WHERE verdict = 'guilty')\nRETURNING name;",
      solutionSql:
        "INSERT INTO banned (crew_id, name) SELECT id, name FROM crew WHERE id IN (SELECT crew_id FROM verdicts WHERE verdict = 'guilty') RETURNING name;",
      hints: [
        'INSERT can take its rows from a SELECT instead of VALUES.',
        'The SELECT must give the columns named after INSERT INTO banned, in that order.',
        'SELECT id, name',
      ],
      takeaway:
        'INSERT ... SELECT copies rows from a query. Nell Garrow, Bram Tully and Wynn Calder may not set foot in Port Lumen again. Silas Wren was cleared.',
    },
    {
      id: 'c7-04',
      title: 'The Grey Gull sails',
      concept: 'UPDATE',
      story:
        'The Grey Gull was held at berth C3 for the whole trial. It is released on 2 April, and its harbor_log entry needs a departure date.',
      task: "Set departed_on to '2026-04-02' on the harbor_log row of ship 2 that has no departure yet. Return the changed row.",
      starterSql: "UPDATE harbor_log\nSET departed_on = '2026-04-02'\nRETURNING *;",
      solutionSql:
        "UPDATE harbor_log SET departed_on = '2026-04-02' WHERE ship_id = 2 AND departed_on IS NULL RETURNING *;",
      hints: [
        'Run the starter and count the rows it returns. Without WHERE, UPDATE changes every row.',
        'Keep only ship 2’s row with an empty departed_on.',
        'WHERE ship_id = 2 AND departed_on IS NULL',
      ],
      takeaway:
        'UPDATE changes every row its WHERE matches, and every row in the table when there is no WHERE. Run the WHERE as a SELECT first if you are unsure.',
    },
    {
      id: 'c7-05',
      title: 'Worth more now',
      concept: 'UPDATE with an expression',
      story:
        'After the theft the insurer raised the value of everything in good condition by 10 percent.',
      task: "Raise value_crowns by 10 percent (times 110, divided by 100) for every item whose condition is 'good'. Return the item and its new value.",
      starterSql:
        "UPDATE inventory\nSET value_crowns = \nWHERE condition = 'good'\nRETURNING item, value_crowns;",
      solutionSql:
        "UPDATE inventory SET value_crowns = value_crowns * 110 / 100 WHERE condition = 'good' RETURNING item, value_crowns;",
      hints: [
        'The new value can be worked out from the old one in the same row.',
        'value_crowns on the right means the value before the update.',
        'SET value_crowns = value_crowns * 110 / 100',
      ],
      takeaway:
        'SET can compute from the row’s current values. Dividing whole numbers drops the remainder, so the 5-crown logbook stays at 5.',
    },
    {
      id: 'c7-06',
      title: 'A new navigator',
      concept: 'UPDATE with a subquery',
      story:
        'The Grey Gull cannot sail without a navigator. Kit Arden of the Northern Lark has agreed to transfer.',
      task: "Move Kit Arden to the ship named 'Grey Gull', looking up its id with a subquery. Return Kit's name and new ship_id.",
      starterSql:
        "UPDATE crew\nSET ship_id = ()\nWHERE name = 'Kit Arden'\nRETURNING name, ship_id;",
      solutionSql:
        "UPDATE crew SET ship_id = (SELECT id FROM ships WHERE name = 'Grey Gull') WHERE name = 'Kit Arden' RETURNING name, ship_id;",
      hints: [
        'A subquery that returns one value can be the new value of a column.',
        "Find the id of the ship whose name is 'Grey Gull'.",
        "SET ship_id = (SELECT id FROM ships WHERE name = 'Grey Gull')",
      ],
      takeaway:
        'A subquery can supply the new value, so you never copy an id by hand. Kit Arden now sails on ship 2.',
    },
    {
      id: 'c7-07',
      title: 'Off the crew lists',
      concept: 'DELETE',
      story:
        'Sailors in prison are not crew. Their rows come out of the crew table, and the banned list keeps their names.',
      task: "Delete every crew member whose verdict is 'guilty'. Return the names of the deleted rows.",
      starterSql: 'DELETE FROM crew\nWHERE \nRETURNING name;',
      solutionSql:
        "DELETE FROM crew WHERE id IN (SELECT crew_id FROM verdicts WHERE verdict = 'guilty') RETURNING name;",
      hints: [
        'DELETE removes every row its WHERE matches. Without WHERE it empties the table.',
        'The guilty crew ids are in verdicts.',
        "WHERE id IN (SELECT crew_id FROM verdicts WHERE verdict = 'guilty')",
      ],
      takeaway:
        'DELETE removes rows, and RETURNING shows what went. Three names leave the crew lists.',
    },
    {
      id: 'c7-08',
      title: 'Add or update',
      concept: 'ON CONFLICT',
      story:
        'The repair crew sent a list: the lamp mechanism is repaired, and new storm shutters, item 8, are fitted in the gallery. Item 1 already exists, so a plain INSERT fails.',
      task: "Insert (1, 'lamp mechanism', 'lamp room', 'repaired', 3000) and (8, 'storm shutters', 'gallery', 'new', 1500). When the id already exists, update its condition instead. Return each item and condition.",
      starterSql:
        "INSERT INTO inventory VALUES\n  (1, 'lamp mechanism', 'lamp room', 'repaired', 3000),\n  (8, 'storm shutters', 'gallery', 'new', 1500)\n\nRETURNING item, condition;",
      solutionSql:
        "INSERT INTO inventory VALUES (1, 'lamp mechanism', 'lamp room', 'repaired', 3000), (8, 'storm shutters', 'gallery', 'new', 1500) ON CONFLICT (id) DO UPDATE SET condition = excluded.condition RETURNING item, condition;",
      hints: [
        'Run the starter: the duplicate id 1 stops the whole INSERT.',
        'ON CONFLICT (id) DO UPDATE SET ... changes the existing row instead. excluded is the row you tried to insert.',
        'ON CONFLICT (id) DO UPDATE SET condition = excluded.condition',
      ],
      takeaway:
        'ON CONFLICT turns a duplicate into an update, which is often called an upsert. The mechanism is repaired and the shutters are added, in one statement.',
    },
    {
      id: 'c7-09',
      title: 'Change, then check',
      concept: 'Several statements in one run',
      story:
        'Before signing, the harbor master wants to see the lamp room as it will be with the lens back in it.',
      task: "In one run, insert the lens (7, 'great lens', 'lamp room', 'cleaned', 90000), then show each location with its number of items.",
      starterSql:
        "INSERT INTO inventory VALUES (7, 'great lens', 'lamp room', 'cleaned', 90000);\n",
      solutionSql:
        "INSERT INTO inventory VALUES (7, 'great lens', 'lamp room', 'cleaned', 90000); SELECT location, count(*) FROM inventory GROUP BY location;",
      hints: [
        'Statements separated by semicolons run in order, and each one sees the changes before it.',
        'The workbench checks the result of the last statement.',
        'Add: SELECT location, count(*) FROM inventory GROUP BY location;',
      ],
      takeaway:
        'Statements in the same run see each other’s changes. The lamp room now holds four items, the lens among them.',
    },
    {
      id: 'c7-10',
      title: 'Lights out for the old lamps',
      concept: 'DELETE inside WITH',
      story:
        'The storm lantern and the paraffin lamp kept a weak light burning while the lens was gone. Both are broken now. They leave the inventory and go to the archive, in one step, so nothing is lost on the way.',
      task: "Delete every inventory item whose condition is 'broken', and insert each deleted id and item into archive with archived_on '2026-04-02'. Return the archived items.",
      starterSql:
        "WITH gone AS (\n  DELETE FROM inventory\n  WHERE condition = 'broken'\n  RETURNING id, item\n)\nINSERT INTO archive (id, item, archived_on)\n\nRETURNING item;",
      solutionSql:
        "WITH gone AS (DELETE FROM inventory WHERE condition = 'broken' RETURNING id, item) INSERT INTO archive (id, item, archived_on) SELECT id, item, '2026-04-02' FROM gone RETURNING item;",
      hints: [
        'The rows that DELETE ... RETURNING gives back can be read inside WITH like a table, here gone.',
        'The INSERT takes its rows from a SELECT on gone, with the date added as a value.',
        "SELECT id, item, '2026-04-02' FROM gone",
      ],
      takeaway:
        'A WITH can hold a DELETE, and the main query can use the rows it removed. On the night of 2 April, the great lens of Port Lumen turns again, and its light reaches the sea.',
    },
  ],
};
