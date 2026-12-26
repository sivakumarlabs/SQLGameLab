import type { Chapter, Level } from '../core/levels/level';
import { CHAPTER_1 } from './chapter-1';
import { CHAPTER_2 } from './chapter-2';
import { CHAPTER_3 } from './chapter-3';
import { CHAPTER_4 } from './chapter-4';
import { CHAPTER_5 } from './chapter-5';
import { CHAPTER_6 } from './chapter-6';
import { CHAPTER_7 } from './chapter-7';

/** The story, in order. Add a new chapter here and to chapter-1.spec.ts runs it automatically. */
export const CHAPTERS: readonly Chapter[] = [
  CHAPTER_1,
  CHAPTER_2,
  CHAPTER_3,
  CHAPTER_4,
  CHAPTER_5,
  CHAPTER_6,
  CHAPTER_7,
];

/** Every level of the story, in playing order. */
export const STORY_LEVELS: readonly Level[] = CHAPTERS.flatMap((c) => c.levels);

export function findLevel(levelId: string) {
  for (const chapter of CHAPTERS) {
    const index = chapter.levels.findIndex((l) => l.id === levelId);
    if (index >= 0) {
      return { chapter, level: chapter.levels[index]!, index };
    }
  }
  return null;
}

/** The level that comes after this one in the story, across chapters, or null at the end. */
export function nextStoryLevel(levelId: string): Level | null {
  const i = STORY_LEVELS.findIndex((l) => l.id === levelId);
  return i >= 0 ? (STORY_LEVELS[i + 1] ?? null) : null;
}
