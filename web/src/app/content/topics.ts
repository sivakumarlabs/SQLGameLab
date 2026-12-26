import type { Topic } from '../core/practice/drill';

/** Practice topics. Kept apart from the drills so routes can import them without the drills. */
export const TOPICS: readonly Topic[] = [
  {
    id: 'filter',
    title: 'Pick and filter',
    keywords: 'SELECT, WHERE, IN, BETWEEN',
    slug: 'select-where',
    pageTitle: 'SQL SELECT and WHERE practice',
    description:
      'Free SQL exercises on SELECT and WHERE: pick columns and filter rows with IN, BETWEEN, AND and OR, on real PostgreSQL with row-by-row feedback.',
    intro:
      'Every query starts here: choose the columns you need with SELECT, then keep only the rows you want with WHERE.',
  },
  {
    id: 'sort',
    title: 'Sort and limit',
    keywords: 'ORDER BY, LIMIT, OFFSET',
    slug: 'order-by-limit',
    pageTitle: 'SQL ORDER BY and LIMIT practice',
    description:
      'Free SQL exercises on ORDER BY, LIMIT and OFFSET: sort results, find the top rows and page through them, on real PostgreSQL.',
    intro:
      'Put rows in the order you need, then keep the first few. These drills cover sorting by several columns, where empty values go, top-N lists and paging.',
  },
  {
    id: 'aggregate',
    title: 'Count and sum',
    keywords: 'COUNT, SUM, AVG, FILTER',
    slug: 'aggregate-functions',
    pageTitle: 'SQL COUNT, SUM, MIN and MAX practice',
    description:
      'Free SQL exercises on aggregate functions: COUNT, SUM, MIN, MAX and FILTER, on real PostgreSQL with instant feedback.',
    intro:
      'Turn many rows into one answer. Count rows, add up totals, find the smallest and largest values, and count only the rows that match.',
  },
  {
    id: 'group',
    title: 'Group rows',
    keywords: 'GROUP BY, HAVING',
    slug: 'group-by-having',
    pageTitle: 'SQL GROUP BY and HAVING practice',
    description:
      'Free SQL exercises on GROUP BY and HAVING: totals per customer, per month or per category, on real PostgreSQL with row-by-row feedback.',
    intro:
      'Get one row per group, such as totals per customer or per month, then filter the groups with HAVING.',
  },
  {
    id: 'join',
    title: 'Join tables',
    keywords: 'JOIN, LEFT JOIN, self join',
    slug: 'joins',
    pageTitle: 'SQL JOIN practice exercises',
    description:
      'Free SQL JOIN exercises: INNER JOIN, LEFT JOIN, joins with filters and self joins, on real PostgreSQL with row-by-row feedback.',
    intro:
      'Combine rows from related tables. Practise inner and left joins, keep rows that have no match, filter joined rows and join a table to itself.',
  },
  {
    id: 'subquery',
    title: 'Queries in queries',
    keywords: 'IN, EXISTS, WITH',
    slug: 'subqueries-cte',
    pageTitle: 'SQL subquery and CTE practice',
    description:
      'Free SQL exercises on subqueries, EXISTS and common table expressions (WITH), on real PostgreSQL with instant feedback.',
    intro:
      'Use the result of one query inside another. These drills cover IN and EXISTS subqueries, comparisons with a computed value, and WITH.',
  },
  {
    id: 'values',
    title: 'Text, dates and CASE',
    keywords: 'CASE, COALESCE, date_trunc',
    slug: 'case-dates-text',
    pageTitle: 'SQL CASE, date and text function practice',
    description:
      'Free SQL exercises on CASE, COALESCE, EXTRACT and text functions such as split_part, on real PostgreSQL with row-by-row feedback.',
    intro:
      'Shape the values in your results: label rows with CASE, fill gaps with COALESCE, and work with dates and text.',
  },
  {
    id: 'window',
    title: 'Window functions',
    keywords: 'OVER, RANK, LAG',
    slug: 'window-functions',
    pageTitle: 'SQL window function practice',
    description:
      'Free SQL window function exercises: ROW_NUMBER, RANK, LAG and running totals with OVER and PARTITION BY, on real PostgreSQL.',
    intro:
      'Compare each row with the rows around it without grouping them away. Practise rankings, running totals and the change from one row to the next.',
  },
];
