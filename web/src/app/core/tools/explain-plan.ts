/**
 * Reads PostgreSQL EXPLAIN output (text or JSON, with or without ANALYZE, as psql or a GUI copies
 * it) into a tree, and finds the steps worth looking at. Pure functions, no Angular.
 */

export interface PlanNode {
  /** The kind of step, e.g. "Hash Join" or "Seq Scan". */
  type: string;
  /** The whole first line, e.g. "Seq Scan on orders o". */
  label: string;
  /** Set for a step under InitPlan, SubPlan or CTE, e.g. "CTE big". */
  role?: string;
  startupCost?: number;
  totalCost?: number;
  planRows?: number;
  /** Set by EXPLAIN ANALYZE. Times are averages per loop, as PostgreSQL reports them. */
  actual?: { startupMs?: number; totalMs?: number; rows: number; loops: number };
  /** True for a step EXPLAIN ANALYZE reports as "never executed". */
  neverExecuted?: boolean;
  /** Lines such as "Filter: ..." or "Sort Method: ...", in order. */
  details: { key: string; value: string }[];
  children: PlanNode[];
}

export interface Plan {
  root: PlanNode;
  planningMs?: number;
  executionMs?: number;
  format: 'text' | 'json';
}

export class PlanError extends Error {}

/* ------------------------------------------------------------------ reading */

/** Reads EXPLAIN output in text or JSON format. Throws PlanError with a plain explanation. */
export function parsePlan(input: string): Plan {
  const text = cleanPaste(input);
  if (!text.trim()) throw new PlanError('Paste the output of EXPLAIN or EXPLAIN ANALYZE.');
  return /^\s*[[{]/.test(text) ? parseJsonPlan(text) : parseTextPlan(text);
}

/** Removes what psql and GUI tools put around a plan: the header, row count, + and quotes. */
function cleanPaste(input: string): string {
  const lines = input.replace(/\r\n?/g, '\n').split('\n');
  const kept = lines
    .filter((l) => !/^\s*QUERY PLAN\s*$/.test(l))
    .filter((l) => !/^\s*-{3,}\s*$/.test(l))
    .filter((l) => !/^\s*\(\d+ rows?\)\s*$/.test(l))
    .map((l) => l.replace(/\s\+$/, ''));
  const text = kept.join('\n');
  const unquote = (s: string) => s.trim().slice(1, -1).replace(/""/g, '"');
  // JSON copied as one quoted cell: "[{""Plan"": ...}]".
  if (/^\s*"\s*[[{][\s\S]*"\s*$/.test(text)) return unquote(text);
  // JSON keeps its quotes; only a text plan can have each line copied as a quoted cell.
  if (/^\s*[[{]/.test(text)) return text;
  return kept.map((l) => (/^\s*".*"\s*$/.test(l) ? unquote(l) : l)).join('\n');
}

const NODE_LINE =
  /^(.*?)(?:\s+\(cost=([\d.]+)\.\.([\d.]+) rows=([\d.]+) width=\d+\))?(?:\s+\((?:actual (?:time=([\d.]+)\.\.([\d.]+) )?rows=([\d.]+) loops=(\d+)|(never executed))\))?\s*$/;

function parseTextPlan(text: string): Plan {
  const lines = text.split('\n').filter((l) => l.trim());
  const base = Math.min(...lines.map(indentOf));
  interface Open {
    node: PlanNode;
    arrow: number;
  }
  const stack: Open[] = [];
  let root: PlanNode | undefined;
  let role: string | undefined;
  let footer = false;
  const plan: Partial<Plan> = { format: 'text' };

  for (const raw of lines) {
    const line = raw.slice(base);
    const indent = indentOf(line);
    const content = line.trim();
    // "Total runtime" is what PostgreSQL 9.3 and older print for the execution time.
    const timing = /^(Planning Time|Execution Time|Total runtime): ([\d.]+) ms$/.exec(content);
    if (timing) {
      if (timing[1] === 'Planning Time') plan.planningMs = Number(timing[2]);
      else plan.executionMs = Number(timing[2]);
      footer = true;
      continue;
    }
    if (root && indent === 0 && !content.startsWith('->')) footer = true;
    if (footer) continue;

    const isNode = content.startsWith('->') || !root;
    if (isNode) {
      const arrow = content.startsWith('->') ? indent : -1;
      const node = readNodeLine(content.replace(/^->\s*/, ''));
      if (role) {
        node.role = role;
        role = undefined;
      }
      while (stack.length && stack.at(-1)!.arrow >= arrow) stack.pop();
      if (!root) root = node;
      else if (stack.length) stack.at(-1)!.node.children.push(node);
      else throw new PlanError('This does not look like EXPLAIN output: a step has no parent.');
      stack.push({ node, arrow });
      continue;
    }
    // A detail line belongs to the deepest open step whose arrow is left of it.
    while (stack.length > 1 && stack.at(-1)!.arrow >= indent) stack.pop();
    if (/^(InitPlan|SubPlan|CTE)\b/.test(content)) {
      role = content;
      continue;
    }
    const owner = stack.at(-1)?.node;
    const colon = content.indexOf(': ');
    if (owner) {
      owner.details.push(
        colon > 0
          ? { key: content.slice(0, colon), value: content.slice(colon + 2) }
          : { key: content.replace(/:$/, ''), value: '' },
      );
    }
  }
  // A plan line has costs or actual rows, unless COSTS OFF was used; then the step must be known.
  if (
    !root ||
    (root.totalCost === undefined && !root.actual && aboutStep(root.type) === UNKNOWN_STEP)
  ) {
    throw new PlanError(
      'This does not look like EXPLAIN output. Paste the result of EXPLAIN or EXPLAIN ANALYZE, from the first line, such as "Seq Scan on ..." or "Hash Join ...".',
    );
  }
  return { ...plan, root } as Plan;
}

function indentOf(line: string): number {
  return line.length - line.trimStart().length;
}

function readNodeLine(content: string): PlanNode {
  const m = NODE_LINE.exec(content)!;
  const label = m[1]!.trim();
  const node: PlanNode = { type: typeOf(label), label, details: [], children: [] };
  if (m[2] !== undefined) {
    node.startupCost = Number(m[2]);
    node.totalCost = Number(m[3]);
    node.planRows = Number(m[4]);
  }
  if (m[7] !== undefined) {
    node.actual = {
      rows: Number(m[7]),
      loops: Number(m[8]),
      ...(m[5] !== undefined ? { startupMs: Number(m[5]), totalMs: Number(m[6]) } : {}),
    };
  }
  if (m[9]) node.neverExecuted = true;
  return node;
}

function typeOf(label: string): string {
  return label.split(/ (?:on|using) /)[0]!.trim();
}

/* JSON format */

interface JsonNode {
  'Node Type': string;
  [key: string]: unknown;
  Plans?: JsonNode[];
}

function parseJsonPlan(text: string): Plan {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new PlanError(
      'This looks like JSON but cannot be read. Copy the whole output of EXPLAIN (FORMAT JSON), from the first [ to the last ].',
    );
  }
  const top = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
  const planJson = top?.['Plan'] as JsonNode | undefined;
  if (!planJson?.['Node Type']) {
    throw new PlanError('This JSON has no "Plan". Paste the output of EXPLAIN (FORMAT JSON).');
  }
  return {
    root: fromJson(planJson),
    planningMs: num(top!['Planning Time']),
    executionMs: num(top!['Execution Time'] ?? top!['Total Runtime']),
    format: 'json',
  };
}

const num = (v: unknown) => (typeof v === 'number' ? v : undefined);

const AGG_STRATEGY: Record<string, string> = {
  Hashed: 'HashAggregate',
  Sorted: 'GroupAggregate',
  Mixed: 'MixedAggregate',
};

/** The JSON keys shown as details, in the order the text format prints them. */
const DETAIL_KEYS = [
  'Output',
  'Inner Unique',
  'Sort Key',
  'Group Key',
  'Hash Cond',
  'Merge Cond',
  'Index Cond',
  'Recheck Cond',
  'Join Filter',
  'Rows Removed by Join Filter',
  'Filter',
  'Rows Removed by Filter',
  'Rows Removed by Index Recheck',
  'Heap Fetches',
  'Workers Planned',
  'Workers Launched',
];

function fromJson(j: JsonNode): PlanNode {
  let type = j['Node Type'];
  if (type === 'Aggregate' && typeof j['Strategy'] === 'string') {
    type = AGG_STRATEGY[j['Strategy']] ?? type;
  }
  const join = j['Join Type'];
  if (typeof join === 'string' && join !== 'Inner' && type.endsWith('Join')) {
    type = `${type.slice(0, -' Join'.length)} ${join} Join`;
  }
  if (j['Parallel Aware'] === true) type = `Parallel ${type}`;
  let label = type;
  if (typeof j['Index Name'] === 'string') label += ` using ${j['Index Name']}`;
  const relation = j['Relation Name'] ?? j['CTE Name'] ?? j['Function Name'];
  if (typeof relation === 'string') {
    label += ` on ${relation}`;
    if (typeof j['Alias'] === 'string' && j['Alias'] !== relation) label += ` ${j['Alias']}`;
  }

  const details: PlanNode['details'] = [];
  for (const key of DETAIL_KEYS) {
    const v = j[key];
    if (v === undefined || v === null) continue;
    details.push({ key, value: Array.isArray(v) ? v.join(', ') : String(v) });
  }
  if (typeof j['Sort Method'] === 'string') {
    const where = j['Sort Space Type'] === 'Disk' ? 'Disk' : 'Memory';
    details.push({
      key: 'Sort Method',
      value: `${j['Sort Method']}  ${where}: ${j['Sort Space Used']}kB`,
    });
  }
  if (j['Hash Batches'] !== undefined) {
    details.push({
      key: 'Buckets',
      value: `${j['Hash Buckets']}  Batches: ${j['Hash Batches']}  Memory Usage: ${j['Peak Memory Usage']}kB`,
    });
  } else if (j['HashAgg Batches'] !== undefined) {
    const disk = j['Disk Usage'] ? `  Disk Usage: ${j['Disk Usage']}kB` : '';
    details.push({
      key: 'Batches',
      value: `${j['HashAgg Batches']}  Memory Usage: ${j['Peak Memory Usage']}kB${disk}`,
    });
  }

  const node: PlanNode = { type, label, details, children: (j.Plans ?? []).map(fromJson) };
  if (typeof j['Subplan Name'] === 'string') node.role = j['Subplan Name'];
  if (num(j['Total Cost']) !== undefined) {
    node.startupCost = num(j['Startup Cost']);
    node.totalCost = num(j['Total Cost']);
    node.planRows = num(j['Plan Rows']);
  }
  const loops = num(j['Actual Loops']);
  if (loops === 0) node.neverExecuted = true;
  else if (loops !== undefined) {
    node.actual = {
      rows: num(j['Actual Rows']) ?? 0,
      loops,
      ...(num(j['Actual Total Time']) !== undefined
        ? { startupMs: num(j['Actual Startup Time']), totalMs: num(j['Actual Total Time']) }
        : {}),
    };
  }
  return node;
}

/* ------------------------------------------------------------------ analysis */

export interface PlanStep {
  id: number;
  depth: number;
  node: PlanNode;
  /** Time spent in this step itself, without its children, over all loops. */
  selfMs?: number;
  /** Cost of this step itself, without its children. */
  selfCost?: number;
  /** This step's part of the whole, 0 to 1, by time after ANALYZE and by cost otherwise. */
  share: number;
  /** Actual rows divided by estimated rows, when both are known. */
  rowsRatio?: number;
  /** Plain-language problems found in this step. */
  warnings: string[];
  /** What this kind of step does. */
  about: string;
}

export interface PlanReport {
  steps: PlanStep[];
  /** True when the plan has real times from EXPLAIN ANALYZE. */
  timed: boolean;
  /** True when the plan has actual row counts. */
  analyzed: boolean;
  totalMs?: number;
  planningMs?: number;
  /** The step with the biggest share, when it stands out. */
  slowest?: PlanStep;
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

export function analyzePlan(plan: Plan): PlanReport {
  const steps: PlanStep[] = [];
  const walk = (node: PlanNode, depth: number) => {
    steps.push({
      id: steps.length,
      depth,
      node,
      share: 0,
      warnings: [],
      about: aboutStep(node.type),
    });
    node.children.forEach((c) => walk(c, depth + 1));
  };
  walk(plan.root, 0);

  const timed = steps.some((s) => s.node.actual?.totalMs !== undefined);
  const analyzed = steps.some((s) => s.node.actual);
  const inclusiveMs = (n: PlanNode) => (n.actual?.totalMs ?? 0) * (n.actual?.loops ?? 0);

  for (const step of steps) {
    const n = step.node;
    const kids = n.children;
    if (timed) {
      step.selfMs = Math.max(0, inclusiveMs(n) - kids.reduce((sum, c) => sum + inclusiveMs(c), 0));
    }
    if (n.totalCost !== undefined) {
      step.selfCost = Math.max(
        0,
        n.totalCost - kids.reduce((sum, c) => sum + (c.totalCost ?? 0), 0),
      );
    }
    if (n.actual && n.planRows !== undefined) {
      step.rowsRatio = (n.actual.rows + 1) / (n.planRows + 1);
    }
    step.warnings = findProblems(n);
  }

  // A wrong estimate carries up to every step above it; flag only the step where it starts.
  const off = new Set<PlanNode>();
  for (const step of [...steps].reverse()) {
    const n = step.node;
    const fromBelow = n.children.some((c) => off.has(c));
    const wrong = estimateProblem(n, step.rowsRatio);
    const passesRowsUp = /^(Limit|Hash)$/.test(n.type);
    if (wrong || (fromBelow && passesRowsUp)) off.add(n);
    if (wrong && !fromBelow && !passesRowsUp) step.warnings.push(wrong);
  }

  const totalMs = plan.executionMs ?? (timed ? inclusiveMs(plan.root) : undefined);
  const whole = timed
    ? steps.reduce((sum, s) => sum + (s.selfMs ?? 0), 0)
    : steps.reduce((sum, s) => sum + (s.selfCost ?? 0), 0);
  for (const s of steps) s.share = whole > 0 ? ((timed ? s.selfMs : s.selfCost) ?? 0) / whole : 0;

  const top = steps.reduce((a, b) => (b.share > a.share ? b : a), steps[0]!);
  return {
    steps,
    timed,
    analyzed,
    totalMs,
    planningMs: plan.planningMs,
    slowest: steps.length > 1 && top.share >= 0.3 ? top : undefined,
  };
}

/** The warning for a row estimate that is far off, or null. */
function estimateProblem(n: PlanNode, rowsRatio: number | undefined): string | null {
  if (rowsRatio === undefined || n.planRows === undefined || !n.actual) return null;
  const actualRows = n.actual.rows;
  if ((rowsRatio < 10 && rowsRatio > 0.1) || Math.max(actualRows, n.planRows) < 100) return null;
  return `PostgreSQL expected ${fmt(n.planRows)} rows${n.actual.loops > 1 ? ' per loop' : ''} but got ${fmt(actualRows)}. Estimates this far off can lead to a poor plan. Run ANALYZE on the tables, or check for conditions on related columns.`;
}

function detail(n: PlanNode, key: string): string | undefined {
  return n.details.find((d) => d.key === key)?.value;
}

function findProblems(n: PlanNode): string[] {
  const out: string[] = [];
  const loops = n.actual?.loops ?? 1;
  const kept = (n.actual?.rows ?? 0) * loops;

  const removed = Number(detail(n, 'Rows Removed by Filter') ?? 0) * loops;
  if (removed >= 1000 && removed > kept * 9) {
    const where = /Seq Scan/.test(n.type)
      ? ` An index on the column${/ AND | OR /.test(detail(n, 'Filter') ?? '') ? 's' : ''} in the filter could let PostgreSQL skip them.`
      : '';
    out.push(`Read ${fmt(removed + kept)} rows to keep ${fmt(kept)}.${where}`);
  }
  if (/Seq Scan/.test(n.type) && loops >= 10 && (n.actual?.totalMs ?? 1) > 0.05) {
    out.push(
      `Scans the whole table ${fmt(loops)} times, once for each row of the step above. An index on the join column usually turns this into a quick lookup.`,
    );
  }

  const sort = detail(n, 'Sort Method') ?? '';
  const disk = /Disk: (\d+)kB/.exec(sort);
  if (disk) {
    out.push(
      `The sort did not fit in memory and used ${fmt(Number(disk[1]))} kB on disk. Raising work_mem, or sorting fewer rows, keeps it in memory.`,
    );
  }
  const batches = /Batches: (\d+)/.exec(detail(n, 'Buckets') ?? detail(n, 'Batches') ?? '');
  if (batches && Number(batches[1]) > 1) {
    out.push(
      `The hash table did not fit in memory and was split into ${batches[1]} batches on disk. Raising work_mem keeps it in one.`,
    );
  }

  return out;
}

/** What each kind of step does, in plain words. */
const ABOUT: [RegExp, string][] = [
  [/Index Only Scan/, 'Answers from the index alone, without visiting the table for most rows.'],
  [/Bitmap Index Scan/, 'Uses an index to mark which table pages hold matching rows.'],
  [
    /Bitmap Heap Scan/,
    'Reads the table pages marked by the bitmap, in storage order, and checks each row again.',
  ],
  [
    /BitmapAnd|BitmapOr/,
    'Combines bitmaps from several indexes, for conditions joined with AND or OR.',
  ],
  [/Index Scan/, 'Uses an index to find the matching rows, then reads each one from the table.'],
  [/Seq Scan/, 'Reads every row of the table from start to end and keeps the ones that match.'],
  [
    /Hash .*Join|^Hash Join/,
    'Builds a hash table from the second input, then looks up each row of the first input in it.',
  ],
  [
    /^(Parallel )?Hash$/,
    'Builds the in-memory hash table that the join above it looks rows up in.',
  ],
  [
    /Merge .*Join|^Merge Join/,
    'Walks through two inputs that are both sorted on the join key, matching as it goes.',
  ],
  [/Nested Loop/, 'For each row of the first input, runs the second input to find its matches.'],
  [/Incremental Sort/, 'Sorts rows that are already partly in order, one group at a time.'],
  [/Sort/, 'Puts the rows in order, in memory if they fit and on disk if not.'],
  [
    /HashAggregate/,
    'Groups rows by putting each one in a hash table keyed by the GROUP BY columns.',
  ],
  [/GroupAggregate/, 'Groups rows that arrive sorted by the GROUP BY columns.'],
  [/Aggregate/, 'Computes totals such as count, sum or max over its input rows.'],
  [/WindowAgg/, 'Computes window functions such as rank() or a running sum, for each row.'],
  [/Limit/, 'Stops after the first rows it needs, so the steps below can stop early too.'],
  [/Unique/, 'Removes repeated rows from sorted input, for DISTINCT.'],
  [/Materialize/, 'Keeps the rows of the step below in memory, so they can be read again cheaply.'],
  [/Memoize/, 'Remembers results for join keys it has seen, so repeated lookups are skipped.'],
  [/Gather Merge/, 'Collects sorted rows from parallel workers and merges them in order.'],
  [/Gather/, 'Collects rows from parallel workers that ran the steps below at the same time.'],
  [/Merge Append/, 'Combines several sorted inputs into one sorted output.'],
  [/Append/, 'Returns the rows of each input in turn, for UNION ALL or a partitioned table.'],
  [/CTE Scan/, 'Reads the rows of a WITH query that was worked out once.'],
  [/Subquery Scan/, 'Reads the rows of a subquery in FROM.'],
  [/Function Scan/, 'Reads the rows returned by a function, such as generate_series.'],
  [/Values Scan/, 'Reads rows written out in a VALUES list.'],
  [/SetOp|HashSetOp/, 'Works out INTERSECT or EXCEPT.'],
  [/LockRows/, 'Locks the rows it returns, for SELECT ... FOR UPDATE.'],
  [/^(Insert|Update|Delete|Merge)$/, 'Changes the table with the rows from the step below.'],
  [/Result/, 'Returns rows worked out without reading a table, or checks a condition once.'],
];

const UNKNOWN_STEP = 'A step in the plan.';

export function aboutStep(type: string): string {
  return ABOUT.find(([re]) => re.test(type))?.[1] ?? UNKNOWN_STEP;
}
