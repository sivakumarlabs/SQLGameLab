import type { Chapter } from '../core/levels/level';

/**
 * Chapter 4: The Fennmouth Ledger. Subqueries and sets: NOT IN, a subquery that returns one
 * value, IN, comparing with an average, correlated subqueries, EXISTS, WITH (CTEs),
 * INTERSECT and UNION. Finds out who is behind "Corvin Ashe" from chapter 3. Story, places
 * and people are original.
 */
export const CHAPTER_4: Chapter = {
  id: 'c4',
  title: 'The Fennmouth Ledger',
  intro:
    'Corvin Ashe took the crate ashore at Fennmouth, a quiet town with two inns and two banks. ' +
    'The town clerk has lent you the resident register, the inn guest books and the bank ' +
    'ledgers. Somewhere in them, the name Corvin Ashe leads to someone real. This time one ' +
    'query is not enough: ask a question inside another.',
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

CREATE TABLE residents (
  id          integer PRIMARY KEY,
  name        text    NOT NULL,
  street      text    NOT NULL,
  occupation  text    NOT NULL
);

CREATE TABLE accounts (
  id         integer PRIMARY KEY,
  holder_id  integer NOT NULL REFERENCES residents(id),
  bank       text    NOT NULL,
  opened_on  date    NOT NULL
);

CREATE TABLE lodgings (
  id           integer PRIMARY KEY,
  guest_name   text    NOT NULL,
  inn          text    NOT NULL,
  checked_in   date    NOT NULL,
  checked_out  date    NOT NULL,
  paid_by      integer REFERENCES accounts(id)
);

CREATE TABLE drafts (
  id            integer PRIMARY KEY,
  from_account  integer NOT NULL REFERENCES accounts(id),
  payee         text    NOT NULL,
  amount        integer NOT NULL,
  paid_on       date    NOT NULL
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

INSERT INTO residents VALUES
  (1, 'Mirela Voss',  'Lantern Row',  'museum curator'),
  (2, 'Abel Tarrow',  'Quay Street',  'ship chandler'),
  (3, 'Hester Bale',  'Quay Street',  'innkeeper'),
  (4, 'Jonah Pike',   'Mill Lane',    'harbor pilot'),
  (5, 'Ruth Ellery',  'Lantern Row',  'schoolteacher'),
  (6, 'Dov Marren',   'Mill Lane',    'fisherman'),
  (7, 'Ilse Cordray', 'Chapel Street', 'notary');

INSERT INTO accounts VALUES
  (1, 1, 'Fennmouth Savings', '2019-05-02'),
  (2, 2, 'Fennmouth Savings', '2015-09-14'),
  (3, 3, 'Coast Mutual',      '2012-04-30'),
  (4, 1, 'Coast Mutual',      '2026-03-01'),
  (5, 4, 'Fennmouth Savings', '2020-01-20'),
  (6, 5, 'Coast Mutual',      '2018-11-05'),
  (7, 7, 'Fennmouth Savings', '2010-06-18');

INSERT INTO lodgings VALUES
  (1, 'Pell Dorrance', 'Anchor Inn', '2026-03-12', '2026-03-14', NULL),
  (2, 'Dov Marren',    'Tide House', '2026-03-10', '2026-03-13', NULL),
  (3, 'Corvin Ashe',   'Anchor Inn', '2026-03-16', '2026-03-19', 4),
  (4, 'Sabine Rook',   'Tide House', '2026-03-15', '2026-03-18', NULL),
  (5, 'Ruth Ellery',   'Anchor Inn', '2026-03-17', '2026-03-18', 6),
  (6, 'Tamsin Hollow', 'Tide House', '2026-03-18', '2026-03-21', 2),
  (7, 'Edwin Strake',  'Anchor Inn', '2026-03-19', '2026-03-20', NULL);

INSERT INTO drafts VALUES
  (1,  1, 'Fennmouth Sea Museum', 300,  '2026-03-02'),
  (2,  2, 'Otto Grieve',          2600, '2026-03-05'),
  (3,  1, 'Ruth Ellery',          150,  '2026-03-08'),
  (4,  4, 'Nell Garrow',          4000, '2026-03-10'),
  (5,  3, 'Coast Fish Market',    450,  '2026-03-11'),
  (6,  5, 'Pilots Guild',         200,  '2026-03-12'),
  (7,  4, 'Wynn Calder',          1500, '2026-03-14'),
  (8,  7, 'Fennmouth Council',    1200, '2026-03-15'),
  (9,  4, 'Fennmouth Customs',    630,  '2026-03-17'),
  (10, 6, 'Anchor Inn',           90,   '2026-03-17'),
  (11, 4, 'Anchor Inn',           360,  '2026-03-19'),
  (12, 2, 'Tide House',           300,  '2026-03-21');
`,
  levels: [
    {
      id: 'c4-01',
      title: 'Strangers in town',
      concept: 'NOT IN (subquery)',
      story:
        'Fennmouth is small, and the clerk keeps a register of everyone who lives there. Anyone in the inn guest books who is not in the register came from somewhere else.',
      task: 'Show the guest_name of every lodging whose guest is not a resident.',
      starterSql:
        'SELECT guest_name\nFROM lodgings\nWHERE guest_name NOT IN (SELECT  FROM residents);',
      solutionSql:
        'SELECT guest_name FROM lodgings WHERE guest_name NOT IN (SELECT name FROM residents);',
      hints: [
        'The query in brackets runs first and gives a list. NOT IN keeps the rows whose value is not in that list.',
        'The list should be every resident’s name.',
        'NOT IN (SELECT name FROM residents)',
      ],
      takeaway:
        'A subquery is a query inside another. Five guests were visitors, Corvin Ashe among them. The name is not in the town register.',
    },
    {
      id: 'c4-02',
      title: 'Who paid for the room',
      concept: 'Subquery that returns one value',
      story:
        'Corvin Ashe did not pay the Anchor Inn in cash. The guest book records the bank account that paid, and the bank records whose account it is.',
      task: "Show the name of the resident who holds the account that paid for Corvin Ashe's lodging.",
      starterSql:
        'SELECT name\nFROM residents\nWHERE id = (\n  SELECT holder_id FROM accounts\n  WHERE id = (SELECT  FROM lodgings WHERE )\n);',
      solutionSql:
        "SELECT name FROM residents WHERE id = (SELECT holder_id FROM accounts WHERE id = (SELECT paid_by FROM lodgings WHERE guest_name = 'Corvin Ashe'));",
      hints: [
        'Read from the inside out: the innermost query finds the account, the middle one its holder, the outer one the name.',
        'The innermost query needs the paid_by of the lodging whose guest_name is Corvin Ashe.',
        "SELECT paid_by FROM lodgings WHERE guest_name = 'Corvin Ashe'",
      ],
      takeaway:
        'A subquery that returns one value can stand wherever a value can, here after =. The room was paid for by Mirela Voss, the curator of the town museum.',
    },
    {
      id: 'c4-03',
      title: 'Where her money went',
      concept: 'IN (subquery)',
      story:
        'Mirela Voss, resident 1, may hold more than one account. Every draft she wrote is in the bank ledger.',
      task: 'Show the payee, amount and paid_on of every draft sent from any account held by resident 1.',
      starterSql: 'SELECT payee, amount, paid_on\nFROM drafts\nWHERE from_account IN ();',
      solutionSql:
        'SELECT payee, amount, paid_on FROM drafts WHERE from_account IN (SELECT id FROM accounts WHERE holder_id = 1);',
      hints: [
        'IN works with a list from a subquery, not only with a written list.',
        'The list is the id of every account whose holder_id is 1.',
        'IN (SELECT id FROM accounts WHERE holder_id = 1)',
      ],
      takeaway:
        'IN (subquery) matches against every value the subquery returns. On 10 March, four days before the theft, Mirela Voss paid 4000 crowns to Nell Garrow.',
    },
    {
      id: 'c4-04',
      title: 'Bigger than usual',
      concept: 'Comparing with an average',
      story:
        'The bank flags any draft larger than the average draft. Not every large draft is a crime, but each one has a story.',
      task: 'Show the payee and amount of every draft larger than the average amount of all drafts.',
      starterSql: 'SELECT payee, amount\nFROM drafts\nWHERE amount > ;',
      solutionSql:
        'SELECT payee, amount FROM drafts WHERE amount > (SELECT avg(amount) FROM drafts);',
      hints: [
        'WHERE amount > avg(amount) is refused, because aggregates are not allowed in WHERE.',
        'A subquery can work out the average first.',
        'WHERE amount > (SELECT avg(amount) FROM drafts)',
      ],
      takeaway:
        'A subquery can compute a figure for the outer query to compare with. Four drafts beat the average of about 982, and three of the payees share a name with a sailor from Port Lumen.',
    },
    {
      id: 'c4-05',
      title: 'Out of character',
      concept: 'Correlated subquery',
      story:
        'A large draft from a rich account is normal. What matters is a draft that is large for its own account.',
      task: 'Show the payee and amount of every draft larger than the average of the drafts from the same account.',
      starterSql:
        'SELECT d.payee, d.amount\nFROM drafts AS d\nWHERE d.amount > (\n  SELECT avg(x.amount) FROM drafts AS x\n  WHERE \n);',
      solutionSql:
        'SELECT d.payee, d.amount FROM drafts AS d WHERE d.amount > (SELECT avg(x.amount) FROM drafts AS x WHERE x.from_account = d.from_account);',
      hints: [
        'The subquery can use a column of the outer row. It then runs once for each row.',
        'Average only the drafts whose account is the same as the outer draft’s account.',
        'WHERE x.from_account = d.from_account',
      ],
      takeaway:
        'A correlated subquery refers to the outer row, so its answer changes from row to row. Three drafts stand out for their own account, and the largest is the 4000 to Nell Garrow.',
    },
    {
      id: 'c4-06',
      title: 'Big spenders',
      concept: 'EXISTS',
      story:
        'Only two residents of Fennmouth have ever sent a draft over 2000 crowns. The inspector wants their names.',
      task: 'Show the name of every resident for whom a draft over 2000 exists from one of their accounts.',
      starterSql:
        'SELECT r.name\nFROM residents AS r\nWHERE EXISTS (\n  SELECT 1\n  FROM accounts AS a\n  JOIN drafts AS d ON d.from_account = a.id\n  WHERE \n);',
      solutionSql:
        'SELECT r.name FROM residents AS r WHERE EXISTS (SELECT 1 FROM accounts AS a JOIN drafts AS d ON d.from_account = a.id WHERE a.holder_id = r.id AND d.amount > 2000);',
      hints: [
        'EXISTS is true when the subquery returns at least one row. What it selects does not matter, so SELECT 1 is enough.',
        'Tie the subquery to the outer resident with a.holder_id = r.id, then test the amount.',
        'WHERE a.holder_id = r.id AND d.amount > 2000',
      ],
      takeaway:
        'EXISTS asks whether any row matches. Abel Tarrow paid Otto Grieve for engine parts, which the chandler’s books confirm. Mirela Voss has no such excuse.',
    },
    {
      id: 'c4-07',
      title: 'A new account',
      concept: 'WITH (CTE)',
      story:
        'Accounts that move a lot of money are worth a closer look, especially new ones. Work out each account’s total first, then pick the large ones.',
      task: 'Using WITH, total the drafts of each account. Show the id, bank and opened_on of every account whose drafts total more than 2000, with that total.',
      starterSql:
        'WITH totals AS (\n  SELECT from_account, sum(amount) AS total\n  FROM drafts\n  GROUP BY from_account\n)\nSELECT a.id, a.bank, a.opened_on, t.total\nFROM totals AS t\nJOIN accounts AS a ON \nWHERE ;',
      solutionSql:
        'WITH totals AS (SELECT from_account, sum(amount) AS total FROM drafts GROUP BY from_account) SELECT a.id, a.bank, a.opened_on, t.total FROM totals AS t JOIN accounts AS a ON a.id = t.from_account WHERE t.total > 2000;',
      hints: [
        'WITH gives a query a name, here totals. The main query then uses it like a table.',
        'Join each total to its account: ON a.id = t.from_account',
        'WHERE t.total > 2000',
      ],
      takeaway:
        'A CTE (WITH) names a step so the main query stays readable. Account 4 opened on 1 March and sent 6490 crowns in three weeks. It belongs to Mirela Voss.',
    },
    {
      id: 'c4-08',
      title: 'Names on both lists',
      concept: 'INTERSECT',
      story:
        'The crew list from Port Lumen and the Fennmouth bank ledger were written 200 miles apart. Any name on both lists links the two towns.',
      task: 'Show every name that is both a crew member’s name and a draft payee.',
      starterSql: 'SELECT name FROM crew\n\nSELECT payee FROM drafts;',
      solutionSql: 'SELECT name FROM crew INTERSECT SELECT payee FROM drafts;',
      hints: [
        'INTERSECT keeps the rows that both queries return.',
        'Both queries must return the same number of columns, of matching types.',
        'Put INTERSECT between the two queries.',
      ],
      takeaway:
        'INTERSECT returns the rows two queries have in common. Three sailors were paid from Fennmouth: Nell Garrow, Otto Grieve and Wynn Calder.',
    },
    {
      id: 'c4-09',
      title: 'Everything she paid for',
      concept: 'UNION',
      story:
        'The inspector wants one list of everyone and everything Mirela Voss paid for: the payees of her drafts, and the guests whose rooms her accounts paid.',
      task: 'Combine, without repeats, the payee of every draft from resident 1’s accounts and the guest_name of every lodging paid by resident 1’s accounts.',
      starterSql:
        'SELECT payee FROM drafts\nWHERE from_account IN (SELECT id FROM accounts WHERE holder_id = 1)\n\nSELECT guest_name FROM lodgings\nWHERE paid_by IN (SELECT id FROM accounts WHERE holder_id = 1);',
      solutionSql:
        'SELECT payee FROM drafts WHERE from_account IN (SELECT id FROM accounts WHERE holder_id = 1) UNION SELECT guest_name FROM lodgings WHERE paid_by IN (SELECT id FROM accounts WHERE holder_id = 1);',
      hints: [
        'UNION stacks the rows of two queries into one result.',
        'Plain UNION removes repeated rows. UNION ALL would keep them.',
        'Put UNION between the two queries.',
      ],
      takeaway:
        'UNION joins two results end to end and drops repeats. Her money reached Nell Garrow, Wynn Calder, the customs office, the Anchor Inn and Corvin Ashe: every step of the theft.',
    },
    {
      id: 'c4-10',
      title: 'The collector',
      concept: 'Putting it together',
      story:
        'One sailor paid from Fennmouth could be honest trade. Paying two different sailors from Port Lumen is a plan.',
      task: 'Show the name of every resident whose accounts paid more than one different crew member.',
      starterSql:
        'WITH crew_paid AS (\n  SELECT from_account, payee\n  FROM drafts\n  WHERE payee IN ()\n)\nSELECT r.name\nFROM crew_paid AS c\nJOIN accounts AS a ON a.id = c.from_account\nJOIN residents AS r ON r.id = a.holder_id\nGROUP BY r.name\nHAVING ;',
      solutionSql:
        'WITH crew_paid AS (SELECT from_account, payee FROM drafts WHERE payee IN (SELECT name FROM crew)) SELECT r.name FROM crew_paid AS c JOIN accounts AS a ON a.id = c.from_account JOIN residents AS r ON r.id = a.holder_id GROUP BY r.name HAVING count(DISTINCT c.payee) > 1;',
      hints: [
        'In the CTE, keep only drafts whose payee is a crew member’s name: IN (SELECT name FROM crew)',
        'Each resident is one group after GROUP BY. Count the different payees in it.',
        'HAVING count(DISTINCT c.payee) > 1',
      ],
      takeaway:
        'Mirela Voss paid Nell Garrow and Wynn Calder from an account she opened two weeks before the theft, then paid for Corvin Ashe’s room and the duty on the crate. Whoever Corvin Ashe is, the lens was bought for her. Chapter 5 will find where she keeps it.',
    },
  ],
};
