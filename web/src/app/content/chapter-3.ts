import type { Chapter } from '../core/levels/level';

/**
 * Chapter 3: Ports of Call. Aggregates: COUNT, MIN and MAX, GROUP BY, SUM, WHERE before
 * grouping, HAVING, AVG, COUNT(DISTINCT), ordering by an aggregate, and grouping a join.
 * Follows the lens from chapter 2 along the coast. Story, places and people are original.
 */
export const CHAPTER_3: Chapter = {
  id: 'c3',
  title: 'Ports of Call',
  intro:
    "The Seagull's Wake sailed on 15 March with the lens hidden in a crate of “lamp oil”. " +
    'Harbor offices along the coast have sent their records: every port call, and every entry ' +
    'their customs clerks wrote down. There are too many rows to read one by one. Count them, ' +
    'add them up and group them until the crate shows itself.',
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

CREATE TABLE ports (
  id       integer PRIMARY KEY,
  name     text    NOT NULL,
  country  text    NOT NULL
);

CREATE TABLE port_calls (
  id           integer PRIMARY KEY,
  ship_id      integer NOT NULL REFERENCES ships(id),
  port_id      integer NOT NULL REFERENCES ports(id),
  arrived_on   date    NOT NULL,
  departed_on  date
);

CREATE TABLE customs_entries (
  id              integer PRIMARY KEY,
  call_id         integer NOT NULL REFERENCES port_calls(id),
  item            text    NOT NULL,
  weight_kg       integer NOT NULL,
  declared_value  integer NOT NULL,
  consignee       text    NOT NULL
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

INSERT INTO ports VALUES
  (1, 'Port Lumen',    'Lumen'),
  (2, 'Calder Reach',  'Calderra'),
  (3, 'Esterhal Quay', 'Esterhal'),
  (4, 'Norvane Sound', 'Norvane'),
  (5, 'Fennmouth',     'Lumen');

INSERT INTO port_calls VALUES
  (1,  1, 2, '2026-03-13', '2026-03-14'),
  (2,  8, 4, '2026-03-15', '2026-03-17'),
  (3,  4, 3, '2026-03-16', '2026-03-17'),
  (4,  7, 2, '2026-03-16', '2026-03-16'),
  (5,  3, 4, '2026-03-17', '2026-03-19'),
  (6,  7, 5, '2026-03-17', '2026-03-18'),
  (7,  5, 3, '2026-03-18', '2026-03-19'),
  (8,  7, 3, '2026-03-19', '2026-03-20'),
  (9,  4, 5, '2026-03-19', '2026-03-20'),
  (10, 7, 4, '2026-03-21', NULL);

INSERT INTO customs_entries VALUES
  (1,  1,  'salt fish',     800,  1600,  'Quayside Stores'),
  (2,  1,  'lamp oil',      90,   180,   'Calder Light Board'),
  (3,  2,  'copper sheet',  1200, 14400, 'Norvane Foundry'),
  (4,  2,  'lamp oil',      200,  420,   'Norvane Foundry'),
  (5,  3,  'wool bales',    300,  2100,  'Esterhal Weavers'),
  (6,  3,  'lamp oil',      120,  250,   'Esterhal Harbor Trust'),
  (7,  4,  'rope',          220,  440,   'Quayside Stores'),
  (8,  5,  'coal',          5000, 4000,  'Norvane Foundry'),
  (9,  5,  'machine parts', 650,  9750,  'Norvane Foundry'),
  (10, 6,  'lamp oil',      140,  6300,  'Corvin Ashe'),
  (11, 7,  'timber',        2200, 3300,  'Esterhal Harbor Trust'),
  (12, 8,  'dried fruit',   400,  1200,  'Esterhal Harbor Trust'),
  (13, 9,  'salt',          500,  500,   'Quayside Stores'),
  (14, 9,  'lamp oil',      75,   150,   'Fennmouth Light Board'),
  (15, 10, 'tea',           180,  2700,  'Sound Traders');
`,
  levels: [
    {
      id: 'c3-01',
      title: 'How many stops',
      concept: 'COUNT(*)',
      story:
        "Before chasing the Seagull's Wake down the coast, find out how far it has gone. Each row of port_calls is one stop at one port.",
      task: "Count the port_calls rows of the Seagull's Wake, ship_id 7.",
      starterSql: 'SELECT count(*)\nFROM port_calls\nWHERE ;',
      solutionSql: 'SELECT count(*) FROM port_calls WHERE ship_id = 7;',
      hints: [
        'count(*) counts the rows that are left after WHERE.',
        'Keep only the rows of ship 7.',
        'WHERE ship_id = 7',
      ],
      takeaway:
        "count(*) turns many rows into one number. The Seagull's Wake made 4 stops after leaving Port Lumen.",
    },
    {
      id: 'c3-02',
      title: 'First and last',
      concept: 'MIN and MAX',
      story:
        'If the ship is still in a port, it can be searched. The latest arrival shows where it is now.',
      task: "Show the earliest and the latest arrived_on of the Seagull's Wake's port calls (ship_id 7).",
      starterSql: 'SELECT min(arrived_on), \nFROM port_calls\nWHERE ship_id = 7;',
      solutionSql: 'SELECT min(arrived_on), max(arrived_on) FROM port_calls WHERE ship_id = 7;',
      hints: [
        'min() gives the smallest value in a column, max() the largest. Both work on dates.',
        'Add max(arrived_on) after the comma.',
        'SELECT min(arrived_on), max(arrived_on)',
      ],
      takeaway:
        'min and max work on numbers, text and dates. The ship arrived at its first port on 16 March and its last on 21 March.',
    },
    {
      id: 'c3-03',
      title: 'Busy harbors',
      concept: 'GROUP BY',
      story:
        'Some ports see far more ships than others. The harbor master wants a count for each port, by name.',
      task: 'Show each port name with the number of port calls made there.',
      starterSql:
        'SELECT p.name, count(*)\nFROM port_calls AS c\nJOIN ports AS p ON p.id = c.port_id\n;',
      solutionSql:
        'SELECT p.name, count(*) FROM port_calls AS c JOIN ports AS p ON p.id = c.port_id GROUP BY p.name;',
      hints: [
        'Without GROUP BY, count(*) counts every row at once, and PostgreSQL refuses to show p.name next to it.',
        'GROUP BY makes one group per port name, and count(*) counts each group.',
        'Add GROUP BY p.name before the semicolon.',
      ],
      takeaway:
        'GROUP BY makes one result row per value, and the aggregate runs once per group. Port Lumen does not appear, because its visits are kept in harbor_log, not in port_calls.',
    },
    {
      id: 'c3-04',
      title: 'Who took delivery',
      concept: 'SUM',
      story:
        'Every customs entry names a consignee: the person or company who received the goods. Big traders take tonnes.',
      task: 'Show each consignee with the total weight_kg of everything they received.',
      starterSql: 'SELECT consignee, \nFROM customs_entries\nGROUP BY consignee;',
      solutionSql: 'SELECT consignee, sum(weight_kg) FROM customs_entries GROUP BY consignee;',
      hints: [
        'sum() adds up a column within each group.',
        'Put sum(weight_kg) after the comma.',
        'SELECT consignee, sum(weight_kg)',
      ],
      takeaway:
        'sum adds the values of each group. Most consignees are companies. One is a single person, Corvin Ashe, who took 140 kg.',
    },
    {
      id: 'c3-05',
      title: 'Oil for the lamps',
      concept: 'WHERE before GROUP BY',
      story:
        'Lighthouses burn lamp oil, so light boards buy it at every port. Anyone else buying it is worth a look.',
      task: "Show each consignee with the total weight_kg of 'lamp oil' they received. Leave out every other item.",
      starterSql: 'SELECT consignee, sum(weight_kg)\nFROM customs_entries\n\nGROUP BY consignee;',
      solutionSql:
        "SELECT consignee, sum(weight_kg) FROM customs_entries WHERE item = 'lamp oil' GROUP BY consignee;",
      hints: [
        'WHERE goes between FROM and GROUP BY.',
        'It removes rows before they are grouped, so only lamp oil is summed.',
        "WHERE item = 'lamp oil'",
      ],
      takeaway:
        'WHERE filters rows before grouping. Corvin Ashe received exactly 140 kg of lamp oil, the weight of the crate loaded in Port Lumen.',
    },
    {
      id: 'c3-06',
      title: 'The watch list',
      concept: 'HAVING',
      story:
        'Customs keep a watch list of goods that turn up again and again, because a common item makes a good disguise.',
      task: 'Show each item that appears in more than 2 customs entries, with its number of entries.',
      starterSql: 'SELECT item, count(*)\nFROM customs_entries\nGROUP BY item\n;',
      solutionSql: 'SELECT item, count(*) FROM customs_entries GROUP BY item HAVING count(*) > 2;',
      hints: [
        'WHERE cannot test count(*), because the groups do not exist yet when WHERE runs.',
        'HAVING comes after GROUP BY and filters whole groups.',
        'HAVING count(*) > 2',
      ],
      takeaway:
        'HAVING filters groups after they are made. Only lamp oil is on the list: five entries at four ports. Nobody looks twice at one more crate of it.',
    },
    {
      id: 'c3-07',
      title: 'An odd average',
      concept: 'AVG and ROUND',
      story:
        'Customs charge duty on the declared value, so nobody declares more than they must. Lamp oil is cheap.',
      task: 'Show each item with its average declared_value per entry, rounded to a whole number.',
      starterSql: 'SELECT item, round()\nFROM customs_entries\nGROUP BY item;',
      solutionSql: 'SELECT item, round(avg(declared_value)) FROM customs_entries GROUP BY item;',
      hints: [
        'avg() gives the average of each group. round() then removes the decimals.',
        'Put avg(declared_value) inside round().',
        'SELECT item, round(avg(declared_value))',
      ],
      takeaway:
        'avg is easily pulled by one large value. Lamp oil averages 1460 crowns an entry, though four of its five entries are under 500.',
    },
    {
      id: 'c3-08',
      title: 'Many ships, one buyer',
      concept: 'COUNT(DISTINCT)',
      story:
        'A trading house deals with many ships. A buyer who meets one ship, at one port, was waiting for that ship.',
      task: 'Show each consignee with the number of different ships that brought them goods.',
      starterSql:
        'SELECT e.consignee, count()\nFROM customs_entries AS e\nJOIN port_calls AS c ON c.id = e.call_id\nGROUP BY e.consignee;',
      solutionSql:
        'SELECT e.consignee, count(DISTINCT c.ship_id) FROM customs_entries AS e JOIN port_calls AS c ON c.id = e.call_id GROUP BY e.consignee;',
      hints: [
        'The ship of each entry is in port_calls, which the join brings in.',
        'count(DISTINCT column) counts different values, not rows.',
        'count(DISTINCT c.ship_id)',
      ],
      takeaway:
        'count(DISTINCT ...) counts each value once. The Quayside Stores and the Esterhal Harbor Trust deal with three ships each. Corvin Ashe dealt with one.',
    },
    {
      id: 'c3-09',
      title: 'Top of the duty list',
      concept: 'ORDER BY an aggregate',
      story:
        'The customs office ranks consignees by the value they declared. The names at the top pay the most duty.',
      task: 'Show the three consignees with the highest total declared_value, with their totals, highest first.',
      starterSql:
        'SELECT consignee, sum(declared_value)\nFROM customs_entries\nGROUP BY consignee\n;',
      solutionSql:
        'SELECT consignee, sum(declared_value) FROM customs_entries GROUP BY consignee ORDER BY sum(declared_value) DESC LIMIT 3;',
      ordered: true,
      hints: [
        'ORDER BY can sort by an aggregate, just like by a column.',
        'Then LIMIT keeps the first rows.',
        'ORDER BY sum(declared_value) DESC LIMIT 3',
      ],
      takeaway:
        'Sort by an aggregate to rank groups. Corvin Ashe declared more than every trading house but one, with a single crate.',
    },
    {
      id: 'c3-10',
      title: 'Forty-five crowns a kilo',
      concept: 'Grouping a join',
      story:
        'Lamp oil sells for about 2 crowns a kilo. Find any lamp oil declared at far more, and where it came ashore.',
      task: "For 'lamp oil' only, group by consignee, port name and ship name. Show those three for every group whose total declared_value divided by its total weight_kg is more than 10.",
      starterSql:
        "SELECT e.consignee, p.name, s.name\nFROM customs_entries AS e\nJOIN port_calls AS c ON c.id = e.call_id\nJOIN ports AS p ON \nJOIN ships AS s ON \nWHERE e.item = 'lamp oil'\nGROUP BY \nHAVING ;",
      solutionSql:
        "SELECT e.consignee, p.name, s.name FROM customs_entries AS e JOIN port_calls AS c ON c.id = e.call_id JOIN ports AS p ON p.id = c.port_id JOIN ships AS s ON s.id = c.ship_id WHERE e.item = 'lamp oil' GROUP BY e.consignee, p.name, s.name HAVING sum(e.declared_value) / sum(e.weight_kg) > 10;",
      hints: [
        'Finish the joins first: a port call has a port_id and a ship_id.',
        'GROUP BY can take several columns: GROUP BY e.consignee, p.name, s.name',
        'HAVING sum(e.declared_value) / sum(e.weight_kg) > 10',
      ],
      takeaway:
        "Corvin Ashe paid duty on 140 kg of lamp oil at 45 crowns a kilo, unloaded from the Seagull's Wake at Fennmouth. Nobody pays that for oil. The lens came ashore at Fennmouth, and Corvin Ashe has it.",
    },
  ],
};
