/** Sample databases shared by the drills and daily puzzles. All data is made up for SQLGameLab. */
export type DatasetId = 'market' | 'railway';

export interface Dataset {
  title: string;
  /** One line that tells the learner what the tables hold. */
  about: string;
  seedSql: string;
}

const MARKET_SQL = `
CREATE TABLE customers (
  id         integer PRIMARY KEY,
  name       text NOT NULL,
  city       text NOT NULL,
  joined_on  date NOT NULL,
  email      text
);

CREATE TABLE products (
  id        integer PRIMARY KEY,
  name      text NOT NULL,
  category  text NOT NULL,
  price     numeric(8,2) NOT NULL,
  stock     integer NOT NULL
);

CREATE TABLE orders (
  id           integer PRIMARY KEY,
  customer_id  integer NOT NULL REFERENCES customers(id),
  ordered_on   date NOT NULL,
  status       text NOT NULL
);

CREATE TABLE order_items (
  order_id    integer NOT NULL REFERENCES orders(id),
  product_id  integer NOT NULL REFERENCES products(id),
  quantity    integer NOT NULL,
  unit_price  numeric(8,2) NOT NULL,
  PRIMARY KEY (order_id, product_id)
);

CREATE TABLE staff (
  id          integer PRIMARY KEY,
  name        text NOT NULL,
  role        text NOT NULL,
  manager_id  integer REFERENCES staff(id),
  salary      integer NOT NULL,
  hired_on    date NOT NULL
);

INSERT INTO customers VALUES
  (1, 'Ines Calloway', 'Port Lumen', '2025-01-14', 'ines@market.example'),
  (2, 'Dov Harrick',   'Calderra',   '2025-02-03', NULL),
  (3, 'Maren Oake',    'Port Lumen', '2025-02-20', 'maren@market.example'),
  (4, 'Teo Linden',    'Esterhal',   '2025-04-11', 'teo@market.example'),
  (5, 'Suri Vane',     'Norvane',    '2025-05-30', NULL),
  (6, 'Colm Ashby',    'Calderra',   '2025-07-08', 'colm@market.example'),
  (7, 'Juno Pell',     'Port Lumen', '2025-09-17', 'juno@market.example'),
  (8, 'Rafe Tolliver', 'Esterhal',   '2025-11-02', NULL);

INSERT INTO products VALUES
  (1,  'Brass Lantern',  'lighting', 42.00, 12),
  (2,  'Beeswax Candle', 'lighting',  6.50, 140),
  (3,  'Storm Lamp',     'lighting', 58.00, 0),
  (4,  'Sea Chart',      'paper',    18.00, 35),
  (5,  'Tide Almanac',   'paper',    12.50, 60),
  (6,  'Blank Logbook',  'paper',     9.00, 75),
  (7,  'Rope Coil',      'gear',     24.00, 20),
  (8,  'Brass Compass',  'gear',     75.00, 8),
  (9,  'Canvas Bag',     'gear',     31.00, 0),
  (10, 'Smoked Tea',     'pantry',   11.00, 90),
  (11, 'Ship Biscuit',   'pantry',    4.25, 200),
  (12, 'Fig Preserve',   'pantry',    8.75, 48);

INSERT INTO orders VALUES
  (1,  1, '2026-01-05', 'delivered'),
  (2,  3, '2026-01-09', 'delivered'),
  (3,  1, '2026-01-22', 'delivered'),
  (4,  4, '2026-02-02', 'delivered'),
  (5,  2, '2026-02-14', 'cancelled'),
  (6,  6, '2026-02-19', 'delivered'),
  (7,  3, '2026-03-01', 'delivered'),
  (8,  1, '2026-03-08', 'shipped'),
  (9,  7, '2026-03-11', 'shipped'),
  (10, 4, '2026-03-15', 'delivered'),
  (11, 6, '2026-03-20', 'cancelled'),
  (12, 7, '2026-03-28', 'pending');

INSERT INTO order_items VALUES
  (1, 1, 1, 42.00), (1, 2, 6, 6.50),
  (2, 5, 1, 12.50), (2, 10, 2, 11.00),
  (3, 8, 1, 75.00),
  (4, 4, 2, 18.00), (4, 6, 3, 9.00),
  (5, 3, 1, 58.00),
  (6, 7, 2, 24.00), (6, 11, 10, 4.25),
  (7, 2, 12, 6.00), (7, 1, 1, 40.00),
  (8, 5, 1, 12.50), (8, 10, 1, 11.00), (8, 12, 2, 8.75),
  (9, 4, 1, 18.00), (9, 8, 1, 75.00),
  (10, 6, 1, 9.00), (10, 2, 4, 6.50),
  (11, 1, 2, 42.00),
  (12, 11, 4, 4.25), (12, 10, 3, 11.00);

INSERT INTO staff VALUES
  (1, 'Odile March',   'owner',         NULL, 5200, '2019-03-01'),
  (2, 'Bastian Crewe', 'floor manager', 1,    3900, '2020-06-15'),
  (3, 'Hollis Grey',   'stock manager', 1,    3800, '2021-01-10'),
  (4, 'Wren Abbott',   'clerk',         2,    2600, '2022-09-05'),
  (5, 'Tamsin Roe',    'clerk',         2,    2750, '2021-11-22'),
  (6, 'Ezra Flint',    'packer',        3,    2400, '2023-04-03'),
  (7, 'Lena Strand',   'packer',        3,    2400, '2024-02-19'),
  (8, 'Milo Dray',     'clerk',         2,    2600, '2024-08-12');
`;

const RAILWAY_SQL = `
CREATE TABLE stations (
  id         integer PRIMARY KEY,
  name       text NOT NULL,
  region     text NOT NULL,
  platforms  integer NOT NULL,
  opened_on  date NOT NULL
);

CREATE TABLE trains (
  id     integer PRIMARY KEY,
  name   text NOT NULL,
  kind   text NOT NULL,
  seats  integer NOT NULL
);

CREATE TABLE drivers (
  id           integer PRIMARY KEY,
  name         text NOT NULL,
  licensed_on  date NOT NULL
);

CREATE TABLE trips (
  id               integer PRIMARY KEY,
  train_id         integer NOT NULL REFERENCES trains(id),
  driver_id        integer REFERENCES drivers(id),
  from_station_id  integer NOT NULL REFERENCES stations(id),
  to_station_id    integer NOT NULL REFERENCES stations(id),
  departs_at       timestamp NOT NULL,
  delay_minutes    integer,
  passengers       integer NOT NULL
);

COMMENT ON COLUMN trips.delay_minutes IS 'NULL when the trip was cancelled';

INSERT INTO stations VALUES
  (1, 'Fogbridge',      'North',   6, '1881-05-01'),
  (2, 'Cinder Hill',    'North',   2, '1894-09-12'),
  (3, 'Marlow Quay',    'Coast',   4, '1902-06-20'),
  (4, 'Saltmere',       'Coast',   3, '1911-04-03'),
  (5, 'Elder Junction', 'Central', 8, '1879-10-15'),
  (6, 'Thistle Halt',   'Central', 1, '1926-07-08'),
  (7, 'Winterfold',     'North',   1, '1933-12-01');

INSERT INTO trains VALUES
  (1, 'Copper Arrow', 'express', 320),
  (2, 'Night Heron',  'sleeper', 180),
  (3, 'Slow Magpie',  'local',   140),
  (4, 'Tin Whistle',  'local',   120),
  (5, 'Silver Otter', 'express', 300),
  (6, 'Old Juniper',  'heritage', 60);

INSERT INTO drivers VALUES
  (1, 'Agnes Thorne', '2010-03-14'),
  (2, 'Bruno Keel',   '2015-08-02'),
  (3, 'Cass Nightley', '2018-11-27'),
  (4, 'Dara Finch',   '2021-05-19'),
  (5, 'Emil Sorrel',  '2025-10-06');

INSERT INTO trips VALUES
  (1,  1, 1,    5, 1, '2026-04-01 07:30', 0,    288),
  (2,  3, 2,    5, 6, '2026-04-01 08:10', 4,    61),
  (3,  5, 3,    1, 3, '2026-04-01 09:00', 12,   240),
  (4,  2, 4,    1, 4, '2026-04-01 22:45', 25,   153),
  (5,  1, 1,    1, 5, '2026-04-02 07:30', 3,    304),
  (6,  4, 2,    3, 4, '2026-04-02 10:20', 0,    84),
  (7,  5, NULL, 3, 1, '2026-04-02 12:00', NULL, 0),
  (8,  3, 3,    6, 5, '2026-04-02 17:40', 9,    97),
  (9,  1, 2,    5, 3, '2026-04-03 07:30', 18,   320),
  (10, 4, 4,    4, 3, '2026-04-03 11:15', 0,    52),
  (11, 2, 1,    4, 1, '2026-04-03 22:45', 7,    171),
  (12, 5, 3,    1, 5, '2026-04-04 09:00', 0,    195),
  (13, 3, NULL, 5, 2, '2026-04-04 13:05', NULL, 0),
  (14, 4, 2,    3, 5, '2026-04-04 16:30', 31,   110),
  (15, 1, 1,    3, 5, '2026-04-05 07:30', 2,    276),
  (16, 5, 4,    5, 1, '2026-04-05 09:00', 6,    258);
`;

export const DATASETS: Record<DatasetId, Dataset> = {
  market: {
    title: 'Lantern Street Market',
    about: 'A small shop: its customers, products, orders and staff.',
    seedSql: MARKET_SQL,
  },
  railway: {
    title: 'Fogbridge Railway',
    about: 'A regional railway: its stations, trains, drivers and one week of trips.',
    seedSql: RAILWAY_SQL,
  },
};
