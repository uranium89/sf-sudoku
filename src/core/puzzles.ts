import type { Difficulty } from './types.js';

export interface SudokuPuzzleDefinition {
  readonly id: string;
  readonly title: string;
  readonly difficulty: Difficulty;
  readonly puzzle: string;
  readonly solution: string;
}

export const STARTER_PUZZLES: readonly SudokuPuzzleDefinition[] = [
  {
    id: 'classic-1',
    title: 'Classic #1',
    difficulty: 'medium',
    puzzle:
      '530070000' +
      '600195000' +
      '098000060' +
      '800060003' +
      '400803001' +
      '700020006' +
      '060000280' +
      '000419005' +
      '000080079',
    solution:
      '534678912' +
      '672195348' +
      '198342567' +
      '859761423' +
      '426853791' +
      '713924856' +
      '961537284' +
      '287419635' +
      '345286179',
  },
];

export const DEFAULT_PUZZLE: SudokuPuzzleDefinition = STARTER_PUZZLES[0]!;
