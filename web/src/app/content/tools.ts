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

export const CSV_TO_SQL: Tool = {
  slug: 'csv-to-sql',
  name: 'CSV to SQL converter',
  blurb: 'Turn a CSV file or spreadsheet cells into CREATE TABLE and INSERT statements.',
  intro:
    'Paste CSV or cells from a spreadsheet and get a table with the right column types. Then query it in one click.',
  title: 'CSV to SQL converter: CREATE TABLE and INSERT',
  description:
    'Convert CSV or Excel cells to SQL online. Detects column types and writes CREATE TABLE and INSERT for PostgreSQL, MySQL, SQLite and SQL Server. Nothing is uploaded.',
  howTo: [
    'Paste CSV, paste cells copied from Excel or Google Sheets, or open a file.',
    'Check the table name, the database and the column types.',
    'Copy or download the SQL, or press Query this data to run SQL on it.',
  ],
  questions: [
    {
      q: 'Is my file uploaded?',
      a: 'No. The file is read and converted inside your browser, and so is the database you can query. Nothing is sent or saved.',
    },
    {
      q: 'Can I convert an Excel file?',
      a: 'Yes. Copy the cells in Excel and paste them here, or open the .xlsx file in the Excel to SQL converter.',
    },
    {
      q: 'Why did a column become text?',
      a: 'Every value has to fit a type for it to be used. Codes such as 00123 stay text so they keep their zeros, and dates must look like 2026-01-31. You can change any type yourself.',
    },
    {
      q: 'What happens to empty cells?',
      a: 'They become NULL, which is how SQL marks a missing value.',
    },
  ],
  learn: [
    { link: '/practice/p-filter-1', text: 'Practise choosing columns' },
    { link: '/playground', text: 'Design tables in the playground' },
  ],
};

export const EXCEL_TO_SQL: Tool = {
  slug: 'excel-to-sql',
  name: 'Excel to SQL converter',
  blurb: 'Turn a sheet of an .xlsx file into CREATE TABLE and INSERT statements.',
  intro:
    'Open an Excel file, pick a sheet and get a table with the right column types. Real dates and numbers stay dates and numbers.',
  title: 'Excel to SQL converter: XLSX to INSERT statements',
  description:
    'Convert an Excel .xlsx file to SQL online. Pick a sheet and get CREATE TABLE and INSERT for PostgreSQL, MySQL, SQLite and SQL Server. Your file is never uploaded.',
  howTo: [
    'Open an .xlsx file, or drop it on the page.',
    'Pick the sheet, then check the table name, the database and the column types.',
    'Copy or download the SQL, or press Query this data to run SQL on it.',
  ],
  questions: [
    {
      q: 'Is my workbook uploaded?',
      a: 'No. It is read and converted inside your browser. Nothing is sent or saved.',
    },
    {
      q: 'Which Excel files work?',
      a: 'Files that end in .xlsx or .xlsm. Older .xls files and files with a password need to be saved again as a plain .xlsx first.',
    },
    {
      q: 'What happens to formulas?',
      a: 'You get the result Excel last saved, not the formula. A cell that shows an error such as #N/A becomes NULL.',
    },
    {
      q: 'My sheet has a title above the table. What should I do?',
      a: 'The first row that has anything in it is read as the column names, so delete the rows above your table first. Blank rows are skipped for you.',
    },
  ],
  learn: [
    { link: '/practice/p-filter-1', text: 'Practise choosing columns' },
    { link: '/playground', text: 'Design tables in the playground' },
  ],
};

export const QUERY_FILES: Tool = {
  slug: 'query-csv-with-sql',
  name: 'Query files with SQL',
  blurb: 'Open CSV, Excel and JSON files as tables, join them and download the result.',
  intro:
    'Open CSV, Excel or JSON files and run SQL on them right away. Each file becomes a PostgreSQL table inside your browser.',
  title: 'Query CSV, Excel and JSON files with SQL online',
  description:
    'Run SQL on CSV, Excel and JSON files in your browser. Join several files, use ready-made queries and download results as CSV, Excel or JSON. No upload or sign-up.',
  howTo: [
    'Open one or more files, or drop them on the page. Each file or Excel sheet becomes a table.',
    'Pick a ready-made question, or write your own SQL and press Run.',
    'Download the result as CSV, Excel or JSON.',
  ],
  questions: [
    {
      q: 'Are my files uploaded?',
      a: 'No. They are read by your browser, and the database runs there too. Nothing is sent or saved, so your tables are gone when you close or reload the page.',
    },
    {
      q: 'Can I join two files?',
      a: 'Yes. Open both, and write a JOIN on the column they share. When the column names match up, a ready-made join is offered.',
    },
    {
      q: 'How large can a file be?',
      a: 'Up to 50 MB each. Files with hundreds of thousands of rows can take several seconds to open. How much fits in total depends on the memory of your device, and phones manage less.',
    },
    {
      q: 'Which SQL can I use?',
      a: 'Everything PostgreSQL has, including window functions and WITH queries. You can also change the data. Your file on disk stays as it was.',
    },
    {
      q: 'Which files work?',
      a: 'CSV and TSV, JSON lists, JSON Lines, and Excel files that end in .xlsx or .xlsm. Older .xls files need to be saved as .xlsx first.',
    },
  ],
  learn: [
    { link: '/play', text: 'Learn SQL in a story' },
    { link: '/practice', text: 'Practise joins and grouping' },
  ],
};

export const JSON_TO_SQL: Tool = {
  slug: 'json-to-sql',
  name: 'JSON to SQL converter',
  blurb: 'Turn a JSON list of objects into a table, with nested values kept as JSON.',
  intro:
    'Paste a JSON list and get CREATE TABLE and INSERT statements. Each object becomes a row and each field a column.',
  title: 'JSON to SQL converter: turn JSON into INSERT',
  description:
    'Convert JSON to SQL online. Turns a list of objects into CREATE TABLE and INSERT statements for PostgreSQL, MySQL, SQLite and SQL Server. Free, nothing is uploaded.',
  howTo: [
    'Paste a JSON list of objects, or open a .json or .jsonl file.',
    'Check the table name, the database and the column types.',
    'Copy or download the SQL, or press Query this data to run SQL on it.',
  ],
  questions: [
    {
      q: 'What happens to nested objects and lists?',
      a: 'They stay together in one JSON column. In PostgreSQL that column is jsonb, so you can still search inside it.',
    },
    {
      q: 'What if some objects have fields that others lack?',
      a: 'The table gets a column for every field that appears anywhere. Rows without that field get NULL.',
    },
    {
      q: 'Is my JSON uploaded?',
      a: 'No. It is converted inside your browser. Nothing is sent or saved.',
    },
  ],
  learn: [
    { link: '/practice', text: 'Practise SQL by topic' },
    { link: '/playground', text: 'Design tables in the playground' },
  ],
};

export const LIST_TO_IN: Tool = {
  slug: 'list-to-sql-in-clause',
  name: 'List to SQL IN clause',
  blurb: 'Turn a column of values into IN (...), with quotes and commas in place.',
  intro:
    'Paste a column of ids or names and get a ready SQL condition, with quotes and commas in the right places.',
  title: 'List to SQL IN clause: add quotes and commas',
  description:
    "Turn a column of values into a SQL IN clause online. Adds quotes and commas, removes duplicates and can split long lists for Oracle's 1,000 limit. Nothing is uploaded.",
  howTo: [
    'Paste your values, one per line. A single line with commas works too.',
    'Type the name of the column you are filtering.',
    'Copy the condition and put it after WHERE in your query.',
  ],
  questions: [
    {
      q: 'When are values put in quotes?',
      a: 'If every value is a number, they stay bare. If any value is text, all of them get quotes, because a list should hold one type.',
    },
    {
      q: 'What about names with an apostrophe?',
      a: "The apostrophe is doubled, as SQL expects, so Smith's becomes 'Smith''s'.",
    },
    {
      q: 'Is there a limit on how many values fit?',
      a: 'Oracle allows 1,000 values in one list, and you can split longer lists here. Other databases accept more, but for many thousands of values a join to a table is usually faster.',
    },
  ],
  learn: [
    { link: '/practice/p-filter-3', text: 'Practise IN' },
    { link: '/practice/p-join-1', text: 'Practise joins' },
  ],
};

export const POSTGRESQL_EDITOR: Tool = {
  slug: 'postgresql-online-editor',
  name: 'Online PostgreSQL editor',
  blurb: 'Run SQL on a real PostgreSQL database, with sample tables and nothing to install.',
  intro:
    'Write SQL and run it on real PostgreSQL, right in your browser. Start from sample tables or an empty database.',
  title: 'Online PostgreSQL editor: run SQL in your browser',
  description:
    'Run PostgreSQL online with no sign-up or install. Create tables, insert rows and test queries on a real PostgreSQL database inside your browser, then share a link.',
  howTo: [
    'Pick a sample database, or an empty one to create your own tables.',
    'Write one or more statements and press Run, or Ctrl+Enter.',
    'Copy a share link to send your SQL to someone else.',
  ],
  questions: [
    {
      q: 'Is this a real PostgreSQL database?',
      a: 'Yes, PostgreSQL 19. It is compiled to run inside your browser by the PGlite project, so joins, window functions, JSONB and EXPLAIN all work as they do on a server.',
    },
    {
      q: 'Are my tables saved?',
      a: 'They last while this page is open. Reloading, resetting or going to another page starts the database fresh, so keep a copy of SQL you need.',
    },
    {
      q: 'Who can see my SQL?',
      a: 'Only you. Nothing is sent to a server. A share link holds your SQL inside the link itself, so anyone you give it to can read it.',
    },
    {
      q: 'What if a query never finishes?',
      a: 'Press Stop. It restarts the database, so changes you made to the data are lost, but your SQL stays in the editor.',
    },
  ],
  learn: [
    { link: '/play', text: 'Learn SQL in a story' },
    { link: '/practice', text: 'Practise SQL by topic' },
    { link: '/playground', text: 'Design tables on a diagram' },
  ],
};

export const SQL_TO_ER_DIAGRAM: Tool = {
  slug: 'sql-to-er-diagram',
  name: 'SQL to ER diagram',
  blurb: 'Paste CREATE TABLE statements and see the tables and relationships as a diagram.',
  intro:
    'Paste your CREATE TABLE statements and get an entity-relationship diagram with keys and relationships. It draws as you type, in your browser.',
  title: 'SQL to ER diagram: draw a diagram from CREATE TABLE',
  description:
    'Turn PostgreSQL CREATE TABLE statements into an ER diagram online. See primary keys, foreign keys and relationships, drag tables into place, and download SVG or PNG. Free, nothing is uploaded.',
  howTo: [
    'Paste the CREATE TABLE statements of your database, for example the output of pg_dump --schema-only.',
    'Drag the tables into place. Foreign keys are drawn in crow’s-foot notation: a fork marks the "many" side.',
    'Download the diagram as SVG or PNG, or open it in the schema playground to change it and run queries.',
  ],
  questions: [
    {
      q: 'Which SQL does it read?',
      a: 'PostgreSQL. It uses PostgreSQL 18’s own parser, so CREATE TABLE, inline REFERENCES, table constraints and ALTER TABLE ... ADD FOREIGN KEY all work. Other statements, such as CREATE INDEX, are skipped. MySQL backticks or SQL Server brackets are not valid PostgreSQL and show as a syntax error.',
    },
    {
      q: 'Is my schema uploaded anywhere?',
      a: 'No. The SQL is read and drawn inside your browser, so it never reaches a server.',
    },
    {
      q: 'What changes when I open it in the playground?',
      a: 'The playground offers a short list of column types, so each type becomes the closest one: smallint becomes integer, decimal becomes numeric(10,2), arrays become jsonb, and so on. It replaces the design you had in the playground, which you can get back with Undo.',
    },
    {
      q: 'Why is a relationship missing?',
      a: 'A foreign key is only drawn when both tables are created in the SQL you pasted. The notes under the editor list every foreign key that points to a table that is not there.',
    },
  ],
  learn: [
    { link: '/practice/joins', text: 'Practise joins across related tables' },
    { link: '/playground', text: 'Design tables on a diagram' },
  ],
};

export const EXPLAIN_VIEWER: Tool = {
  slug: 'explain-plan-viewer',
  name: 'EXPLAIN plan viewer',
  blurb: 'Paste PostgreSQL EXPLAIN output and see where the time goes, step by step.',
  intro:
    'Paste the output of EXPLAIN or EXPLAIN ANALYZE and see the plan as a tree, with the slow steps marked and plain-language notes on what to fix.',
  title: 'EXPLAIN plan viewer: read PostgreSQL query plans online',
  description:
    'Visualise PostgreSQL EXPLAIN and EXPLAIN ANALYZE output online. See the time each step takes, spot slow scans, sorts on disk and bad row estimates, with plain-language tips. Free, nothing is uploaded.',
  howTo: [
    'In psql or your database tool, run EXPLAIN (ANALYZE, BUFFERS) followed by your query. EXPLAIN alone works too, but shows estimates only.',
    'Paste the whole output into the box, in text or JSON format. The psql header and row count can stay.',
    'Start with the marked step: it is where most of the time goes. Open any step to see what it does and its details.',
  ],
  questions: [
    {
      q: 'Is it safe to run EXPLAIN ANALYZE?',
      a: 'EXPLAIN ANALYZE really runs the query, so an UPDATE or DELETE changes data. Wrap it in BEGIN and ROLLBACK to undo it. Plain EXPLAIN only plans the query and runs nothing.',
    },
    {
      q: 'How is the time of each step worked out?',
      a: 'PostgreSQL reports the time of each step including the steps below it, per loop. The viewer multiplies by the number of loops and takes away the time of the steps below, so each step shows only its own share.',
    },
    {
      q: 'Is my plan uploaded anywhere?',
      a: 'No. The plan is read inside your browser, so table names and conditions in it never reach a server.',
    },
    {
      q: 'Which PostgreSQL versions does it read?',
      a: 'Text and JSON output from current versions, back to the "Total runtime" line of version 9.3 and older. Plans from other databases, such as MySQL, are written differently and cannot be read.',
    },
  ],
  learn: [
    { link: '/practice/joins', text: 'Practise joins, the steps most plans are built around' },
    { link: '/practice/window-functions', text: 'Practise window functions' },
  ],
};

export const TOOLS: readonly Tool[] = [
  QUERY_FILES,
  POSTGRESQL_EDITOR,
  SQL_TO_ER_DIAGRAM,
  EXPLAIN_VIEWER,
  SQL_FORMATTER,
  SQL_SYNTAX_CHECKER,
  CSV_TO_SQL,
  EXCEL_TO_SQL,
  JSON_TO_SQL,
  LIST_TO_IN,
  SQL_MINIFIER,
];
