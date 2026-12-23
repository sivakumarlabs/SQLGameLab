import type { RunOutcome, SqlError } from './sql-types';

export type WorkerRequest =
  | { id: number; type: 'reset'; seedSql: string }
  | { id: number; type: 'run'; sql: string; persist?: boolean; maxRows?: number }
  | { id: number; type: 'import'; table: string; createSql: string; rows: Blob };

export type WorkerResponse =
  | { id: number; type: 'done' }
  | { id: number; type: 'result'; outcome: RunOutcome }
  | { id: number; type: 'failed'; error: SqlError };
