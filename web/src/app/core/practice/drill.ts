import type { Difficulty, Puzzle } from '../levels/level';

export type TopicId =
  'filter' | 'sort' | 'aggregate' | 'group' | 'join' | 'subquery' | 'values' | 'window';

export interface Topic {
  id: TopicId;
  title: string;
  /** The SQL keywords this topic drills. */
  keywords: string;
  /** The topic page's address under /practice/. In URLs and the sitemap: never change one. */
  slug: string;
  /** The topic page's heading and title, written the way people search for it. */
  pageTitle: string;
  /** The topic page's meta description. */
  description: string;
  /** A short paragraph at the top of the topic page. */
  intro: string;
}

/** A short standalone exercise. Every drill runs on the market dataset. */
export interface Drill extends Puzzle {
  topic: TopicId;
  difficulty: Difficulty;
}
