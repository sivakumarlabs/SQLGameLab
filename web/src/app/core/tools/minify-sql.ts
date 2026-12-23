export interface MinifyOptions {
  /** MySQL and MariaDB read backslashes, # comments and brackets after names differently. */
  mysql: boolean;
}

/**
 * Puts SQL on as few characters as is safe: removes comments and spare spaces, and never touches
 * text values, quoted names or optimizer hints. Doubtful cases keep their space.
 */
export function minifySql(sql: string, { mysql }: MinifyOptions): string {
  let out = '';
  let gap = '';
  let i = 0;

  const add = (text: string) => {
    if (gap && out) out += separator(out, text, gap, mysql);
    gap = '';
    out += text;
  };

  while (i < sql.length) {
    const rest = sql.slice(i, i + 3);
    const c = sql[i]!;
    let end: number;

    if (/\s/.test(c)) {
      gap += c;
      end = i + 1;
    } else if (isLineComment(rest, mysql)) {
      const newline = sql.indexOf('\n', i);
      end = newline < 0 ? sql.length : newline;
      gap += ' ';
    } else if (rest.startsWith('/*')) {
      end = blockCommentEnd(sql, i, mysql);
      // Hints (/*+ */) and MySQL version comments (/*! */) change how a query runs.
      if (rest[2] === '+' || rest[2] === '!') add(sql.slice(i, end));
      else gap += /\n/.test(sql.slice(i, end)) ? '\n' : ' ';
    } else if (c === "'" || c === '"' || c === '`') {
      const escapeText = c === "'" && /(^|[^\w$])e$/i.test(out) && !gap;
      end = quotedEnd(sql, i, c, c !== '`' && (mysql || escapeText));
      add(sql.slice(i, end));
    } else if (c === '[') {
      // Could be a SQL Server name with spaces in it, so leave the inside alone.
      const name = /^\[[^[\]\n'"]*\]/.exec(sql.slice(i))?.[0] ?? c;
      end = i + name.length;
      add(name);
    } else if (c === '$' && !mysql && (gap || !/[\w$]$/.test(out))) {
      const tag = /^\$([A-Za-z_]\w*)?\$/.exec(sql.slice(i, i + 70))?.[0];
      const close = tag ? sql.indexOf(tag, i + tag.length) : -1;
      end = tag ? (close < 0 ? sql.length : close + tag.length) : i + 1;
      add(sql.slice(i, end));
    } else {
      end = i + 1;
      add(c);
    }
    i = end;
  }
  return out;
}

/** What has to stay between two pieces that had space between them. */
function separator(before: string, after: string, gap: string, mysql: boolean): string {
  const a = before.at(-1)!;
  const b = after[0]!;
  // PostgreSQL joins text values split over two lines, but only when a line break separates them.
  if (a === "'" && b === "'") return gap.includes('\n') ? '\n' : ' ';
  if (/[,;(]/.test(a) || /[,;)]/.test(b)) return '';
  if (a === ')' && /\w/.test(b)) return '';
  // In MySQL, "count (" and "count(" can mean different things.
  if (b === '(') return mysql ? ' ' : '';
  // Around = < > only next to a word or quote. "a - -1" must never become "a--1".
  const plain = /[\w'")]/;
  if (/[=<>]/.test(b) && plain.test(a)) return '';
  if (/[=<>]/.test(a) && plain.test(b)) return '';
  return ' ';
}

function isLineComment(rest: string, mysql: boolean): boolean {
  if (mysql) return rest.startsWith('#') || /^--(\s|$)/.test(rest);
  return rest.startsWith('--');
}

/** Comments nest in PostgreSQL and SQL Server but not elsewhere, so accept either. */
function blockCommentEnd(sql: string, start: number, mysql: boolean): number {
  const first = sql.indexOf('*/', start + 2);
  if (first < 0) return sql.length;
  if (mysql) return first + 2;
  let depth = 0;
  for (const m of sql.slice(start).matchAll(/\/\*|\*\//g)) {
    depth += m[0] === '/*' ? 1 : -1;
    if (depth === 0) return start + m.index + 2;
  }
  return first + 2;
}

function quotedEnd(sql: string, start: number, quote: string, backslash: boolean): number {
  let i = start + 1;
  while (i < sql.length) {
    if (backslash && sql[i] === '\\') i += 2;
    else if (sql[i] !== quote) i++;
    else if (sql[i + 1] === quote) i += 2;
    else return i + 1;
  }
  return sql.length;
}
