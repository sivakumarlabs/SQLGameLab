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
    title: 'Story mode',
    loadComponent: comingSoon,
    data: {
      heading: 'Story mode',
      description: 'Learn SQL through a detective story. Each chapter unlocks a new SQL concept.',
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
    loadComponent: comingSoon,
    data: {
      heading: 'Schema playground',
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
    loadComponent: comingSoon,
    data: {
      heading: 'About SQLGameLab',
      description:
        'SQLGameLab is a free, open-source way to learn SQL, built with Angular and PostgreSQL.',
    },
  },
  {
    path: '**',
    title: 'Page not found',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
  },
];
