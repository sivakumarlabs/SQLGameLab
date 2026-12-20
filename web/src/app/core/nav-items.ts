/** A top-level area of the app, shown in the header and on the home page. */
export interface NavItem {
  path: string;
  label: string;
  /** What the learner does there, in one line. */
  blurb: string;
  /** False while the area is still being built. */
  ready: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    path: 'play',
    label: 'Story',
    blurb: 'Solve a harbor mystery, one SQL idea per level.',
    ready: true,
  },
  {
    path: 'practice',
    label: 'Practice',
    blurb: 'Short drills by topic with row-by-row feedback.',
    ready: false,
  },
  {
    path: 'quiz',
    label: 'Quiz',
    blurb: 'Predict the output, spot the bug, order the clauses.',
    ready: false,
  },
  {
    path: 'playground',
    label: 'Playground',
    blurb: 'Design tables, draw relationships, query your own schema.',
    ready: false,
  },
  {
    path: 'daily',
    label: 'Daily',
    blurb: 'One new puzzle a day. Share your result.',
    ready: false,
  },
];
