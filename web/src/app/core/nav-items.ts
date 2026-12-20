/** A top-level area of the app, shown in the header and on the home page. */
export interface NavItem {
  path: string;
  label: string;
  /** One line shown on the home page tile. */
  blurb: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    path: 'play',
    label: 'Story',
    blurb: 'Solve a mystery chapter by chapter, one SQL concept at a time.',
  },
  {
    path: 'practice',
    label: 'Practice',
    blurb: 'Short drills by topic with instant, row-by-row feedback.',
  },
  {
    path: 'quiz',
    label: 'Quiz',
    blurb: 'Predict the output, spot the bug, order the clauses.',
  },
  {
    path: 'playground',
    label: 'Playground',
    blurb: 'Design tables, draw relationships and query your own schema.',
  },
  {
    path: 'daily',
    label: 'Daily',
    blurb: 'One new puzzle every day. Share your result.',
  },
];
