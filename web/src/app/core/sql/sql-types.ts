/** A cell value as shown to the learner. Dates and numerics arrive as text. */
export type Cell = string | number | boolean | null;

export interface QueryResult {
  columns: string[];
  rows: Cell[][];
  /** Rows the statement returned before truncation. */
  rowCount: number;
  /** True when more rows existed than were sent back. */
  truncated: boolean;
  durationMs: number;
  /** Set for statements without a result set, such as INSERT or CREATE. */
  command?: string;
}

export interface SqlError {
  message: string;
  /** 1-based character offset in the query, when Postgres reports one. */
  position?: number;
  hint?: string;
}

export type RunOutcome = { ok: true; result: QueryResult } | { ok: false; error: SqlError };
