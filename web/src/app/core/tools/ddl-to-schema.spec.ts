import * as parser from 'libpg-query';
import { generateDdl } from '../playground/generate-ddl';
import { TEMPLATES } from '../playground/templates';
import { SchemaModel } from '../playground/schema-model';
import { parseSchema } from './ddl-to-schema';

/** "orders.customer_id -> customers.id" for each foreign key, to compare schemas by name. */
function links(model: SchemaModel): string[] {
  const name = (tableId: string, columnId: string) => {
    const t = model.tables.find((x) => x.id === tableId)!;
    return `${t.name}.${t.columns.find((c) => c.id === columnId)!.name}`;
  };
  return model.relations
    .map((r) => `${name(r.fromTableId, r.fromColumnId)} -> ${name(r.toTableId, r.toColumnId)}`)
    .sort();
}

describe('SQL to ER diagram', () => {
  beforeAll(() => parser.loadModule());

  const SQL = `
    CREATE TABLE public.customers (
      id serial PRIMARY KEY,
      email varchar(200) NOT NULL UNIQUE,
      created timestamptz DEFAULT now()
    );
    CREATE TABLE "Orders" (
      id bigint GENERATED ALWAYS AS IDENTITY,
      customer_id int REFERENCES customers ON DELETE CASCADE,
      total numeric(10,2),
      tags text[],
      PRIMARY KEY (id)
    );
    CREATE TABLE order_items (
      order_id bigint,
      sku text,
      qty int NOT NULL DEFAULT 1,
      PRIMARY KEY (order_id, sku),
      CONSTRAINT fk FOREIGN KEY (order_id) REFERENCES "Orders" (id)
    );
    CREATE TABLE products (sku text, name text, UNIQUE (sku));
    ALTER TABLE ONLY order_items ADD CONSTRAINT x FOREIGN KEY (sku) REFERENCES products (sku);
    CREATE INDEX i ON order_items (sku);
  `;

  it('reads tables, keys and foreign keys written in every usual style', () => {
    const { model, skipped, notes } = parseSchema(parser, SQL);
    expect(model.tables.map((t) => t.name)).toEqual([
      'customers',
      'Orders',
      'order_items',
      'products',
    ]);
    expect(links(model)).toEqual([
      'Orders.customer_id -> customers.id',
      'order_items.order_id -> Orders.id',
      'order_items.sku -> products.sku',
    ]);
    const items = model.tables[2]!;
    expect(items.columns.filter((c) => c.primaryKey).map((c) => c.name)).toEqual([
      'order_id',
      'sku',
    ]);
    expect(model.tables[0]!.columns[1]).toMatchObject({ notNull: true, unique: true });
    expect(model.tables[3]!.columns[0]!.unique).toBe(true);
    const cascade = model.relations.find((r) => r.fromTableId === model.tables[1]!.id);
    expect(cascade?.onDelete).toBe('CASCADE');
    expect(skipped).toBe(1);
    expect(notes).toEqual([]);
  });

  it('keeps the types as written for the diagram', () => {
    const { model, typeLabels } = parseSchema(parser, SQL);
    const label = (table: number, column: number) =>
      typeLabels[model.tables[table]!.columns[column]!.id];
    expect(label(0, 1)).toBe('varchar(200)');
    expect(label(0, 2)).toBe('timestamptz');
    expect(label(1, 0)).toBe('bigint');
    expect(label(1, 1)).toBe('integer');
    expect(label(1, 2)).toBe('numeric(10,2)');
    expect(label(1, 3)).toBe('text[]');
    // Mapped to the playground's types for "Open in the playground".
    expect(model.tables[1]!.columns.map((c) => c.type)).toEqual([
      'serial',
      'integer',
      'numeric(10,2)',
      'jsonb',
    ]);
  });

  it('places referenced tables to the left of the tables that point to them', () => {
    const { model } = parseSchema(parser, SQL);
    const x = (name: string) => model.tables.find((t) => t.name === name)!.x;
    expect(x('customers')).toBeLessThan(x('Orders'));
    expect(x('Orders')).toBeLessThan(x('order_items'));
    expect(x('products')).toBeLessThan(x('order_items'));
  });

  it('explains what it cannot draw', () => {
    const { model, notes } = parseSchema(
      parser,
      `CREATE TABLE a (id int PRIMARY KEY, b_id int REFERENCES b (id));
       ALTER TABLE c ADD FOREIGN KEY (x) REFERENCES a (id);
       CREATE TABLE a (id int);`,
    );
    expect(model.tables).toHaveLength(1);
    expect(model.relations).toHaveLength(0);
    expect(notes).toEqual([
      'ALTER TABLE c changes a table that is not created in this SQL.',
      'Table a is created twice. The diagram shows the first one.',
      'a references b, which is not created in this SQL.',
    ]);
  });

  it('copes with self references and cycles', () => {
    const { model } = parseSchema(
      parser,
      `CREATE TABLE staff (id int PRIMARY KEY, manager_id int REFERENCES staff (id));
       CREATE TABLE x (id int PRIMARY KEY, y_id int);
       CREATE TABLE y (id int PRIMARY KEY, x_id int REFERENCES x (id));
       ALTER TABLE x ADD FOREIGN KEY (y_id) REFERENCES y (id);`,
    );
    expect(links(model)).toEqual([
      'staff.manager_id -> staff.id',
      'x.y_id -> y.id',
      'y.x_id -> x.id',
    ]);
    expect(model.tables.every((t) => Number.isFinite(t.x))).toBe(true);
  });

  it('reads pg_dump --schema-only output', () => {
    const dump = String.raw`--
-- PostgreSQL database dump
--
\restrict 6fQx2Hk
SET statement_timeout = 0;
SELECT pg_catalog.set_config('search_path', '', false);
CREATE TABLE public.authors (
    id integer NOT NULL,
    name text NOT NULL
);
ALTER TABLE public.authors OWNER TO app;
CREATE SEQUENCE public.authors_id_seq AS integer START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;
ALTER SEQUENCE public.authors_id_seq OWNED BY public.authors.id;
CREATE TABLE public.books (
    id integer NOT NULL,
    author_id integer,
    title character varying(200)
);
ALTER TABLE ONLY public.authors ALTER COLUMN id SET DEFAULT nextval('public.authors_id_seq'::regclass);
ALTER TABLE ONLY public.authors
    ADD CONSTRAINT authors_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.books
    ADD CONSTRAINT books_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.books
    ADD CONSTRAINT books_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.authors(id) ON DELETE SET NULL;
\unrestrict 6fQx2Hk
`;
    const { model, notes, typeLabels } = parseSchema(parser, dump);
    expect(notes).toEqual([]);
    expect(model.tables.map((t) => t.name)).toEqual(['authors', 'books']);
    expect(model.tables.map((t) => t.columns.find((c) => c.primaryKey)?.name)).toEqual([
      'id',
      'id',
    ]);
    expect(links(model)).toEqual(['books.author_id -> authors.id']);
    expect(model.relations[0]!.onDelete).toBe('SET NULL');
    expect(typeLabels[model.tables[1]!.columns[2]!.id]).toBe('varchar(200)');
  });

  it('throws on SQL that is not valid PostgreSQL', () => {
    expect(() => parseSchema(parser, 'CREATE TABLE (id int);')).toThrow();
  });

  it.each(TEMPLATES.map((t) => t.id))('reads back the %s playground template', (id) => {
    const original = TEMPLATES.find((t) => t.id === id)!.build();
    const { model, notes } = parseSchema(parser, generateDdl(original));
    expect(notes).toEqual([]);
    expect(model.tables.map((t) => t.name)).toEqual(original.tables.map((t) => t.name));
    expect(model.tables.map((t) => t.columns.map((c) => [c.name, c.type, c.primaryKey]))).toEqual(
      original.tables.map((t) => t.columns.map((c) => [c.name, c.type, c.primaryKey])),
    );
    expect(links(model)).toEqual(links(original));
  });
});
