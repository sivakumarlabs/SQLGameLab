import type { Difficulty, Puzzle } from '../levels/level';

export type TopicId =
  'filter' | 'sort' | 'aggregate' | 'group' | 'join' | 'subquery' | 'values' | 'window';

export interface Topic {
  id: TopicId;
  title: string;
  /** The SQL keywords this topic drills. */
  keywords: string;
}

/** A short standalone exercise. Every drill runs on the market dataset. */
export interface Drill extends Puzzle {
  topic: TopicId;
  difficulty: Difficulty;
}
