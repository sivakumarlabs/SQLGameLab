import { DATASETS } from './datasets';

export type DatabaseId = 'market' | 'railway' | 'empty';

/** Databases a visitor can start from in the online editor. Ids are used in share links. */
export interface EditorDatabase {
  id: DatabaseId;
  label: string;
  about: string;
  seedSql: string;
  /** Shown first, so there is something to run. */
  exampleSql: string;
}

export const EDITOR_DATABASES: readonly EditorDatabase[] = [
  {
    id: 'market',
    label: 'Sample shop',
    about: DATASETS.market.about,
    seedSql: DATASETS.market.seedSql,
    exampleSql: `SELECT c.name, sum(i.quantity * i.unit_price) AS spent
FROM customers c
JOIN orders o ON o.customer_id = c.id
JOIN order_items i ON i.order_id = o.id
GROUP BY c.name
ORDER BY spent DESC;`,
  },
  {
    id: 'railway',
    label: 'Sample railway',
    about: DATASETS.railway.about,
    seedSql: DATASETS.railway.seedSql,
    exampleSql: `SELECT t.name AS train, count(*) AS trips, round(avg(r.delay_minutes), 1) AS avg_delay
FROM trips r
JOIN trains t ON t.id = r.train_id
GROUP BY t.name
ORDER BY avg_delay DESC NULLS LAST;`,
  },
  {
    id: 'empty',
    label: 'Empty database',
    about: 'Nothing in it yet. Create your own tables.',
    seedSql: '',
    exampleSql: `CREATE TABLE books (
  id     integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title  text NOT NULL,
  pages  integer
);

INSERT INTO books (title, pages) VALUES
  ('A Field Guide to Lighthouses', 212),
  ('Tides for Beginners', 148);

SELECT * FROM books;`,
  },
];
