/** Column types offered in the playground. Kept small so beginners are not overwhelmed. */
export const COLUMN_TYPES = [
  'integer',
  'bigint',
  'serial',
  'text',
  'varchar(100)',
  'numeric(10,2)',
  'boolean',
  'date',
  'timestamp',
  'jsonb',
] as const;
export type ColumnType = (typeof COLUMN_TYPES)[number];

export interface ColumnDef {
  id: string;
  name: string;
  type: ColumnType;
  primaryKey: boolean;
  notNull: boolean;
  unique: boolean;
  /** Raw SQL default, e.g. now() or 0. Empty for none. */
  defaultSql: string;
}

export interface TableDef {
  id: string;
  name: string;
  /** Canvas position of the table card, in canvas units. */
  x: number;
  y: number;
  columns: ColumnDef[];
}

export type DeleteRule = 'NO ACTION' | 'CASCADE' | 'SET NULL' | 'RESTRICT';
export const DELETE_RULES: readonly DeleteRule[] = ['NO ACTION', 'CASCADE', 'SET NULL', 'RESTRICT'];

/** A foreign key: fromTable.fromColumn references toTable.toColumn. */
export interface RelationDef {
  id: string;
  fromTableId: string;
  fromColumnId: string;
  toTableId: string;
  toColumnId: string;
  onDelete: DeleteRule;
}

export interface SchemaModel {
  tables: TableDef[];
  relations: RelationDef[];
}

export type Cardinality = 'one-to-many' | 'one-to-one' | 'many-to-many';

let counter = 0;
/** Short unique ids for tables, columns and relations. */
export function newId(prefix: string): string {
  counter += 1;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}`;
}

export function column(name: string, type: ColumnType, opts: Partial<ColumnDef> = {}): ColumnDef {
  return {
    id: newId('c'),
    name,
    type,
    primaryKey: false,
    notNull: false,
    unique: false,
    defaultSql: '',
    ...opts,
  };
}

export function emptyModel(): SchemaModel {
  return { tables: [], relations: [] };
}

/** Valid unquoted Postgres identifier: starts with a letter or _, then letters, digits, _. */
export function isValidIdentifier(name: string): boolean {
  return /^[a-z_][a-z0-9_]{0,62}$/.test(name) && !RESERVED.has(name);
}

/** Turns "Order Items" into "order_items". */
export function toIdentifier(name: string): string {
  const id = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const safe = /^[a-z_]/.test(id) ? id : `t_${id}`;
  return RESERVED.has(safe) ? `${safe}_` : safe || 'untitled';
}

const RESERVED = new Set([
  'all',
  'and',
  'any',
  'as',
  'asc',
  'case',
  'check',
  'column',
  'constraint',
  'create',
  'default',
  'desc',
  'distinct',
  'do',
  'else',
  'end',
  'false',
  'for',
  'foreign',
  'from',
  'grant',
  'group',
  'having',
  'in',
  'into',
  'is',
  'join',
  'limit',
  'not',
  'null',
  'offset',
  'on',
  'or',
  'order',
  'primary',
  'references',
  'select',
  'table',
  'then',
  'to',
  'true',
  'union',
  'unique',
  'user',
  'using',
  'when',
  'where',
  'with',
]);

export function findTable(model: SchemaModel, id: string): TableDef | undefined {
  return model.tables.find((t) => t.id === id);
}

export function findColumn(table: TableDef | undefined, id: string): ColumnDef | undefined {
  return table?.columns.find((c) => c.id === id);
}

/** The single primary-key column of a table, if it has exactly one. */
export function primaryKey(table: TableDef): ColumnDef | undefined {
  const pks = table.columns.filter((c) => c.primaryKey);
  return pks.length === 1 ? pks[0] : undefined;
}

/** Plain-language problems that stop the schema from being created. */
export function validate(model: SchemaModel): string[] {
  const problems: string[] = [];
  const tableNames = new Set<string>();
  for (const t of model.tables) {
    if (!isValidIdentifier(t.name)) {
      problems.push(`"${t.name}" is not a valid table name. Use lowercase letters, digits and _.`);
    }
    if (tableNames.has(t.name)) problems.push(`Two tables are named "${t.name}".`);
    tableNames.add(t.name);
    if (t.columns.length === 0) problems.push(`Table "${t.name}" needs at least one column.`);
    const colNames = new Set<string>();
    for (const c of t.columns) {
      if (!isValidIdentifier(c.name)) {
        problems.push(`"${t.name}.${c.name}" is not a valid column name.`);
      }
      if (colNames.has(c.name))
        problems.push(`Table "${t.name}" has two columns named "${c.name}".`);
      colNames.add(c.name);
    }
  }
  for (const r of model.relations) {
    const to = findTable(model, r.toTableId);
    const toCol = findColumn(to, r.toColumnId);
    if (to && toCol && !toCol.primaryKey && !toCol.unique) {
      problems.push(
        `"${to.name}.${toCol.name}" must be a primary key or unique to be referenced by a foreign key.`,
      );
    }
  }
  return problems;
}
