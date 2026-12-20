import { SchemaModel, TableDef, findColumn, findTable } from './schema-model';

/**
 * Turns the visual model into PostgreSQL DDL. Tables come first, foreign keys after, so tables can
 * reference each other in any order.
 */
export function generateDdl(model: SchemaModel): string {
  if (model.tables.length === 0) return '-- Add a table to see its SQL here.\n';
  const parts = model.tables.map(createTable);
  const fks = model.relations
    .map((r) => {
      const from = findTable(model, r.fromTableId);
      const to = findTable(model, r.toTableId);
      const fromCol = findColumn(from, r.fromColumnId);
      const toCol = findColumn(to, r.toColumnId);
      if (!from || !to || !fromCol || !toCol) return null;
      const rule = r.onDelete === 'NO ACTION' ? '' : ` ON DELETE ${r.onDelete}`;
      return (
        `ALTER TABLE ${from.name}\n` +
        `  ADD FOREIGN KEY (${fromCol.name}) REFERENCES ${to.name} (${toCol.name})${rule};`
      );
    })
    .filter((s): s is string => s !== null);
  return [...parts, ...fks].join('\n\n') + '\n';
}

function createTable(table: TableDef): string {
  const pks = table.columns.filter((c) => c.primaryKey);
  const lines = table.columns.map((c) => {
    let line = `  ${c.name} ${c.type}`;
    if (c.primaryKey && pks.length === 1) line += ' PRIMARY KEY';
    if (c.notNull && !c.primaryKey) line += ' NOT NULL';
    if (c.unique && !c.primaryKey) line += ' UNIQUE';
    if (c.defaultSql.trim()) line += ` DEFAULT ${c.defaultSql.trim()}`;
    return line;
  });
  if (pks.length > 1) lines.push(`  PRIMARY KEY (${pks.map((c) => c.name).join(', ')})`);
  return `CREATE TABLE ${table.name} (\n${lines.join(',\n')}\n);`;
}
