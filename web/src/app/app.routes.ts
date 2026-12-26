import { Routes } from '@angular/router';
import {
  CSV_TO_SQL,
  EXCEL_TO_SQL,
  JSON_TO_SQL,
  LIST_TO_IN,
  POSTGRESQL_EDITOR,
  QUERY_FILES,
  SQL_FORMATTER,
  SQL_MINIFIER,
  SQL_SYNTAX_CHECKER,
  SQL_TO_ER_DIAGRAM,
  EXPLAIN_VIEWER,
} from './content/tools';
import { TOPICS } from './content/topics';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
  },
  {
    path: 'play',
    title: 'The Dark Lighthouse: learn SQL in a story',
    loadComponent: () => import('./pages/play/chapter-map').then((m) => m.ChapterMap),
    data: {
      description:
        'Learn SELECT, WHERE, JOIN, GROUP BY, subqueries, window functions and more by solving a harbor mystery on real PostgreSQL in your browser.',
    },
  },
  {
    path: 'play/:levelId',
    title: 'Story level',
    loadComponent: () => import('./pages/play/level-page').then((m) => m.LevelPage),
    data: {
      description:
        'A SQL puzzle from The Dark Lighthouse. Write a query and see which rows are right.',
    },
  },
  {
    path: 'practice',
    title: 'SQL practice drills',
    loadComponent: () => import('./pages/practice/practice-list').then((m) => m.PracticeList),
    data: {
      description:
        'Free SQL practice exercises by topic, from SELECT to window functions, with row-by-row feedback on every answer.',
    },
  },
  // One page per topic, listed before the drill route so /practice/joins is not read as a drill.
  ...TOPICS.map((topic) => ({
    path: `practice/${topic.slug}`,
    title: topic.pageTitle,
    loadComponent: () => import('./pages/practice/practice-list').then((m) => m.PracticeList),
    data: { description: topic.description, topic: topic.id },
  })),
  {
    path: 'practice/:drillId',
    title: 'Practice drill',
    loadComponent: () => import('./pages/practice/drill-page').then((m) => m.DrillPage),
    data: {
      description: 'A short SQL exercise on real PostgreSQL. See which rows are right.',
    },
  },
  {
    path: 'quiz',
    title: 'SQL quizzes',
    loadComponent: () => import('./pages/quiz/quiz-list').then((m) => m.QuizList),
    data: {
      description:
        'Test your SQL with predict-the-output, spot-the-bug, order-the-clauses and multiple-choice questions.',
    },
  },
  {
    path: 'quiz/:quizId',
    title: 'SQL quiz',
    loadComponent: () => import('./pages/quiz/quiz-page').then((m) => m.QuizPage),
    data: {
      description: 'Eight quick SQL questions, each with an explanation.',
    },
  },
  {
    path: 'playground',
    title: 'Schema playground',
    loadComponent: () => import('./pages/playground/playground-page').then((m) => m.PlaygroundPage),
    data: {
      description:
        'Design PostgreSQL tables, draw relationships on an ER diagram and query your own schema in the browser.',
    },
  },
  {
    path: 'daily',
    title: 'Daily SQL challenge',
    loadComponent: () => import('./pages/daily/daily-page').then((m) => m.DailyPage),
    data: {
      description: 'One SQL puzzle a day, the same for everyone. Solve it and share your result.',
    },
  },
  {
    path: 'tools',
    title: 'Free SQL tools',
    loadComponent: () => import('./pages/tools/tool-list').then((m) => m.ToolList),
    data: {
      description:
        'Free online SQL tools: query CSV and Excel files, run PostgreSQL, format and check SQL, and convert data. They run in your browser, so nothing is uploaded.',
    },
  },
  {
    path: `tools/${QUERY_FILES.slug}`,
    title: QUERY_FILES.title,
    loadComponent: () => import('./pages/tools/query-page').then((m) => m.QueryPage),
    data: { description: QUERY_FILES.description },
  },
  {
    path: `tools/${POSTGRESQL_EDITOR.slug}`,
    title: POSTGRESQL_EDITOR.title,
    loadComponent: () => import('./pages/tools/editor-page').then((m) => m.EditorPage),
    data: { description: POSTGRESQL_EDITOR.description },
  },
  {
    path: `tools/${SQL_TO_ER_DIAGRAM.slug}`,
    title: SQL_TO_ER_DIAGRAM.title,
    loadComponent: () => import('./pages/tools/er-diagram-page').then((m) => m.ErDiagramPage),
    data: { description: SQL_TO_ER_DIAGRAM.description },
  },
  {
    path: `tools/${EXPLAIN_VIEWER.slug}`,
    title: EXPLAIN_VIEWER.title,
    loadComponent: () => import('./pages/tools/explain-page').then((m) => m.ExplainPage),
    data: { description: EXPLAIN_VIEWER.description },
  },
  {
    path: `tools/${SQL_FORMATTER.slug}`,
    title: SQL_FORMATTER.title,
    loadComponent: () => import('./pages/tools/formatter-page').then((m) => m.FormatterPage),
    data: { description: SQL_FORMATTER.description },
  },
  {
    path: `tools/${SQL_SYNTAX_CHECKER.slug}`,
    title: SQL_SYNTAX_CHECKER.title,
    loadComponent: () => import('./pages/tools/checker-page').then((m) => m.CheckerPage),
    data: { description: SQL_SYNTAX_CHECKER.description },
  },
  {
    path: `tools/${SQL_MINIFIER.slug}`,
    title: SQL_MINIFIER.title,
    loadComponent: () => import('./pages/tools/minifier-page').then((m) => m.MinifierPage),
    data: { description: SQL_MINIFIER.description },
  },
  {
    path: `tools/${CSV_TO_SQL.slug}`,
    title: CSV_TO_SQL.title,
    loadComponent: () => import('./pages/tools/csv-page').then((m) => m.CsvPage),
    data: { description: CSV_TO_SQL.description },
  },
  {
    path: `tools/${EXCEL_TO_SQL.slug}`,
    title: EXCEL_TO_SQL.title,
    loadComponent: () => import('./pages/tools/excel-page').then((m) => m.ExcelPage),
    data: { description: EXCEL_TO_SQL.description },
  },
  {
    path: `tools/${JSON_TO_SQL.slug}`,
    title: JSON_TO_SQL.title,
    loadComponent: () => import('./pages/tools/json-page').then((m) => m.JsonPage),
    data: { description: JSON_TO_SQL.description },
  },
  {
    path: `tools/${LIST_TO_IN.slug}`,
    title: LIST_TO_IN.title,
    loadComponent: () => import('./pages/tools/in-list-page').then((m) => m.InListPage),
    data: { description: LIST_TO_IN.description },
  },
  {
    path: 'about',
    title: 'About',
    loadComponent: () => import('./pages/about/about').then((m) => m.About),
    data: {
      description:
        'SQLGameLab is a free, open-source way to learn SQL, built with Angular and PostgreSQL.',
    },
  },
  {
    path: 'contact',
    title: 'Contact',
    loadComponent: () => import('./pages/contact/contact').then((m) => m.Contact),
    data: {
      description:
        'Report a bug, suggest a level or ask a question about SQLGameLab, the free SQL learning game.',
    },
  },
  {
    path: 'privacy',
    title: 'Privacy',
    loadComponent: () => import('./pages/privacy/privacy').then((m) => m.Privacy),
    data: {
      description:
        'What SQLGameLab saves in your browser, what its host Cloudflare handles and how to delete your data.',
    },
  },
  {
    path: 'terms',
    title: 'Terms of use',
    loadComponent: () => import('./pages/terms/terms').then((m) => m.Terms),
    data: {
      description: 'The terms for using SQLGameLab, a free and open-source site for learning SQL.',
    },
  },
  {
    path: 'licenses',
    title: 'Licenses',
    loadComponent: () => import('./pages/licenses/licenses').then((m) => m.Licenses),
    data: {
      description: 'The open-source software and fonts used by SQLGameLab, with their licenses.',
    },
  },
  {
    // The build saves this page as 404.html, which hosting serves for unknown addresses.
    path: 'not-found',
    title: 'Page not found',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
    data: { noindex: true },
  },
  {
    path: '**',
    title: 'Page not found',
    data: { noindex: true },
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
  },
];
