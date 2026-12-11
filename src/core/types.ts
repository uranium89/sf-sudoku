export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export type Digit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type CellValue = Digit | null;

export interface CellPosition {
  readonly row: number;
  readonly col: number;
}

export interface SudokuCell extends CellPosition {
  readonly value: CellValue;
  readonly fixed: boolean;
}

export interface SudokuBoard {
  readonly cells: readonly (readonly SudokuCell[])[];
}

export type PuzzleInput = string | readonly (readonly (number | null)[])[];

export type ConflictScope = 'row' | 'col' | 'box';

export interface PlacementValidation {
  readonly valid: boolean;
  readonly scopes: readonly ConflictScope[];
  readonly conflictsWith: readonly CellPosition[];
}

export interface CellConflict extends CellPosition {
  readonly value: Digit;
  readonly scopes: readonly ConflictScope[];
  readonly conflictsWith: readonly CellPosition[];
}

export interface SolutionStatus {
  readonly solved: boolean;
  readonly emptyCells: number;
  readonly conflicts: readonly CellConflict[];
}

export type SudokuErrorCode =
  | 'INVALID_DIMENSIONS'
  | 'INVALID_CELL_VALUE'
  | 'INVALID_CLUE_CONFLICT'
  | 'OUT_OF_BOUNDS'
  | 'FIXED_CELL_EDIT';

/**
 * Typed error raised when Sudoku board inputs or mutations violate invariants.
 */
export class SudokuValidationError extends Error {
  readonly code: SudokuErrorCode;

  constructor(code: SudokuErrorCode, message: string) {
    super(message);
    this.name = 'SudokuValidationError';
    this.code = code;
  }
}
