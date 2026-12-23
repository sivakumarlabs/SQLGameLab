/// <reference lib="webworker" />
import { PGlite } from '@electric-sql/pglite';
import { importTable, pgliteParsers, resetDatabase, runQuery, toSqlError } from './run-sql';
import type { WorkerRequest, WorkerResponse } from './worker-protocol';

let dbPromise: Promise<PGlite> | null = null;

/** Loads PGlite's WebAssembly and data files from /pglite/, copied there at build time. */
async function openDatabase(): Promise<PGlite> {
  const base = new URL('pglite/', self.location.origin + '/').href;
  const [pgliteWasmModule, initdbWasmModule, fsBundle] = await Promise.all([
    WebAssembly.compileStreaming(fetch(base + 'pglite.wasm')),
    WebAssembly.compileStreaming(fetch(base + 'initdb.wasm')),
    fetch(base + 'pglite.data').then((r) => r.blob()),
  ]);
  const db = new PGlite({ pgliteWasmModule, initdbWasmModule, fsBundle, parsers: pgliteParsers });
  await db.waitReady;
  return db;
}

addEventListener('message', async ({ data }: MessageEvent<WorkerRequest>) => {
  const reply = (msg: WorkerResponse) => postMessage(msg);
  try {
    dbPromise ??= openDatabase();
    const db = await dbPromise;
    if (data.type === 'reset') {
      await resetDatabase(db, data.seedSql);
      reply({ id: data.id, type: 'done' });
    } else if (data.type === 'import') {
      await importTable(db, data.table, data.createSql, data.rows);
      reply({ id: data.id, type: 'done' });
    } else {
      reply({
        id: data.id,
        type: 'result',
        outcome: await runQuery(db, data.sql, data.maxRows, data.persist),
      });
    }
  } catch (err) {
    reply({ id: data.id, type: 'failed', error: toSqlError(err) });
  }
});
