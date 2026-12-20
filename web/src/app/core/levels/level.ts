/** One playable puzzle. Content lives in src/app/content/. */
export interface Level {
  /** Stable id used in URLs and saved progress, e.g. "c1-03". Never change it once released. */
  id: string;
  title: string;
  /** The SQL idea this level teaches, shown as a chip, e.g. "WHERE". */
  concept: string;
  /** Story text, a few short sentences. */
  story: string;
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

export interface Chapter {
  id: string;
  title: string;
  /** One-paragraph setup for the chapter. */
  intro: string;
  /** SQL that creates and fills the chapter's tables. */
  seedSql: string;
  levels: Level[];
}
