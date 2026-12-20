import { PGlite } from '@electric-sql/pglite';
import { pgliteParsers, resetDatabase, runQuery } from '../sql/run-sql';
import { generateDdl } from './generate-ddl';
import { addRelationship, removeColumn, removeTable } from './relationships';
import { generateSampleInserts } from './sample-data';
import {
  SchemaModel,
  column,
  isValidIdentifier,
  newId,
  toIdentifier,
  validate,
} from './schema-model';
import { TEMPLATES } from './templates';

describe('schema playground', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite({ parsers: pgliteParsers });
    await db.waitReady;
  }, 60_000);

  afterAll(() => db.close());

  for (const template of TEMPLATES.filter((t) => t.id !== 'blank')) {
    it(`${template.id}: DDL and sample data load into PostgreSQL`, async () => {
      const model = template.build();
      expect(validate(model)).toEqual([]);
      await resetDatabase(db, generateDdl(model) + generateSampleInserts(model));
      for (const t of model.tables) {
        const r = await runQuery(db, `SELECT count(*) FROM ${t.name}`);
        expect(r.ok && Number(r.result.rows[0]![0])).toBeGreaterThanOrEqual(5);
      }
      const fks = await runQuery(
        db,
        "SELECT count(*) FROM information_schema.table_constraints WHERE constraint_type = 'FOREIGN KEY'",
      );
      expect(fks.ok && Number(fks.result.rows[0]![0])).toBe(model.relations.length);
    });
  }

  function twoTables(): SchemaModel {
    return {
      tables: [
        {
          id: 'a',
          name: 'teams',
          x: 0,
          y: 0,
          columns: [column('id', 'serial', { primaryKey: true })],
        },
        {
          id: 'b',
          name: 'players',
          x: 300,
          y: 0,
          columns: [column('id', 'serial', { primaryKey: true })],
        },
      ],
      relations: [],
    };
  }

  it('one-to-many adds a foreign key column to the many side', () => {
    const r = addRelationship(twoTables(), 'a', 'b', 'one-to-many');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const players = r.model.tables.find((t) => t.id === 'b')!;
    expect(players.columns.map((c) => c.name)).toEqual(['id', 'team_id']);
    expect(players.columns[1]!.type).toBe('integer');
    expect(generateDdl(r.model)).toContain('ADD FOREIGN KEY (team_id) REFERENCES teams (id)');
  });

  it('one-to-one makes the foreign key unique', () => {
    const r = addRelationship(twoTables(), 'a', 'b', 'one-to-one');
    expect(r.ok && r.model.tables[1]!.columns[1]!.unique).toBe(true);
  });

  it('many-to-many creates a junction table with a composite key', () => {
    const r = addRelationship(twoTables(), 'a', 'b', 'many-to-many');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const junction = r.model.tables[2]!;
    expect(junction.name).toBe('teams_players');
    expect(generateDdl(r.model)).toContain('PRIMARY KEY (team_id, player_id)');
    expect(r.model.relations).toHaveLength(2);
  });

  it('refuses to reference a table without a primary key', () => {
    const m = twoTables();
    m.tables[0]!.columns[0]!.primaryKey = false;
    const r = addRelationship(m, 'a', 'b', 'one-to-many');
    expect(r.ok).toBe(false);
  });

  it('removing a table or column also removes its relationships', () => {
    const r = addRelationship(twoTables(), 'a', 'b', 'one-to-many');
    if (!r.ok) throw new Error();
    expect(removeTable(r.model, 'a').relations).toHaveLength(0);
    const fkCol = r.model.tables[1]!.columns[1]!;
    expect(removeColumn(r.model, 'b', fkCol.id).relations).toHaveLength(0);
  });

  it('validates names in plain language', () => {
    const m: SchemaModel = {
      tables: [{ id: newId('t'), name: 'Order', x: 0, y: 0, columns: [] }],
      relations: [],
    };
    const problems = validate(m);
    expect(problems[0]).toContain('not a valid table name');
    expect(problems[1]).toContain('needs at least one column');
    expect(isValidIdentifier('order')).toBe(false);
    expect(toIdentifier('Order Items')).toBe('order_items');
  });
});
