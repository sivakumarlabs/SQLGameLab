import { Routes } from '@angular/router';

const comingSoon = () => import('./pages/coming-soon/coming-soon').then((m) => m.ComingSoon);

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
        'Learn SELECT, WHERE, ORDER BY and more by solving a harbor mystery on real PostgreSQL in your browser.',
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
    loadComponent: comingSoon,
    data: {
      heading: 'Practice drills',
      description:
        'Free SQL practice exercises by topic, with row-by-row feedback on every answer.',
    },
  },
  {
    path: 'quiz',
    title: 'SQL quiz',
    loadComponent: comingSoon,
    data: {
      heading: 'Quizzes',
      description:
        'Test your SQL with predict-the-output, spot-the-bug and multiple-choice questions.',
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
    loadComponent: comingSoon,
    data: {
      heading: 'Daily challenge',
      description: 'A new SQL puzzle every day. Solve it and share your result.',
    },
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
    path: '**',
    title: 'Page not found',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
  },
];
