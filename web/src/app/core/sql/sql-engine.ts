import { Injectable, OnDestroy, signal } from '@angular/core';
import type { RunOutcome, SqlError } from './sql-types';
import type { WorkerRequest, WorkerResponse } from './worker-protocol';

export type EngineStatus = 'idle' | 'starting' | 'ready' | 'broken';

interface Pending {
  resolve: (r: WorkerResponse) => void;
}
type RequestBody = WorkerRequest extends infer R
  ? R extends { id: number }
    ? Omit<R, 'id'>
    : never
  : never;

/**
 * Runs PostgreSQL (PGlite) in a Web Worker so queries never freeze the page.
 * The worker starts on first use and is shared by the whole app.
 */
@Injectable({ providedIn: 'root' })
export class SqlEngine implements OnDestroy {
  readonly status = signal<EngineStatus>('idle');

  private worker: Worker | null = null;
  private nextId = 1;
  private readonly pending = new Map<number, Pending>();
  /** Serialises calls so a reset never interleaves with a run. */
  private queue: Promise<unknown> = Promise.resolve();

  private loadedSeed: string | null = null;

  /**
   * Makes the database hold exactly this seed. Skips the reload when the seed is already loaded,
   * which is safe because learner changes are always rolled back.
   */
  async load(seedSql: string): Promise<{ ok: true } | { ok: false; error: SqlError }> {
    if (this.loadedSeed === seedSql) return { ok: true };
    const res = await this.send({ type: 'reset', seedSql });
    if (res.type === 'failed') {
      this.loadedSeed = null;
      return { ok: false, error: res.error };
    }
    this.loadedSeed = seedSql;
    return { ok: true };
  }

  /**
   * Runs learner SQL. Changes are rolled back after each run unless `persist` is set; a persisted
   * change makes the next `load` reload its seed. `maxRows` limits the rows sent back.
   */
  async run(sql: string, persist = false, maxRows?: number): Promise<RunOutcome> {
    if (persist) this.loadedSeed = null;
    const res = await this.send({ type: 'run', sql, persist, maxRows });
    if (res.type === 'result') return res.outcome;
    if (res.type === 'failed') return { ok: false, error: res.error };
    return { ok: false, error: { message: 'Unexpected reply from the SQL engine.' } };
  }

  /** Creates a table and fills it from CSV rows. Returns the error when it fails. */
  async importTable(table: string, createSql: string, rows: Blob): Promise<SqlError | null> {
    this.loadedSeed = null;
    const res = await this.send({ type: 'import', table, createSql, rows });
    return res.type === 'failed' ? res.error : null;
  }

  /**
   * Shuts PostgreSQL down, which is the only way to end a query that runs too long. Waiting calls
   * fail, and the next call starts an empty database.
   */
  stop(): void {
    this.worker?.terminate();
    this.worker = null;
    this.loadedSeed = null;
    this.status.set('idle');
    for (const [id, p] of this.pending) {
      p.resolve({ id, type: 'failed', error: { message: 'Stopped.' } });
    }
    this.pending.clear();
  }

  ngOnDestroy(): void {
    this.worker?.terminate();
  }

  private send(body: RequestBody): Promise<WorkerResponse> {
    const job = this.queue.then(() => this.post(body));
    this.queue = job.catch(() => undefined);
    return job;
  }

  private post(body: RequestBody): Promise<WorkerResponse> {
    const worker = this.ensureWorker();
    const id = this.nextId++;
    return new Promise<WorkerResponse>((resolve) => {
      this.pending.set(id, { resolve });
      worker.postMessage({ ...body, id } as WorkerRequest);
    }).then((res) => {
      if (this.status() === 'starting') {
        this.status.set(res.type === 'failed' ? 'broken' : 'ready');
      }
      return res;
    });
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    this.status.set('starting');
    this.worker = new Worker(new URL('./sql.worker', import.meta.url), { type: 'module' });
    this.worker.addEventListener('message', ({ data }: MessageEvent<WorkerResponse>) => {
      this.pending.get(data.id)?.resolve(data);
      this.pending.delete(data.id);
    });
    this.worker.addEventListener('error', () => {
      this.status.set('broken');
      for (const [id, p] of this.pending) {
        p.resolve({ id, type: 'failed', error: { message: 'The SQL engine could not start.' } });
      }
      this.pending.clear();
    });
    return this.worker;
  }
}
