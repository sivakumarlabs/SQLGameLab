import type { DatasetId } from '../../content/datasets';
import type { Difficulty, Puzzle } from '../levels/level';

export interface DailyPuzzle extends Puzzle {
  dataset: DatasetId;
  difficulty: Difficulty;
}
