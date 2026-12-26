import {
  Cardinality,
  ColumnType,
  DeleteRule,
  SchemaModel,
  TableDef,
  column,
  findTable,
  newId,
  primaryKey,
  toIdentifier,
} from './schema-model';

export type RelationResult = { ok: true; model: SchemaModel } | { ok: false; message: string };

/** The type a foreign key column needs to reference a key of this type. */
function referencingType(type: ColumnType): ColumnType {
  if (type === 'serial') return 'integer';
  return type;
}

function singular(name: string): string {
  if (name.endsWith('ies')) return name.slice(0, -3) + 'y';
  if (name.endsWith('ses') || name.endsWith('xes')) return name.slice(0, -2);
  if (name.endsWith('s') && !name.endsWith('ss')) return name.slice(0, -1);
  return name;
}

function uniqueColumnName(table: TableDef, wanted: string): string {
  let name = wanted;
  let n = 2;
  while (table.columns.some((c) => c.name === name)) name = `${wanted}_${n++}`;
  return name;
}

/**
 * Connects two tables the way a designer would on a whiteboard:
 * - one-to-many: each `many` row points to one `one` row. Adds `<one>_id` to the many table.
 * - one-to-one: same, with the new column UNIQUE.
 * - many-to-many: adds a junction table with a key to each side.
 */
export function addRelationship(
  model: SchemaModel,
  oneTableId: string,
  otherTableId: string,
  cardinality: Cardinality,
  onDelete: DeleteRule = 'NO ACTION',
): RelationResult {
  const one = findTable(model, oneTableId);
  const other = findTable(model, otherTableId);
  if (!one || !other) return { ok: false, message: 'Pick two tables first.' };
  const onePk = primaryKey(one);
  if (!onePk) {
    return {
      ok: false,
      message: `"${one.name}" needs a single primary key column before it can be referenced.`,
    };
  }

  if (cardinality !== 'many-to-many') {
    if (one.id === other.id && cardinality === 'one-to-one') {
      return { ok: false, message: 'A table cannot have a one-to-one link to itself.' };
    }
    const fk = column(
      uniqueColumnName(other, `${singular(one.name)}_id`),
      referencingType(onePk.type),
      {
        unique: cardinality === 'one-to-one',
        notNull: onDelete !== 'SET NULL',
      },
    );
    const tables = model.tables.map((t) =>
      t.id === other.id ? { ...t, columns: [...t.columns, fk] } : t,
    );
    const relation = {
      id: newId('r'),
      fromTableId: other.id,
      fromColumnId: fk.id,
      toTableId: one.id,
      toColumnId: onePk.id,
      onDelete,
    };
    return { ok: true, model: { tables, relations: [...model.relations, relation] } };
  }

  const otherPk = primaryKey(other);
  if (!otherPk) {
    return {
      ok: false,
      message: `"${other.name}" needs a single primary key column before it can be referenced.`,
    };
  }
  if (one.id === other.id)
    return { ok: false, message: 'Pick two different tables for many-to-many.' };

  let name = toIdentifier(`${one.name}_${other.name}`);
  let n = 2;
  while (model.tables.some((t) => t.name === name))
    name = `${toIdentifier(`${one.name}_${other.name}`)}_${n++}`;
  const a = column(`${singular(one.name)}_id`, referencingType(onePk.type), {
    primaryKey: true,
    notNull: true,
  });
  const b = column(
    singular(other.name) === singular(one.name)
      ? `${singular(other.name)}_id_2`
      : `${singular(other.name)}_id`,
    referencingType(otherPk.type),
    { primaryKey: true, notNull: true },
  );
  const junction: TableDef = {
    id: newId('t'),
    name,
    x: Math.round((one.x + other.x) / 2),
    y: Math.round(Math.max(one.y, other.y) + 220),
    columns: [a, b],
  };
  const rule: DeleteRule = onDelete === 'SET NULL' ? 'CASCADE' : onDelete;
  return {
    ok: true,
    model: {
      tables: [...model.tables, junction],
      relations: [
        ...model.relations,
        {
          id: newId('r'),
          fromTableId: junction.id,
          fromColumnId: a.id,
          toTableId: one.id,
          toColumnId: onePk.id,
          onDelete: rule,
        },
        {
          id: newId('r'),
          fromTableId: junction.id,
          fromColumnId: b.id,
          toTableId: other.id,
          toColumnId: otherPk.id,
          onDelete: rule,
        },
      ],
    },
  };
}

export function removeTable(model: SchemaModel, tableId: string): SchemaModel {
  return {
    tables: model.tables.filter((t) => t.id !== tableId),
    relations: model.relations.filter((r) => r.fromTableId !== tableId && r.toTableId !== tableId),
  };
}

export function removeColumn(model: SchemaModel, tableId: string, columnId: string): SchemaModel {
  return {
    tables: model.tables.map((t) =>
      t.id === tableId ? { ...t, columns: t.columns.filter((c) => c.id !== columnId) } : t,
    ),
    relations: model.relations.filter(
      (r) => r.fromColumnId !== columnId && r.toColumnId !== columnId,
    ),
  };
}

export function removeRelation(model: SchemaModel, relationId: string): SchemaModel {
  return { ...model, relations: model.relations.filter((r) => r.id !== relationId) };
}
