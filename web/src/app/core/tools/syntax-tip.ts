/** Keywords people often mistype. Kept to words whose near-misses are rarely real names. */
const KEYWORDS = [
  'select',
  'from',
  'where',
  'group',
  'order',
  'having',
  'limit',
  'offset',
  'insert',
  'into',
  'values',
  'update',
  'delete',
  'create',
  'table',
  'join',
  'inner',
  'left',
  'right',
  'union',
  'distinct',
  'between',
  'primary',
  'references',
];

/**
 * A plain-language guess at the cause of a syntax error, or null when there is no good one.
 * `offset` is where PostgreSQL reported the error, as an index into `sql`.
 */
export function syntaxTip(sql: string, offset: number, message: string): string | null {
  const before = sql.slice(0, offset).trimEnd();
  const rest = sql.slice(offset);
  const token = /^[\w$]+/.exec(rest)?.[0] ?? '';
  const previous = /([\w$]+)$/.exec(before)?.[1] ?? '';

  if (/unterminated quoted string/.test(message)) {
    return "A text value is missing its closing quote. To put a quote inside text, double it: 'it''s'.";
  }
  if (/unterminated quoted identifier/.test(message)) {
    return 'A name in double quotes is missing its closing quote.';
  }
  if (/unterminated \/\* comment/.test(message)) {
    return 'A comment that starts with /* is missing its closing */.';
  }
  if (/LIMIT #,#/.test(message)) {
    return 'LIMIT 5, 10 is MySQL syntax. In PostgreSQL, write LIMIT 10 OFFSET 5.';
  }
  if (before.endsWith('`') || rest.startsWith('`')) {
    return 'Backticks are MySQL syntax. PostgreSQL uses double quotes around names, or none.';
  }
  if (rest.startsWith('[') && /(select|from|join|into|update|table|by|[,.])$/i.test(before)) {
    return 'Square brackets around names are SQL Server syntax. PostgreSQL uses double quotes.';
  }
  if (previous.toLowerCase() === 'top' && /^\d/.test(token)) {
    return 'TOP is SQL Server syntax. In PostgreSQL, put LIMIT at the end of the query.';
  }
  if (/^auto_?increment$/i.test(token)) {
    return 'AUTO_INCREMENT is not PostgreSQL syntax. Use GENERATED ALWAYS AS IDENTITY.';
  }
  if (before.endsWith(',')) {
    return 'There is a comma just before this. Remove it, or add the missing item after it.';
  }
  const typo = nearKeyword(token) ?? nearKeyword(previous);
  if (typo) return `Did you mean ${typo.toUpperCase()}?`;
  if (/^s\b/.test(rest) && before.endsWith("'")) {
    return "A quote inside text ends it early. Double the quote: 'it''s'.";
  }
  if (/at end of input/.test(message)) {
    return 'The statement stops too early. Look for a missing bracket or an unfinished last line.';
  }
  return null;
}

function nearKeyword(word: string): string | null {
  const w = word.toLowerCase();
  if (w.length < 4 || KEYWORDS.includes(w)) return null;
  return KEYWORDS.find((k) => isOneSlipAway(w, k)) ?? null;
}

/** One letter added, missing, changed, or two neighbours swapped. */
export function isOneSlipAway(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}
