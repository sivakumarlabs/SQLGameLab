import { Injectable } from '@angular/core';
import type { SqlError } from '../sql/sql-types';
import { syntaxTip } from './syntax-tip';

export type PgParser = typeof import('libpg-query');

export type SyntaxOutcome =
  | { kind: 'empty' }
  | { kind: 'valid'; statements: number }
  | { kind: 'invalid'; error: SqlError; line: number; column: number; tip: string | null };

/** Checks SQL grammar with PostgreSQL's own parser. */
export function checkSyntax(parser: PgParser, sql: string): SyntaxOutcome {
  if (!sql.trim()) return { kind: 'empty' };
  try {
    const statements = parser.parseSync(sql).stmts?.length ?? 0;
    return statements ? { kind: 'valid', statements } : { kind: 'empty' };
  } catch (e) {
    // Anything without details is a crash of the parser, not a verdict on the SQL.
    if (!parser.hasSqlDetails(e)) throw e;
    const { message, cursorPosition } = e.sqlDetails!;
    const offset = toStringIndex(sql, Math.max(0, cursorPosition));
    const lines = sql.slice(0, offset).split('\n');
    return {
      kind: 'invalid',
      error: { message, position: offset + 1 },
      line: lines.length,
      column: lines.at(-1)!.length + 1,
      tip: syntaxTip(sql, offset, message),
    };
  }
}

/** PostgreSQL counts whole characters; JavaScript counts an emoji as two. */
function toStringIndex(text: string, characters: number): number {
  return Array.from(text).slice(0, characters).join('').length;
}

/** Downloads the parser once, the first time a page needs it. */
@Injectable({ providedIn: 'root' })
export class SyntaxChecker {
  private loading: Promise<PgParser> | null = null;

  load(): Promise<PgParser> {
    this.loading ??= this.download().catch((e: unknown) => {
      this.loading = null;
      throw e;
    });
    return this.loading;
  }

  private async download(): Promise<PgParser> {
    // The library fetches /libpg-query.wasm as soon as it is imported.
    const parser = await import('libpg-query');
    await parser.loadModule();
    return parser;
  }
}
