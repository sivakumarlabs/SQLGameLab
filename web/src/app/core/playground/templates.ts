import { addRelationship } from './relationships';
import { SchemaModel, TableDef, column, emptyModel, newId } from './schema-model';

export interface SchemaTemplate {
  id: string;
  name: string;
  description: string;
  build: () => SchemaModel;
}

function table(name: string, x: number, y: number, columns: TableDef['columns']): TableDef {
  return { id: newId('t'), name, x, y, columns };
}

function link(
  model: SchemaModel,
  one: TableDef,
  other: TableDef,
  kind: Parameters<typeof addRelationship>[3],
) {
  const r = addRelationship(
    model,
    one.id,
    other.id,
    kind,
    kind === 'many-to-many' ? 'CASCADE' : 'NO ACTION',
  );
  if (!r.ok) throw new Error(r.message);
  return r.model;
}

export const TEMPLATES: SchemaTemplate[] = [
  {
    id: 'blank',
    name: 'Blank',
    description: 'Start from an empty canvas.',
    build: emptyModel,
  },
  {
    id: 'shop',
    name: 'Online shop',
    description: 'Customers place orders; each order has many products.',
    build: () => {
      const customers = table('customers', 40, 40, [
        column('id', 'serial', { primaryKey: true }),
        column('name', 'text', { notNull: true }),
        column('email', 'text', { notNull: true, unique: true }),
        column('city', 'text'),
      ]);
      const orders = table('orders', 360, 40, [
        column('id', 'serial', { primaryKey: true }),
        column('ordered_on', 'date', { notNull: true }),
        column('status', 'text', { notNull: true, defaultSql: "'new'" }),
      ]);
      const products = table('products', 680, 40, [
        column('id', 'serial', { primaryKey: true }),
        column('title', 'text', { notNull: true }),
        column('price', 'numeric(10,2)', { notNull: true }),
        column('in_stock', 'boolean', { defaultSql: 'true' }),
      ]);
      let m: SchemaModel = { tables: [customers, orders, products], relations: [] };
      m = link(m, customers, orders, 'one-to-many');
      m = link(m, orders, products, 'many-to-many');
      const junction = m.tables.at(-1)!;
      junction.columns.push(column('quantity', 'integer', { notNull: true, defaultSql: '1' }));
      junction.x = 520;
      junction.y = 300;
      return m;
    },
  },
  {
    id: 'school',
    name: 'School',
    description: 'Students enrol in many courses; each course has one teacher.',
    build: () => {
      const teachers = table('teachers', 40, 40, [
        column('id', 'serial', { primaryKey: true }),
        column('name', 'text', { notNull: true }),
        column('email', 'text', { unique: true }),
      ]);
      const courses = table('courses', 360, 40, [
        column('id', 'serial', { primaryKey: true }),
        column('title', 'text', { notNull: true }),
        column('credits', 'integer', { notNull: true, defaultSql: '3' }),
      ]);
      const students = table('students', 680, 40, [
        column('id', 'serial', { primaryKey: true }),
        column('first_name', 'text', { notNull: true }),
        column('last_name', 'text', { notNull: true }),
        column('enrolled_on', 'date'),
      ]);
      let m: SchemaModel = { tables: [teachers, courses, students], relations: [] };
      m = link(m, teachers, courses, 'one-to-many');
      m = link(m, courses, students, 'many-to-many');
      const junction = m.tables.at(-1)!;
      junction.x = 520;
      junction.y = 300;
      return m;
    },
  },
  {
    id: 'library',
    name: 'Library',
    description: 'Authors write books; members borrow them.',
    build: () => {
      const authors = table('authors', 40, 40, [
        column('id', 'serial', { primaryKey: true }),
        column('name', 'text', { notNull: true }),
      ]);
      const books = table('books', 360, 40, [
        column('id', 'serial', { primaryKey: true }),
        column('title', 'text', { notNull: true }),
        column('published_year', 'integer'),
      ]);
      const members = table('members', 680, 40, [
        column('id', 'serial', { primaryKey: true }),
        column('name', 'text', { notNull: true }),
        column('email', 'text', { unique: true }),
      ]);
      const loans = table('loans', 520, 300, [
        column('id', 'serial', { primaryKey: true }),
        column('borrowed_on', 'date', { notNull: true }),
        column('returned_on', 'date'),
      ]);
      let m: SchemaModel = { tables: [authors, books, members, loans], relations: [] };
      m = link(m, authors, books, 'one-to-many');
      m = link(m, books, loans, 'one-to-many');
      m = link(m, members, loans, 'one-to-many');
      return m;
    },
  },
];
