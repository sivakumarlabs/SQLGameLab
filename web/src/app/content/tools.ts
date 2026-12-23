/** A free browser tool under /tools. The text here is what search engines read, so keep it true. */
export interface Tool {
  /** Last part of the address, e.g. "sql-formatter". Never change it once released. */
  slug: string;
  name: string;
  /** One line on the tools page. */
  blurb: string;
  /** Shown under the heading. */
  intro: string;
  /** Page title and description for search results. */
  title: string;
  description: string;
  howTo: string[];
  questions: { q: string; a: string }[];
  /** Where a visitor can learn the SQL behind this tool. */
  learn: { link: string; text: string }[];
}

export const SQL_FORMATTER: Tool = {
  slug: 'sql-formatter',
  name: 'SQL formatter',
  blurb: 'Turn cramped SQL into clean, indented code. Works with 11 SQL dialects.',
  intro:
    'Paste SQL and get it back with clean line breaks and indentation. It formats as you type, in your browser.',
  title: 'SQL formatter: format SQL online for free',
  description:
    'Format and indent SQL online for PostgreSQL, MySQL, SQL Server, Oracle, SQLite, BigQuery and more. Free, no sign-up, and your SQL never leaves your browser.',
  howTo: [
    'Paste your SQL into the first box.',
    'Pick the database it is written for, so its special syntax is read correctly.',
    'Choose keyword case and indentation, then copy the result.',
  ],
  questions: [
    {
      q: 'Is my SQL uploaded anywhere?',
      a: 'No. The formatter runs inside your browser, so your SQL is never sent to a server. Only your style choices are saved, in this browser.',
    },
    {
      q: 'Does formatting change what a query does?',
      a: 'No. It changes line breaks, spaces and, if you ask for it, the case of keywords. Table names, column names and text values stay as you wrote them.',
    },
    {
      q: 'Why does it say it could not read my SQL?',
      a: 'Usually a bracket or quote is not closed, or the wrong database is selected. For PostgreSQL, the syntax checker points to the exact spot.',
    },
  ],
  learn: [
    { link: '/practice/p-group-1', text: 'Practise GROUP BY' },
    { link: '/practice/p-join-1', text: 'Practise joins' },
  ],
};

export const SQL_SYNTAX_CHECKER: Tool = {
  slug: 'sql-syntax-checker',
  name: 'PostgreSQL syntax checker',
  blurb: "Find the exact spot of a syntax error, using PostgreSQL's own parser.",
  intro:
    "Paste SQL and see where the mistake is. It uses PostgreSQL's own parser, so it agrees with the real database.",
  title: 'PostgreSQL syntax checker: validate SQL online',
  description:
    "Check PostgreSQL syntax online with the database's own parser. See the exact line and column of the error, with a plain-language tip. Free, and nothing is uploaded.",
  howTo: [
    'Paste one or more SQL statements.',
    'Read the result under the editor. It updates as you type.',
    'Fix the underlined spot. PostgreSQL reports one error at a time, so the next one shows after that.',
  ],
  questions: [
    {
      q: 'Does it work for MySQL, SQL Server or Oracle?',
      a: 'It checks PostgreSQL only. SQL that is valid in another database can fail here, such as backticks from MySQL or TOP from SQL Server.',
    },
    {
      q: 'Does it check that my tables and columns exist?',
      a: 'No. It checks grammar, not your database. A query can pass here and still fail if a table name is misspelled.',
    },
    {
      q: 'Which PostgreSQL version does it follow?',
      a: 'PostgreSQL 18. The parser is taken from the PostgreSQL source code and runs in your browser, so your SQL is never uploaded.',
    },
  ],
  learn: [
    { link: '/quiz/basics', text: 'Take the quiz on reading a table' },
    { link: '/play', text: 'Learn SQL in a story' },
  ],
};

export const SQL_MINIFIER: Tool = {
  slug: 'sql-minifier',
  name: 'SQL minifier',
  blurb: 'Remove comments and spare spaces to fit a query on one line.',
  intro:
    'Paste SQL and get a compact version without comments or spare spaces. Useful for pasting a query into code, a config file or a log.',
  title: 'SQL minifier: compress SQL to one line online',
  description:
    'Minify SQL online: remove comments, line breaks and extra spaces without changing text values. Free, no sign-up, and your SQL never leaves your browser.',
  howTo: [
    'Paste your SQL into the first box.',
    'Pick MySQL or MariaDB if that is your database, because it reads quotes and comments differently.',
    'Copy the compact version.',
  ],
  questions: [
    {
      q: 'Does a minified query run faster?',
      a: 'No. The database ignores spaces and comments, so speed is the same. Minifying only makes the text shorter.',
    },
    {
      q: 'Can minifying break my query?',
      a: 'It is built not to. Text values, quoted names and optimizer hints stay exactly as written, and a space stays wherever removing it could change the meaning.',
    },
    {
      q: 'Can I turn it back into readable SQL?',
      a: 'Yes, with the SQL formatter. Comments are gone for good, so keep your original if you need them.',
    },
  ],
  learn: [
    { link: '/practice/p-filter-1', text: 'Practise choosing columns' },
    { link: '/quiz', text: 'Take a SQL quiz' },
  ],
};

export const TOOLS: readonly Tool[] = [SQL_FORMATTER, SQL_SYNTAX_CHECKER, SQL_MINIFIER];
