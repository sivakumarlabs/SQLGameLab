/** A task solved by writing one query. Content lives in src/app/content/. */
export interface Puzzle {
  /** Stable id used in URLs and saved progress, e.g. "c1-03". Never change it once released. */
  id: string;
  title: string;
  /** The SQL idea this level teaches, shown as a chip, e.g. "WHERE". */
  concept: string;
  /** Story text or background, a few short sentences. */
  story?: string;
  /** What the learner must produce. */
  task: string;
  /** Pre-filled editor text. */
  starterSql: string;
  /** A correct answer. The expected result is computed by running it. */
  solutionSql: string;
  /** True when row order matters (the task asks for ORDER BY). */
  ordered?: boolean;
  /** Shown one at a time, from gentle nudge to near-answer. */
  hints: string[];
  /** Shown after solving: why it works, in one or two sentences. */
  takeaway: string;
}

/** A story puzzle: always has a story. */
export interface Level extends Puzzle {
  story: string;
}

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Chapter {
  id: string;
  title: string;
  /** One-paragraph setup for the chapter. */
  intro: string;
  /** SQL that creates and fills the chapter's tables. */
  seedSql: string;
  levels: Level[];
}

/** How one run went: Postgres refused it, the rows were wrong, or it solved the puzzle. */
export type RunVerdict = 'error' | 'wrong' | 'right';
