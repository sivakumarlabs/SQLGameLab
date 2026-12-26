import type {
  ColumnDef,
  ColumnType,
  DeleteRule,
  RelationDef,
  SchemaModel,
  TableDef,
} from '../playground/schema-model';
import { newId } from '../playground/schema-model';
import type { PgParser } from './syntax-checker';

/** What the SQL to ER diagram tool read from a script. */
export interface ParsedSchema {
  /** Tables and foreign keys, with column types mapped to the nearest playground type. */
  model: SchemaModel;
  /** The type as written in the SQL (e.g. "varchar(200)", "text[]"), by column id. */
  typeLabels: Record<string, string>;
  /** Plain-language notes about things that could not be drawn. */
  notes: string[];
  /** Statements that are not about tables, such as CREATE INDEX, counted by kind. */
  skipped: number;
}

/* The parts of libpg-query's syntax tree this file reads. */
interface Name {
  String?: { sval: string };
}
interface RangeVar {
  schemaname?: string;
  relname: string;
}
interface PgConstraint {
  contype: string;
  keys?: Name[];
  fk_attrs?: Name[];
  pk_attrs?: Name[];
  pktable?: RangeVar;
  fk_del_action?: string;
}
interface PgColumn {
  colname: string;
  typeName?: {
    names: Name[];
    typmods?: { A_Const?: { ival?: { ival?: number } } }[];
    arrayBounds?: unknown[];
  };
  constraints?: { Constraint: PgConstraint }[];
}
interface PgStatement {
  CreateStmt?: {
    relation: RangeVar;
    tableElts?: ({ ColumnDef?: PgColumn } & { Constraint?: PgConstraint })[];
  };
  AlterTableStmt?: {
    relation: RangeVar;
    cmds?: { AlterTableCmd?: { subtype: string; def?: { Constraint?: PgConstraint } } }[];
  };
}

/** PostgreSQL's internal type names, as people write them. */
const TYPE_NAMES: Record<string, string> = {
  int2: 'smallint',
  int4: 'integer',
  int8: 'bigint',
  float4: 'real',
  float8: 'double precision',
  bool: 'boolean',
  bpchar: 'char',
  varchar: 'varchar',
  timestamptz: 'timestamptz',
  timetz: 'timetz',
};

const DELETE_RULES: Record<string, DeleteRule> = {
  a: 'NO ACTION',
  r: 'RESTRICT',
  c: 'CASCADE',
  n: 'SET NULL',
};

const CARD_W = 236;
const GAP_X = 100;
const GAP_Y = 48;

/**
 * Reads CREATE TABLE and ALTER TABLE ... FOREIGN KEY statements into a schema the ER diagram
 * can draw. Throws the parser's error when the SQL is not valid PostgreSQL.
 */
export function parseSchema(parser: PgParser, sql: string): ParsedSchema {
  const stmts = (parser.parseSync(withoutPsqlCommands(sql)).stmts ?? []).map(
    (s) => s.stmt as PgStatement,
  );
  const tables: TableDef[] = [];
  const typeLabels: Record<string, string> = {};
  const notes: string[] = [];
  const pending: { table: TableDef; c: PgConstraint; column?: string }[] = [];
  let skipped = 0;

  for (const stmt of stmts) {
    if (stmt.CreateStmt) {
      const name = tableName(stmt.CreateStmt.relation);
      if (tables.some((t) => t.name === name)) {
        notes.push(`Table ${name} is created twice. The diagram shows the first one.`);
        continue;
      }
      const table: TableDef = { id: newId('t'), name, x: 0, y: 0, columns: [] };
      for (const el of stmt.CreateStmt.tableElts ?? []) {
        if (el.ColumnDef) {
          const col = toColumn(el.ColumnDef);
          typeLabels[col.id] = typeLabel(el.ColumnDef);
          table.columns.push(col);
          for (const { Constraint: c } of el.ColumnDef.constraints ?? []) {
            if (c.contype === 'CONSTR_FOREIGN') pending.push({ table, c, column: col.name });
          }
        } else if (el.Constraint) {
          applyTableConstraint(table, el.Constraint, pending);
        }
      }
      tables.push(table);
    } else if (stmt.AlterTableStmt) {
      const name = tableName(stmt.AlterTableStmt.relation);
      const table = tables.find((t) => t.name === name);
      for (const cmd of stmt.AlterTableStmt.cmds ?? []) {
        const c = cmd.AlterTableCmd?.def?.Constraint;
        if (cmd.AlterTableCmd?.subtype !== 'AT_AddConstraint' || !c) continue;
        if (!table) {
          notes.push(`ALTER TABLE ${name} changes a table that is not created in this SQL.`);
          break;
        }
        applyTableConstraint(table, c, pending);
      }
    } else {
      skipped++;
    }
  }

  const relations: RelationDef[] = [];
  for (const { table, c, column } of pending) {
    const parent = findTableFor(tables, c.pktable);
    const parentName = c.pktable ? tableName(c.pktable) : '?';
    if (!parent) {
      notes.push(`${table.name} references ${parentName}, which is not created in this SQL.`);
      continue;
    }
    const fromNames = column ? [column] : names(c.fk_attrs);
    let toNames = names(c.pk_attrs);
    if (toNames.length === 0)
      toNames = parent.columns.filter((x) => x.primaryKey).map((x) => x.name);
    fromNames.forEach((from, i) => {
      const fromCol = table.columns.find((x) => x.name === from);
      const toCol = parent.columns.find((x) => x.name === toNames[i]);
      if (!fromCol || !toCol) {
        notes.push(`A foreign key on ${table.name}.${from} points to a column that is not there.`);
        return;
      }
      relations.push({
        id: newId('r'),
        fromTableId: table.id,
        fromColumnId: fromCol.id,
        toTableId: parent.id,
        toColumnId: toCol.id,
        onDelete: DELETE_RULES[c.fk_del_action ?? 'a'] ?? 'NO ACTION',
      });
    });
  }

  const model = layout({ tables, relations });
  return { model, typeLabels, notes, skipped };
}

/**
 * Blanks psql commands such as \restrict, which pg_dump writes but are not SQL. Lines stay
 * in place, so error positions still match what the visitor pasted.
 */
export function withoutPsqlCommands(sql: string): string {
  return sql.replace(/^[ \t]*\\.*$/gm, (line) => ' '.repeat(line.length));
}

function tableName(r: RangeVar): string {
  return r.schemaname && r.schemaname !== 'public' ? `${r.schemaname}.${r.relname}` : r.relname;
}

function findTableFor(tables: TableDef[], r: RangeVar | undefined): TableDef | undefined {
  if (!r) return undefined;
  const name = tableName(r);
  return tables.find((t) => t.name === name);
}

function names(list: Name[] | undefined): string[] {
  return (list ?? []).map((n) => n.String?.sval ?? '').filter(Boolean);
}

function applyTableConstraint(
  table: TableDef,
  c: PgConstraint,
  pending: { table: TableDef; c: PgConstraint }[],
): void {
  const keys = names(c.keys);
  if (c.contype === 'CONSTR_PRIMARY') {
    for (const col of table.columns) if (keys.includes(col.name)) col.primaryKey = true;
  } else if (c.contype === 'CONSTR_UNIQUE' && keys.length === 1) {
    const col = table.columns.find((x) => x.name === keys[0]);
    if (col) col.unique = true;
  } else if (c.contype === 'CONSTR_FOREIGN') {
    pending.push({ table, c });
  }
}

function toColumn(def: PgColumn): ColumnDef {
  const kinds = new Set((def.constraints ?? []).map((c) => c.Constraint.contype));
  return {
    id: newId('c'),
    name: def.colname,
    type: playgroundType(def),
    primaryKey: kinds.has('CONSTR_PRIMARY'),
    notNull: kinds.has('CONSTR_NOTNULL') || kinds.has('CONSTR_PRIMARY'),
    unique: kinds.has('CONSTR_UNIQUE'),
    defaultSql: '',
  };
}

function baseType(def: PgColumn): string {
  const parts = names(def.typeName?.names).filter((n) => n !== 'pg_catalog');
  const raw = parts.join('.');
  return TYPE_NAMES[raw] ?? raw;
}

/** The type as the author wrote it, e.g. "numeric(10,2)" or "text[]". */
function typeLabel(def: PgColumn): string {
  const mods = (def.typeName?.typmods ?? [])
    .map((m) => m.A_Const?.ival?.ival)
    .filter((n) => n !== undefined);
  const array = def.typeName?.arrayBounds?.length ? '[]' : '';
  return `${baseType(def)}${mods.length ? `(${mods.join(',')})` : ''}${array}` || 'unknown';
}

/** The closest of the playground's few types, used when the schema is opened there. */
function playgroundType(def: PgColumn): ColumnType {
  if (def.typeName?.arrayBounds?.length) return 'jsonb';
  const t = baseType(def);
  const identity = (def.constraints ?? []).some((c) => c.Constraint.contype === 'CONSTR_IDENTITY');
  if (identity || t === 'serial' || t === 'bigserial' || t === 'smallserial') return 'serial';
  if (t === 'smallint' || t === 'integer' || t === 'int') return 'integer';
  if (t === 'bigint') return 'bigint';
  if (t === 'varchar' || t === 'char') return 'varchar(100)';
  if (['numeric', 'decimal', 'real', 'double precision', 'money'].includes(t)) {
    return 'numeric(10,2)';
  }
  if (t === 'boolean') return 'boolean';
  if (t === 'date') return 'date';
  if (t.startsWith('timestamp')) return 'timestamp';
  if (t === 'json' || t === 'jsonb') return 'jsonb';
  return 'text';
}

/**
 * Places tables in columns by how far down the chain of foreign keys they are: tables that
 * others point to on the left, the tables that point to them to their right.
 */
export function layout(model: SchemaModel): SchemaModel {
  const depth = new Map(model.tables.map((t) => [t.id, 0]));
  // Longest path, capped by the number of tables so cycles end.
  const passes = model.tables.length;
  for (let pass = 0; pass < passes; pass++) {
    let changed = false;
    for (const r of model.relations) {
      if (r.fromTableId === r.toTableId) continue;
      const next = depth.get(r.toTableId)! + 1;
      if (next > depth.get(r.fromTableId)! && next < model.tables.length) {
        depth.set(r.fromTableId, next);
        changed = true;
      }
    }
    if (!changed) break;
  }
  const columnY = new Map<number, number>();
  const tables = model.tables.map((t) => {
    const d = depth.get(t.id)!;
    const y = columnY.get(d) ?? 40;
    columnY.set(d, y + 42 + t.columns.length * 26 + GAP_Y);
    return { ...t, x: 40 + d * (CARD_W + GAP_X), y };
  });
  return { ...model, tables };
}
