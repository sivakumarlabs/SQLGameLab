import { type SqlLanguage, format } from 'sql-formatter';

export const FORMAT_LANGUAGES: readonly { id: SqlLanguage; label: string }[] = [
  { id: 'postgresql', label: 'PostgreSQL' },
  { id: 'mysql', label: 'MySQL' },
  { id: 'mariadb', label: 'MariaDB' },
  { id: 'transactsql', label: 'SQL Server (T-SQL)' },
  { id: 'plsql', label: 'Oracle (PL/SQL)' },
  { id: 'sqlite', label: 'SQLite' },
  { id: 'bigquery', label: 'BigQuery' },
  { id: 'snowflake', label: 'Snowflake' },
  { id: 'redshift', label: 'Amazon Redshift' },
  { id: 'spark', label: 'Spark SQL' },
  { id: 'sql', label: 'Standard SQL' },
];

export const KEYWORD_CASES = [
  { id: 'upper', label: 'UPPERCASE' },
  { id: 'lower', label: 'lowercase' },
  { id: 'preserve', label: 'Keep as written' },
] as const;

export const INDENTS = [
  { id: '2', label: '2 spaces' },
  { id: '4', label: '4 spaces' },
  { id: 'tab', label: 'Tab' },
] as const;

export interface FormatStyle {
  language: SqlLanguage;
  keywordCase: (typeof KEYWORD_CASES)[number]['id'];
  indent: (typeof INDENTS)[number]['id'];
}

export const DEFAULT_STYLE: FormatStyle = {
  language: 'postgresql',
  keywordCase: 'upper',
  indent: '2',
};

export type FormatOutcome = { ok: true; sql: string } | { ok: false; message: string };

export function formatSql(sql: string, style: FormatStyle): FormatOutcome {
  try {
    const formatted = format(sql, {
      language: style.language,
      keywordCase: style.keywordCase,
      dataTypeCase: style.keywordCase,
      tabWidth: style.indent === '4' ? 4 : 2,
      useTabs: style.indent === 'tab',
    });
    return { ok: true, sql: formatted };
  } catch (e) {
    // The library's message lists its whole grammar. Only the position helps a reader.
    const at = /at line (\d+) column (\d+)/.exec(e instanceof Error ? e.message : '');
    const where = at ? ` near line ${at[1]}, column ${at[2]}` : '';
    return {
      ok: false,
      message: `Couldn't read this SQL${where}. Check for a bracket or quote that isn't closed, and that the right database is selected.`,
    };
  }
}

/** Reads saved choices, falling back to the default for anything missing or unknown. */
export function parseStyle(saved: string | null): FormatStyle {
  let raw: Partial<Record<keyof FormatStyle, unknown>> | null = null;
  try {
    raw = JSON.parse(saved ?? '{}');
  } catch {
    // Damaged data is the same as none.
  }
  const pick = <T extends string>(options: readonly { id: T }[], value: unknown, fallback: T): T =>
    options.find((o) => o.id === value)?.id ?? fallback;
  return {
    language: pick(FORMAT_LANGUAGES, raw?.language, DEFAULT_STYLE.language),
    keywordCase: pick(KEYWORD_CASES, raw?.keywordCase, DEFAULT_STYLE.keywordCase),
    indent: pick(INDENTS, raw?.indent, DEFAULT_STYLE.indent),
  };
}
