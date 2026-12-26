/** A cell value as shown to the learner. Dates and numerics arrive as text. */
export type Cell = string | number | boolean | null;

export interface QueryResult {
  columns: string[];
  rows: Cell[][];
  /** PostgreSQL's type id for each column. */
  typeIds?: number[];
  /** Rows the statement returned before truncation. */
  rowCount: number;
  /** True when more rows existed than were sent back. */
  truncated: boolean;
  durationMs: number;
  /** Set for statements without a result set, such as INSERT or CREATE. */
  command?: string;
  /** Rows changed by an INSERT, UPDATE or DELETE. */
  affectedRows?: number;
  /** The statement's SQL, set when a run held more than one statement. */
  statement?: string;
}

export interface SqlError {
  message: string;
  /** 1-based character offset in the query, when Postgres reports one. */
  position?: number;
  hint?: string;
}

export type RunOutcome =
  /** `result` is the last statement's result; `results` holds one per statement, in order. */
  { ok: true; result: QueryResult; results: QueryResult[] } | { ok: false; error: SqlError };
