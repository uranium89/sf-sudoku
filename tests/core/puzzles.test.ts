import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PUZZLE,
  DIFFICULTIES,
  STARTER_PUZZLES,
  type Difficulty,
  type SudokuPuzzleDefinition,
} from '../../src/core/index.js';

describe('Difficulty and puzzle model', () => {
  it('defines easy, medium, and hard difficulty levels', () => {
    const levels: readonly Difficulty[] = DIFFICULTIES;
    expect(levels).toEqual(['easy', 'medium', 'hard']);
  });

  it('tags starter puzzles and default puzzle with a valid difficulty level', () => {
    expect(STARTER_PUZZLES.length).toBeGreaterThan(0);

    for (const puzzleDef of STARTER_PUZZLES) {
      const typedPuzzle: SudokuPuzzleDefinition = puzzleDef;
      expect(DIFFICULTIES).toContain(typedPuzzle.difficulty);
      expect(typedPuzzle.id.length).toBeGreaterThan(0);
      expect(typedPuzzle.title.length).toBeGreaterThan(0);
      expect(typedPuzzle.puzzle).toHaveLength(81);
      expect(typedPuzzle.solution).toHaveLength(81);
    }

    expect(DIFFICULTIES).toContain(DEFAULT_PUZZLE.difficulty);
  });
});
