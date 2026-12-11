import { describe, expect, it } from 'vitest';
import {
  createBoard,
  DEFAULT_PUZZLE,
  DIFFICULTIES,
  DIFFICULTY_CLUE_RANGES,
  getPuzzlesByDifficulty,
  isSolved,
  pickPuzzle,
  STARTER_PUZZLES,
  SUDOKU_BOX_SIZE,
  SUDOKU_SIZE,
  type Difficulty,
  type SudokuPuzzleDefinition,
} from '../../src/core/index.js';

function countClues(puzzle: string): number {
  let clues = 0;
  for (const ch of puzzle) {
    if (ch >= '1' && ch <= '9') {
      clues++;
    }
  }
  return clues;
}

function solveAndCount(puzzle: string, limit = 2): { count: number; firstSolution: string | null } {
  const grid = Array.from(puzzle, (ch) => (ch >= '1' && ch <= '9' ? Number(ch) : 0));
  let count = 0;
  let firstSolution: string | null = null;

  const isSafe = (row: number, col: number, digit: number): boolean => {
    for (let i = 0; i < SUDOKU_SIZE; i++) {
      if (grid[row * SUDOKU_SIZE + i] === digit || grid[i * SUDOKU_SIZE + col] === digit) {
        return false;
      }
    }
    const boxRow = Math.floor(row / SUDOKU_BOX_SIZE) * SUDOKU_BOX_SIZE;
    const boxCol = Math.floor(col / SUDOKU_BOX_SIZE) * SUDOKU_BOX_SIZE;
    for (let dr = 0; dr < SUDOKU_BOX_SIZE; dr++) {
      for (let dc = 0; dc < SUDOKU_BOX_SIZE; dc++) {
        if (grid[(boxRow + dr) * SUDOKU_SIZE + (boxCol + dc)] === digit) {
          return false;
        }
      }
    }
    return true;
  };

  const search = (): void => {
    if (count >= limit) {
      return;
    }

    let bestPos = -1;
    let bestCandidates: number[] = [];

    for (let pos = 0; pos < grid.length; pos++) {
      if (grid[pos] !== 0) {
        continue;
      }
      const row = Math.floor(pos / SUDOKU_SIZE);
      const col = pos % SUDOKU_SIZE;
      const candidates: number[] = [];
      for (let digit = 1; digit <= SUDOKU_SIZE; digit++) {
        if (isSafe(row, col, digit)) {
          candidates.push(digit);
        }
      }
      if (candidates.length === 0) {
        return;
      }
      if (bestPos === -1 || candidates.length < bestCandidates.length) {
        bestPos = pos;
        bestCandidates = candidates;
        if (candidates.length === 1) {
          break;
        }
      }
    }

    if (bestPos === -1) {
      count++;
      if (firstSolution === null) {
        firstSolution = grid.join('');
      }
      return;
    }

    for (const digit of bestCandidates) {
      grid[bestPos] = digit;
      search();
      grid[bestPos] = 0;
      if (count >= limit) {
        return;
      }
    }
  };

  search();
  return { count, firstSolution };
}

describe('Difficulty and puzzle pack', () => {
  it('defines easy, medium, and hard difficulty levels', () => {
    const levels: readonly Difficulty[] = DIFFICULTIES;
    expect(levels).toEqual(['easy', 'medium', 'hard']);
  });

  it('contains at least three curated puzzles for every difficulty level', () => {
    const counts: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0 };
    const ids = new Set<string>();
    const titles = new Set<string>();

    for (const puzzleDef of STARTER_PUZZLES) {
      const typedPuzzle: SudokuPuzzleDefinition = puzzleDef;
      expect(DIFFICULTIES).toContain(typedPuzzle.difficulty);
      expect(typedPuzzle.id.length).toBeGreaterThan(0);
      expect(typedPuzzle.title.length).toBeGreaterThan(0);
      expect(ids.has(typedPuzzle.id)).toBe(false);
      expect(titles.has(typedPuzzle.title)).toBe(false);

      ids.add(typedPuzzle.id);
      titles.add(typedPuzzle.title);
      counts[typedPuzzle.difficulty]++;
    }

    for (const level of DIFFICULTIES) {
      expect(counts[level]).toBeGreaterThanOrEqual(3);
    }

    expect(DIFFICULTIES).toContain(DEFAULT_PUZZLE.difficulty);
  });

  it('ensures every curated puzzle has a unique valid solution and level-appropriate clue count', () => {
    for (const puzzleDef of STARTER_PUZZLES) {
      expect(puzzleDef.puzzle).toHaveLength(81);
      expect(puzzleDef.solution).toHaveLength(81);

      const clues = countClues(puzzleDef.puzzle);
      const range = DIFFICULTY_CLUE_RANGES[puzzleDef.difficulty];
      expect(clues).toBeGreaterThanOrEqual(range.min);
      expect(clues).toBeLessThanOrEqual(range.max);

      const { count, firstSolution } = solveAndCount(puzzleDef.puzzle, 2);
      expect(count).toBe(1);
      expect(firstSolution).toBe(puzzleDef.solution);

      const solvedBoard = createBoard(puzzleDef.solution);
      expect(isSolved(solvedBoard, puzzleDef.puzzle)).toBe(true);
    }
  });
});

describe('pickPuzzle', () => {
  it('only returns puzzles matching the requested difficulty level', () => {
    for (const level of DIFFICULTIES) {
      const expectedIds = new Set(getPuzzlesByDifficulty(level).map((puzzle) => puzzle.id));
      expect(expectedIds.size).toBeGreaterThanOrEqual(3);

      for (let i = 0; i < 6; i++) {
        const picked = pickPuzzle(level);
        expect(picked.difficulty).toBe(level);
        expect(expectedIds.has(picked.id)).toBe(true);
      }
    }
  });

  it('avoids repeating the immediately previous puzzle when alternatives exist', () => {
    for (const level of DIFFICULTIES) {
      const first = pickPuzzle(level, { random: () => 0 });
      const second = pickPuzzle(level, { random: () => 0 });
      const third = pickPuzzle(level, { previousId: second.id, random: () => 0 });

      expect(first.difficulty).toBe(level);
      expect(second.difficulty).toBe(level);
      expect(third.difficulty).toBe(level);
      expect(second.id).not.toBe(first.id);
      expect(third.id).not.toBe(second.id);
    }
  });

  it('falls back to the sole matching puzzle when no alternatives exist and throws if none match', () => {
    const singleEasy = getPuzzlesByDifficulty('easy')[0]!;
    const picked = pickPuzzle('easy', {
      previousId: singleEasy.id,
      puzzles: [singleEasy],
    });
    expect(picked.id).toBe(singleEasy.id);

    expect(() => pickPuzzle('hard', { puzzles: [singleEasy] })).toThrow(/No puzzles available/i);
  });

  it('supports custom puzzle pools without mutating default history and handles boundary rng values', () => {
    const easyPuzzles = getPuzzlesByDifficulty('easy');
    const first = pickPuzzle('easy', { puzzles: easyPuzzles, random: () => 0 });
    const last = pickPuzzle('easy', { puzzles: easyPuzzles, random: () => 1 });
    const clampedLow = pickPuzzle('easy', { puzzles: easyPuzzles, random: () => -0.5 });

    expect(first.id).toBe(easyPuzzles[0]!.id);
    expect(last.id).toBe(easyPuzzles[easyPuzzles.length - 1]!.id);
    expect(clampedLow.id).toBe(easyPuzzles[0]!.id);

    const duplicatePool = [easyPuzzles[0]!, easyPuzzles[0]!];
    const fallback = pickPuzzle('easy', {
      puzzles: duplicatePool,
      previousId: easyPuzzles[0]!.id,
    });
    expect(fallback.id).toBe(easyPuzzles[0]!.id);
  });
});
