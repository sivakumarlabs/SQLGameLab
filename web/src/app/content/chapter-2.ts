import type { Chapter } from '../core/levels/level';

/**
 * Chapter 2: The Second Gull. Joins: JOIN ... ON, aliases, several tables, LEFT JOIN, rows with
 * no match, self joins, joins on a range and the same table twice. Continues the case from
 * chapter 1 with the same ships and harbor log. Story, places and people are original.
 */
export const CHAPTER_2: Chapter = {
  id: 'c2',
  title: 'The Second Gull',
  intro:
    'The Grey Gull is still moored at berth C3, and the harbor master wants it searched at dawn. ' +
    'Before anyone boards, tie the records together: ships, crews, shore passes, cargo and the ' +
    'lighthouse door log. Each table holds part of the night. Only a join shows all of it.',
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
  id          integer PRIMARY KEY,
  name        text    NOT NULL,
  role        text    NOT NULL,
  ship_id     integer NOT NULL REFERENCES ships(id),
  vouched_by  integer REFERENCES crew(id)
);

CREATE TABLE shore_passes (
  id         integer   PRIMARY KEY,
  crew_id    integer   NOT NULL REFERENCES crew(id),
  issued_on  date      NOT NULL,
  out_at     timestamp NOT NULL,
  back_at    timestamp NOT NULL,
  signed_by  integer   NOT NULL REFERENCES crew(id)
);

CREATE TABLE door_log (
  id         integer   PRIMARY KEY,
  door       text      NOT NULL,
  opened_at  timestamp NOT NULL
);

CREATE TABLE cargo (
  id         integer   PRIMARY KEY,
  ship_id    integer   NOT NULL REFERENCES ships(id),
  item       text      NOT NULL,
  weight_kg  integer   NOT NULL,
  loaded_at  timestamp NOT NULL,
  loaded_by  integer   NOT NULL REFERENCES crew(id)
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
  (1,  'Ada Brannock',  'captain',   1, NULL),
  (2,  'Joss Pellow',   'deckhand',  1, 1),
  (3,  'Silas Wren',    'captain',   2, NULL),
  (4,  'Nell Garrow',   'navigator', 2, 3),
  (5,  'Bram Tully',    'deckhand',  2, 4),
  (6,  'Mira Holt',     'captain',   3, NULL),
  (7,  'Otto Grieve',   'engineer',  3, 6),
  (8,  'Tomas Quill',   'captain',   4, NULL),
  (9,  'Lise Morrow',   'cook',      4, 8),
  (10, 'Edda Fenn',     'captain',   5, NULL),
  (11, 'Kit Arden',     'navigator', 5, 10),
  (12, 'Rosa Dunmore',  'captain',   6, NULL),
  (13, 'Ivo Marsh',     'captain',   7, NULL),
  (14, 'Wynn Calder',   'cook',      7, 4),
  (15, 'Petra Lund',    'captain',   8, NULL),
  (16, 'Hal Brisk',     'engineer',  8, 15);

INSERT INTO shore_passes VALUES
  (1, 2,  '2026-03-11', '2026-03-11 10:00', '2026-03-11 16:00', 1),
  (2, 7,  '2026-03-13', '2026-03-13 20:00', '2026-03-13 23:00', 6),
  (3, 9,  '2026-03-14', '2026-03-14 18:00', '2026-03-14 21:00', 8),
  (4, 4,  '2026-03-14', '2026-03-14 19:00', '2026-03-14 22:30', 3),
  (5, 5,  '2026-03-14', '2026-03-14 21:00', '2026-03-15 01:00', 4),
  (6, 14, '2026-03-14', '2026-03-14 22:00', '2026-03-15 00:45', 4),
  (7, 11, '2026-03-15', '2026-03-15 09:00', '2026-03-15 12:00', 10);

INSERT INTO door_log VALUES
  (1, 'gate',      '2026-03-14 18:30'),
  (2, 'lamp room', '2026-03-14 20:15'),
  (3, 'store',     '2026-03-14 21:05'),
  (4, 'lamp room', '2026-03-14 23:40'),
  (5, 'gate',      '2026-03-14 23:55');

INSERT INTO cargo VALUES
  (1, 1, 'salt fish',     800,  '2026-03-11 08:00', 2),
  (2, 8, 'copper sheet',  1200, '2026-03-12 09:00', 16),
  (3, 3, 'coal',          5000, '2026-03-13 07:00', 7),
  (4, 3, 'machine parts', 650,  '2026-03-14 11:00', 7),
  (5, 4, 'wool bales',    300,  '2026-03-14 15:00', 9),
  (6, 7, 'lamp oil',      140,  '2026-03-15 00:30', 14),
  (7, 5, 'timber',        2200, '2026-03-15 08:00', 11);
`,
  levels: [
    {
      id: 'c2-01',
      title: 'Names, not numbers',
      concept: 'JOIN ... ON',
      story:
        'The harbor_log only stores ship numbers. To read the night of 14 March properly, you need each ship’s name next to its arrival. The names are in ships.',
      task: "Show the ship name and berth of every harbor_log entry that arrived on '2026-03-14'.",
      starterSql:
        'SELECT ships.name, harbor_log.berth\nFROM harbor_log\nJOIN ships ON ships.id = harbor_log.ship_id\nWHERE ;',
      solutionSql:
        "SELECT ships.name, harbor_log.berth FROM harbor_log JOIN ships ON ships.id = harbor_log.ship_id WHERE harbor_log.arrived_on = '2026-03-14';",
      hints: [
        'The join is written for you. It pairs each log entry with the ship whose id matches its ship_id.',
        'Finish the WHERE clause as in chapter 1, with the table name in front: harbor_log.arrived_on.',
        "WHERE harbor_log.arrived_on = '2026-03-14'",
      ],
      takeaway:
        "JOIN ... ON pairs rows of two tables wherever the condition is true. Three ships arrived that day: the Grey Gull, the Salt Whisper and the Seagull's Wake.",
    },
    {
      id: 'c2-02',
      title: 'Short names',
      concept: 'Table aliases',
      story:
        'Writing harbor_log in full gets old fast. The harbor master wants the Grey Gull’s crew list before anyone boards.',
      task: "Show the name and role of every crew member of the ship named 'Grey Gull'.",
      starterSql: 'SELECT c.name, c.role\nFROM crew AS c\nJOIN ships AS s ON \nWHERE ;',
      solutionSql:
        "SELECT c.name, c.role FROM crew AS c JOIN ships AS s ON s.id = c.ship_id WHERE s.name = 'Grey Gull';",
      hints: [
        'AS c gives crew the short name c, so c.name means crew.name.',
        'A sailor belongs to the ship whose id equals their ship_id: ON s.id = c.ship_id',
        "WHERE s.name = 'Grey Gull'",
      ],
      takeaway:
        'An alias is a short name for a table, valid inside one query. The Grey Gull carries a captain, a navigator and a deckhand.',
    },
    {
      id: 'c2-03',
      title: 'Ashore that night',
      concept: 'Three tables',
      story:
        'Sailors need a shore pass to leave their ship. Whoever took the lens was ashore on 14 March. But a pass names the sailor, not the ship.',
      task: "Show the sailor's name and their ship's name for every shore pass issued on '2026-03-14'.",
      starterSql:
        'SELECT c.name, s.name\nFROM shore_passes AS p\nJOIN crew AS c ON c.id = p.crew_id\n\nWHERE ;',
      solutionSql:
        "SELECT c.name, s.name FROM shore_passes AS p JOIN crew AS c ON c.id = p.crew_id JOIN ships AS s ON s.id = c.ship_id WHERE p.issued_on = '2026-03-14';",
      hints: [
        'Each JOIN adds one table. Pass to sailor is done; now add sailor to ship.',
        'JOIN ships AS s ON s.id = c.ship_id',
        "WHERE p.issued_on = '2026-03-14'",
      ],
      takeaway:
        'Chain joins to walk from table to table: pass to sailor, sailor to ship. Four sailors went ashore, two of them from the Grey Gull.',
    },
    {
      id: 'c2-04',
      title: 'What each ship carried',
      concept: 'LEFT JOIN',
      story:
        'The customs clerk keeps a cargo list. A plain JOIN hides every ship that declared nothing, and those are exactly the ships you want to see.',
      task: "Show every ship's name with the item of each cargo it declared. Ships with no cargo must still appear, with an empty item.",
      starterSql: 'SELECT s.name, c.item\nFROM ships AS s\nJOIN cargo AS c ON c.ship_id = s.id;',
      solutionSql:
        'SELECT s.name, c.item FROM ships AS s LEFT JOIN cargo AS c ON c.ship_id = s.id;',
      hints: [
        'Run the starter query and look for the Grey Gull. It is missing.',
        'LEFT JOIN keeps every row of the first table, here ships, even when nothing matches.',
        'Change JOIN to LEFT JOIN.',
      ],
      takeaway:
        "LEFT JOIN keeps every row of the first table and fills the other table's columns with NULL where nothing matches.",
    },
    {
      id: 'c2-05',
      title: 'Nothing to declare',
      concept: 'LEFT JOIN ... IS NULL',
      story:
        'A ship that sails this far with an empty hold earns nothing from the trip. The harbor master wants only those ships.',
      task: 'Show the name of every ship that declared no cargo at all.',
      starterSql:
        'SELECT s.name\nFROM ships AS s\nLEFT JOIN cargo AS c ON c.ship_id = s.id\nWHERE ;',
      solutionSql:
        'SELECT s.name FROM ships AS s LEFT JOIN cargo AS c ON c.ship_id = s.id WHERE c.id IS NULL;',
      hints: [
        'After a LEFT JOIN, a ship with no cargo has NULL in every cargo column.',
        'Test a column that is never empty in a real cargo row, such as c.id.',
        'WHERE c.id IS NULL',
      ],
      takeaway:
        'LEFT JOIN with IS NULL finds rows that have no match. The Grey Gull came in empty. So did the Copper Kettle, but it only arrived on the 15th.',
    },
    {
      id: 'c2-06',
      title: 'Who vouched for whom',
      concept: 'Self join',
      story:
        'No sailor signs on without someone to vouch for them, and the crew list records who did. Captains vouch for their own crews. Anyone else doing it is worth a look.',
      task: "Show each sailor's name next to the name of the person who vouched for them. Leave out sailors nobody vouched for.",
      starterSql:
        'SELECT sailor.name, voucher.name\nFROM crew AS sailor\nJOIN crew AS voucher ON ;',
      solutionSql:
        'SELECT sailor.name, voucher.name FROM crew AS sailor JOIN crew AS voucher ON voucher.id = sailor.vouched_by;',
      hints: [
        'The same table appears twice, under two aliases: one for the sailor, one for the voucher.',
        "vouched_by holds the voucher's id.",
        'ON voucher.id = sailor.vouched_by',
      ],
      takeaway:
        "A self join joins a table to itself, with two aliases. Nell Garrow, the Grey Gull's navigator, vouched for Bram Tully and for Wynn Calder, a cook on another ship.",
    },
    {
      id: 'c2-07',
      title: 'The lamp room door',
      concept: 'Join on a range',
      story:
        'The lighthouse door log has no names, only times. The keeper opened the lamp room at 20:15 for his round, and the lens was still there. Someone opened it again later.',
      task: "For every time the 'lamp room' door was opened, show the time and the name of each sailor whose shore pass covered that moment.",
      starterSql:
        'SELECT d.opened_at, c.name\nFROM door_log AS d\nJOIN shore_passes AS p ON d.opened_at BETWEEN \nJOIN crew AS c ON c.id = p.crew_id\nWHERE ;',
      solutionSql:
        "SELECT d.opened_at, c.name FROM door_log AS d JOIN shore_passes AS p ON d.opened_at BETWEEN p.out_at AND p.back_at JOIN crew AS c ON c.id = p.crew_id WHERE d.door = 'lamp room';",
      hints: [
        'A join condition does not have to use =. Any test that is true or false works.',
        'A sailor was ashore if the door opened between their out_at and back_at: BETWEEN p.out_at AND p.back_at',
        "WHERE d.door = 'lamp room'",
      ],
      takeaway:
        'ON can hold any condition, such as a time range. At 23:40 only two sailors were ashore: Bram Tully and Wynn Calder.',
    },
    {
      id: 'c2-08',
      title: 'A crate in the small hours',
      concept: 'Four tables',
      story:
        'Lamp oil is loaded by day. Yet the cargo list shows a load after midnight that weighs about as much as the lens: 140 kg.',
      task: "For cargo loaded after '2026-03-14 23:40', show the ship name, the item, its weight in kg, the name of the sailor who loaded it, and the date the ship departed.",
      starterSql:
        'SELECT s.name, g.item, g.weight_kg, c.name, h.departed_on\nFROM cargo AS g\nJOIN ships AS s ON s.id = g.ship_id\n\n\nWHERE ;',
      solutionSql:
        "SELECT s.name, g.item, g.weight_kg, c.name, h.departed_on FROM cargo AS g JOIN ships AS s ON s.id = g.ship_id JOIN crew AS c ON c.id = g.loaded_by JOIN harbor_log AS h ON h.ship_id = s.id WHERE g.loaded_at > '2026-03-14 23:40';",
      hints: [
        'Add one JOIN per table: crew for the loader, harbor_log for the departure.',
        'JOIN crew AS c ON c.id = g.loaded_by JOIN harbor_log AS h ON h.ship_id = s.id',
        "WHERE g.loaded_at > '2026-03-14 23:40'",
      ],
      takeaway:
        "Joins scale to as many tables as you need, one ON for each. Wynn Calder loaded 140 kg of “lamp oil” onto the Seagull's Wake at 00:30, and it sailed on the 15th. A second ship with a gull in its name.",
    },
    {
      id: 'c2-09',
      title: 'Signed in the wrong hand',
      concept: 'Same table twice',
      story:
        'Only a captain may sign a shore pass, and only for their own crew. Each pass records who signed it.',
      task: "For every shore pass issued on '2026-03-14', show the sailor's name and the name of the person who signed the pass.",
      starterSql:
        'SELECT sailor.name, signer.name\nFROM shore_passes AS p\nJOIN crew AS sailor ON sailor.id = p.crew_id\n\nWHERE ;',
      solutionSql:
        "SELECT sailor.name, signer.name FROM shore_passes AS p JOIN crew AS sailor ON sailor.id = p.crew_id JOIN crew AS signer ON signer.id = p.signed_by WHERE p.issued_on = '2026-03-14';",
      hints: [
        'crew plays two parts here: the sailor and the signer. Join it twice, with two aliases.',
        'JOIN crew AS signer ON signer.id = p.signed_by',
        "WHERE p.issued_on = '2026-03-14'",
      ],
      takeaway:
        'Join the same table twice when a row points to it twice. Nell Garrow is no captain, yet she signed the passes of Bram Tully and Wynn Calder.',
    },
    {
      id: 'c2-10',
      title: 'The hand behind it',
      concept: 'Joins together',
      story:
        'Two sailors were ashore when the lamp room opened at 23:40. Whoever signed their passes sent them there.',
      task: "Show, once, the name of whoever signed the shore passes of the sailors ashore when the 'lamp room' door opened at '2026-03-14 23:40'.",
      starterSql:
        'SELECT DISTINCT signer.name\nFROM door_log AS d\nJOIN shore_passes AS p ON \nJOIN crew AS signer ON \nWHERE ;',
      solutionSql:
        "SELECT DISTINCT signer.name FROM door_log AS d JOIN shore_passes AS p ON d.opened_at BETWEEN p.out_at AND p.back_at JOIN crew AS signer ON signer.id = p.signed_by WHERE d.door = 'lamp room' AND d.opened_at = '2026-03-14 23:40';",
      hints: [
        'Start with the range join from “The lamp room door” to find the passes.',
        'Then join crew as the signer, as in the last level: ON signer.id = p.signed_by',
        "WHERE d.door = 'lamp room' AND d.opened_at = '2026-03-14 23:40'",
      ],
      takeaway:
        "Nell Garrow signed both passes. She planned the theft, and the Grey Gull was only a decoy: the lens left port on the Seagull's Wake. Chapter 3 will follow it.",
    },
  ],
};
