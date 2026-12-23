import type { Cell } from '../sql/sql-types';

/** A small table printed next to a question. The tests load it into real PostgreSQL. */
export interface QuizTable {
  name: string;
  /** Column definitions, e.g. "id integer". The type is used by the tests only. */
  columns: string[];
  rows: Cell[][];
}

interface QuestionBase {
  /** Stable id, unique across all quizzes. */
  id: string;
  prompt: string;
  tables?: QuizTable[];
  /** Shown after answering, right or wrong. */
  explanation: string;
}

export interface ChoiceQuestion extends QuestionBase {
  kind: 'choice';
  sql?: string;
  /** The first option is the right one; the page shuffles them. */
  options: string[];
}

/** "What does this query return?" Each option is a list of rows. */
export interface PredictQuestion extends QuestionBase {
  kind: 'predict';
  tables: QuizTable[];
  sql: string;
  /** The first option is the right one; the page shuffles them. */
  options: Cell[][][];
}

/** Put the clauses in order. */
export interface OrderQuestion extends QuestionBase {
  kind: 'order';
  tables: QuizTable[];
  /** The parts in the right order; the page shuffles them. */
  parts: string[];
}

/** Click the line with the mistake. */
export interface BugQuestion extends QuestionBase {
  kind: 'bug';
  tables: QuizTable[];
  lines: string[];
  /** Index of the wrong line. */
  bugLine: number;
  /** The corrected line, shown after answering. */
  fixedLine: string;
}

export type Question = ChoiceQuestion | PredictQuestion | OrderQuestion | BugQuestion;

export interface Quiz {
  /** Used in the URL and in saved scores. */
  id: string;
  title: string;
  about: string;
  questions: Question[];
}

/** Fisher-Yates shuffle of the numbers 0 to length - 1. */
export function shuffledIndexes(length: number, random: () => number = Math.random): number[] {
  const order = Array.from({ length }, (_, i) => i);
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}
