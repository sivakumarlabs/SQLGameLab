import { PGlite } from '@electric-sql/pglite';
import { PlanError, PlanNode, analyzePlan, parsePlan } from './explain-plan';

/** Real PostgreSQL 18 output, captured from PGlite. */
const NESTED_LOOP = `Nested Loop  (cost=944.33..187881.20 rows=199 width=26) (actual time=2.591..475.743 rows=199.00 loops=1)
  Buffers: shared hit=63485
  ->  Index Scan using customers_pkey on customers c  (cost=0.28..12.77 rows=199 width=10) (actual time=0.011..0.227 rows=199.00 loops=1)
        Index Cond: (id < 200)
        Index Searches: 1
        Buffers: shared hit=4
  ->  Limit  (cost=944.05..944.05 rows=1 width=16) (actual time=2.386..2.387 rows=1.00 loops=199)
        Buffers: shared hit=63481
        ->  Sort  (cost=944.05..944.07 rows=10 width=16) (actual time=2.385..2.385 rows=1.00 loops=199)
              Sort Key: o.placed DESC
              Sort Method: top-N heapsort  Memory: 25kB
              Buffers: shared hit=63481
              ->  Seq Scan on orders o  (cost=0.00..944.00 rows=10 width=16) (actual time=0.007..2.372 rows=10.00 loops=199)
                    Filter: (customer_id = c.id)
                    Rows Removed by Filter: 49990
                    Buffers: shared hit=63481
Planning:
  Buffers: shared hit=5
Planning Time: 0.284 ms
Execution Time: 475.930 ms`;

const SPILL = `Sort  (cost=6436.41..6561.41 rows=50000 width=16) (actual time=62.297..74.494 rows=50000.00 loops=1)
  Sort Key: total, placed
  Sort Method: external merge  Disk: 1536kB
  ->  Seq Scan on orders  (cost=0.00..819.00 rows=50000 width=16) (actual time=0.162..11.736 rows=50000.00 loops=1)
Planning Time: 0.353 ms
Execution Time: 83.211 ms`;

const INIT_AND_SUBPLAN = `Index Scan using customers_pkey on customers c  (cost=8.58..960.70 rows=1 width=36) (actual time=2.857..2.860 rows=1.00 loops=1)
  Index Cond: (id < 5)
  Filter: (city = (InitPlan expr_2).col1)
  Rows Removed by Filter: 3
  InitPlan expr_2
    ->  Index Scan using customers_pkey on customers  (cost=0.28..8.30 rows=1 width=6) (actual time=0.005..0.006 rows=1.00 loops=1)
          Index Cond: (id = 3)
  SubPlan expr_1
    ->  Aggregate  (cost=944.02..944.03 rows=1 width=32) (actual time=2.791..2.792 rows=1.00 loops=1)
          ->  Seq Scan on orders o  (cost=0.00..944.00 rows=10 width=4) (actual time=0.014..2.733 rows=10.00 loops=1)
                Filter: (customer_id = c.id)
                Rows Removed by Filter: 49990
Planning Time: 0.947 ms
Execution Time: 2.916 ms`;

/** The tree as "type rows" lines, to compare plans read from different formats. */
function shape(node: PlanNode, depth = 0): string[] {
  const line = `${'  '.repeat(depth)}${node.type}${node.role ? ` [${node.role}]` : ''} ${node.actual?.rows ?? '-'}/${node.planRows ?? '-'}`;
  return [line, ...node.children.flatMap((c) => shape(c, depth + 1))];
}

describe('EXPLAIN plan viewer', () => {
  it('reads a timed plan and finds where the time goes', () => {
    const plan = parsePlan(NESTED_LOOP);
    expect(shape(plan.root)).toEqual([
      'Nested Loop 199/199',
      '  Index Scan 199/199',
      '  Limit 1/1',
      '    Sort 1/10',
      '      Seq Scan 10/10',
    ]);
    expect(plan.planningMs).toBe(0.284);
    expect(plan.executionMs).toBe(475.93);
    const report = analyzePlan(plan);
    expect(report.timed).toBe(true);
    expect(report.slowest?.node.type).toBe('Seq Scan');
    expect(report.slowest!.selfMs).toBeCloseTo(2.372 * 199, 0);
    expect(report.slowest!.share).toBeGreaterThan(0.95);
    expect(report.slowest!.warnings.join(' ')).toContain('Read 9,950,000 rows to keep 1,990.');
    expect(report.slowest!.warnings.join(' ')).toContain('Scans the whole table 199 times');
    // Not flagged: the Limit and Hash rows are meant to differ from the input.
    expect(report.steps.find((s) => s.node.type === 'Limit')!.warnings).toEqual([]);
  });

  it('flags a sort that spilled to disk', () => {
    const report = analyzePlan(parsePlan(SPILL));
    expect(report.steps[0]!.warnings).toEqual([
      'The sort did not fit in memory and used 1,536 kB on disk. Raising work_mem, or sorting fewer rows, keeps it in memory.',
    ]);
  });

  it('keeps InitPlan and SubPlan steps under the step that uses them', () => {
    const plan = parsePlan(INIT_AND_SUBPLAN);
    expect(shape(plan.root)).toEqual([
      'Index Scan 1/1',
      '  Index Scan [InitPlan expr_2] 1/1',
      '  Aggregate [SubPlan expr_1] 1/1',
      '    Seq Scan 10/10',
    ]);
    expect(plan.root.details.map((d) => d.key)).toEqual([
      'Index Cond',
      'Filter',
      'Rows Removed by Filter',
    ]);
  });

  it('reads psql output with its header, row count and leading spaces', () => {
    const psql = ` QUERY PLAN\n${'-'.repeat(40)}\n${SPILL.split('\n')
      .map((l) => ' ' + l)
      .join('\n')}\n(6 rows)\n`;
    expect(shape(parsePlan(psql).root)).toEqual(shape(parsePlan(SPILL).root));
  });

  it('reads lines copied as quoted cells, as some GUI tools do', () => {
    const quoted = SPILL.split('\n')
      .map((l) => `"${l}"`)
      .join('\n');
    expect(shape(parsePlan(quoted).root)).toEqual(shape(parsePlan(SPILL).root));
  });

  it('reads plans without ANALYZE, with TIMING OFF, with COSTS OFF and from older versions', () => {
    const estimate = analyzePlan(
      parsePlan(`Limit  (cost=1381.23..1381.24 rows=5 width=46)
  ->  Sort  (cost=1381.23..1381.35 rows=50 width=46)
        Sort Key: (sum(o.total)) DESC
        ->  Seq Scan on orders o  (cost=0.00..944.00 rows=29156 width=8)`),
    );
    expect(estimate.timed).toBe(false);
    expect(estimate.analyzed).toBe(false);
    expect(estimate.slowest?.node.type).toBe('Seq Scan');

    const timingOff = analyzePlan(
      parsePlan(`Aggregate  (cost=1026.68..1026.69 rows=1 width=8) (actual rows=1.00 loops=1)
  ->  Seq Scan on orders  (cost=0.00..944.00 rows=33072 width=0) (actual rows=33134.00 loops=1)
        Filter: (total > '100'::numeric)
Execution Time: 6.734 ms`),
    );
    expect(timingOff.analyzed).toBe(true);
    expect(timingOff.timed).toBe(false);
    expect(timingOff.totalMs).toBe(6.734);

    const costsOff = parsePlan('Index Scan using orders_pkey on orders\n  Index Cond: (id = 1)');
    expect(costsOff.root.type).toBe('Index Scan');

    const old = parsePlan(
      'Seq Scan on t  (cost=0.00..35.50 rows=2550 width=4) (actual time=0.004..0.200 rows=2550 loops=1)\nTotal runtime: 0.300 ms',
    );
    expect(old.root.actual?.rows).toBe(2550);
    expect(old.executionMs).toBe(0.3);
  });

  it('marks steps that never ran', () => {
    const plan =
      parsePlan(`Nested Loop  (cost=0.28..952.40 rows=10 width=26) (actual time=0.006..0.007 rows=0.00 loops=1)
  ->  Index Scan using customers_pkey on customers c  (cost=0.28..8.30 rows=1 width=10) (actual time=0.005..0.005 rows=0.00 loops=1)
  ->  Seq Scan on orders o  (cost=0.00..944.00 rows=10 width=16) (never executed)
        Filter: (customer_id = '-1'::integer)`);
    expect(plan.root.children[1]!.neverExecuted).toBe(true);
    expect(plan.root.children[1]!.actual).toBeUndefined();
  });

  it('flags row estimates that are far off', () => {
    const report = analyzePlan(
      parsePlan(
        'Seq Scan on t  (cost=0.00..35.50 rows=10 width=4) (actual time=0.004..9.200 rows=25000.00 loops=1)',
      ),
    );
    expect(report.steps[0]!.warnings[0]).toContain('PostgreSQL expected 10 rows but got 25,000.');
  });

  it('flags a wrong estimate only at the step where it starts', () => {
    const report = analyzePlan(
      parsePlan(`HashAggregate  (cost=1.0..2.0 rows=200 width=64) (actual time=0.3..0.3 rows=6.00 loops=1)
  ->  Hash Join  (cost=1.0..2.0 rows=1510 width=64) (actual time=0.1..0.2 rows=22.00 loops=1)
        Hash Cond: (i.order_id = o.id)
        ->  Seq Scan on order_items i  (cost=0.0..1.0 rows=1510 width=8) (actual time=0.01..0.02 rows=22.00 loops=1)
        ->  Hash  (cost=1.0..1.0 rows=1130 width=8) (actual time=0.01..0.01 rows=12.00 loops=1)
              ->  Seq Scan on orders o  (cost=0.0..1.0 rows=1130 width=8) (actual time=0.01..0.01 rows=12.00 loops=1)`),
    );
    const flagged = report.steps.filter((s) => s.warnings.length).map((s) => s.node.label);
    expect(flagged).toEqual(['Seq Scan on order_items i', 'Seq Scan on orders o']);
  });

  it('explains what is wrong with text that is not a plan', () => {
    expect(() => parsePlan('')).toThrow(PlanError);
    expect(() => parsePlan('SELECT * FROM orders WHERE id = 1')).toThrow(
      /does not look like EXPLAIN/,
    );
    expect(() => parsePlan('[{"Plan": ')).toThrow(/cannot be read/);
    expect(() => parsePlan('{"rows": []}')).toThrow(/no "Plan"/);
  });

  describe('on real PostgreSQL', () => {
    let db: PGlite;
    const plain = async (sql: string) =>
      (await db.query<Record<string, unknown>>(sql)).rows
        .map((r) => Object.values(r)[0])
        .map((v) => (typeof v === 'string' ? v : JSON.stringify(v, null, 2)))
        .join('\n');

    beforeAll(async () => {
      db = new PGlite();
      await db.exec(`
        CREATE TABLE customers (id int PRIMARY KEY, city text);
        CREATE TABLE orders (id int PRIMARY KEY, customer_id int REFERENCES customers, total numeric, placed date);
        INSERT INTO customers SELECT g, 'city' || (g % 50) FROM generate_series(1, 2000) g;
        INSERT INTO orders SELECT g, 1 + g % 2000, g % 300, date '2026-01-01' + g % 365
          FROM generate_series(1, 20000) g;
        ANALYZE;`);
    }, 60_000);

    afterAll(() => db.close());

    it.each([
      `SELECT c.city, count(*), sum(o.total) FROM orders o JOIN customers c ON c.id = o.customer_id
       WHERE o.placed > date '2026-06-01' GROUP BY c.city ORDER BY 3 DESC LIMIT 5`,
      `SELECT * FROM customers c WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.total > 298)`,
      `WITH big AS MATERIALIZED (SELECT customer_id, sum(total) s FROM orders GROUP BY customer_id)
       SELECT * FROM big WHERE s > 3000`,
      `SELECT id, (SELECT max(total) FROM orders o WHERE o.customer_id = c.id) FROM customers c WHERE id < 5`,
    ])('reads the text and JSON formats of the same plan alike: %s', async (sql) => {
      const text = parsePlan(await plain(`EXPLAIN (ANALYZE, BUFFERS) ${sql}`));
      const json = parsePlan(await plain(`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${sql}`));
      const types = (p: typeof text) => shape(p.root).map((l) => l.replace(/ \S+$/, ''));
      expect(types(json)).toEqual(types(text));
      expect(json.executionMs).toBeGreaterThan(0);
      expect(analyzePlan(json).steps.length).toBe(analyzePlan(text).steps.length);
    });

    it('reads JSON as psql prints it, with + at the end of each line', async () => {
      const json = await plain(`EXPLAIN (FORMAT JSON) SELECT * FROM orders WHERE id = 1`);
      const psql = ` QUERY PLAN\n${'-'.repeat(20)}\n${json
        .split('\n')
        .map((l) => ` ${l} +`)
        .join('\n')}\n(1 row)`;
      expect(parsePlan(psql).root.label).toBe('Index Scan using orders_pkey on orders');
    });
  });
});
