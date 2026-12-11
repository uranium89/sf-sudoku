import {
  CellValue,
  Digit,
  PuzzleInput,
  SudokuBoard,
  SudokuCell,
  SudokuValidationError,
} from './types.js';

export const SUDOKU_SIZE = 9;
export const SUDOKU_BOX_SIZE = 3;

/**
 * Type guard checking whether an arbitrary number is a valid Sudoku digit (1..9).
 */
export function isValidDigit(value: unknown): value is Digit {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 9;
}

/**
 * Validates that row and column indices fall inside the 9x9 grid.
 */
export function assertValidCoordinates(row: number, col: number): void {
  if (
    !Number.isInteger(row) ||
    !Number.isInteger(col) ||
    row < 0 ||
    row >= SUDOKU_SIZE ||
    col < 0 ||
    col >= SUDOKU_SIZE
  ) {
    throw new SudokuValidationError(
      'OUT_OF_BOUNDS',
      `Cell coordinates (${String(row)}, ${String(col)}) must be integers between 0 and 8.`,
    );
  }
}

function parseCellToken(raw: number | null | undefined): CellValue {
  if (raw === null || raw === 0) {
    return null;
  }
  if (isValidDigit(raw)) {
    return raw;
  }
  throw new SudokuValidationError(
    'INVALID_CELL_VALUE',
    `Invalid cell value "${String(raw)}". Expected null, 0, or an integer from 1 to 9.`,
  );
}

function parsePuzzleString(input: string): CellValue[][] {
  if (input.length !== SUDOKU_SIZE * SUDOKU_SIZE) {
    throw new SudokuValidationError(
      'INVALID_DIMENSIONS',
      `Expected an 81-character puzzle string, received length ${input.length}.`,
    );
  }

  const grid: CellValue[][] = [];
  for (let row = 0; row < SUDOKU_SIZE; row++) {
    const rowValues: CellValue[] = [];
    for (let col = 0; col < SUDOKU_SIZE; col++) {
      const ch = input[row * SUDOKU_SIZE + col];
      if (ch === '.' || ch === '0') {
        rowValues.push(null);
      } else if (ch !== undefined && ch >= '1' && ch <= '9') {
        rowValues.push(Number(ch) as Digit);
      } else {
        throw new SudokuValidationError(
          'INVALID_CELL_VALUE',
          `Invalid character "${String(ch)}" at index ${row * SUDOKU_SIZE + col}.`,
        );
      }
    }
    grid.push(rowValues);
  }
  return grid;
}

function parsePuzzleGrid(input: readonly (readonly (number | null)[])[]): CellValue[][] {
  if (!Array.isArray(input) || input.length !== SUDOKU_SIZE) {
    throw new SudokuValidationError(
      'INVALID_DIMENSIONS',
      `Expected a 9x9 grid, received ${Array.isArray(input) ? input.length : typeof input} rows.`,
    );
  }

  return input.map((rowValues, rowIdx) => {
    if (!Array.isArray(rowValues) || rowValues.length !== SUDOKU_SIZE) {
      throw new SudokuValidationError(
        'INVALID_DIMENSIONS',
        `Row ${rowIdx} must contain exactly ${SUDOKU_SIZE} cells.`,
      );
    }
    return rowValues.map((cell) => parseCellToken(cell));
  });
}

function assertNoInitialClueConflicts(cells: readonly (readonly SudokuCell[])[]): void {
  for (let row = 0; row < SUDOKU_SIZE; row++) {
    const seen = new Set<Digit>();
    for (let col = 0; col < SUDOKU_SIZE; col++) {
      const val = cells[row]![col]!.value;
      if (val !== null) {
        if (seen.has(val)) {
          throw new SudokuValidationError(
            'INVALID_CLUE_CONFLICT',
            `Duplicate clue ${val} in row ${row}.`,
          );
        }
        seen.add(val);
      }
    }
  }

  for (let col = 0; col < SUDOKU_SIZE; col++) {
    const seen = new Set<Digit>();
    for (let row = 0; row < SUDOKU_SIZE; row++) {
      const val = cells[row]![col]!.value;
      if (val !== null) {
        if (seen.has(val)) {
          throw new SudokuValidationError(
            'INVALID_CLUE_CONFLICT',
            `Duplicate clue ${val} in column ${col}.`,
          );
        }
        seen.add(val);
      }
    }
  }

  for (let boxRow = 0; boxRow < SUDOKU_BOX_SIZE; boxRow++) {
    for (let boxCol = 0; boxCol < SUDOKU_BOX_SIZE; boxCol++) {
      const seen = new Set<Digit>();
      for (let r = 0; r < SUDOKU_BOX_SIZE; r++) {
        for (let c = 0; c < SUDOKU_BOX_SIZE; c++) {
          const val = cells[boxRow * SUDOKU_BOX_SIZE + r]![boxCol * SUDOKU_BOX_SIZE + c]!.value;
          if (val !== null) {
            if (seen.has(val)) {
              throw new SudokuValidationError(
                'INVALID_CLUE_CONFLICT',
                `Duplicate clue ${val} in box (${boxRow}, ${boxCol}).`,
              );
            }
            seen.add(val);
          }
        }
      }
    }
  }
}

/**
 * Builds an immutable 9x9 SudokuBoard from an 81-character string or 9x9 grid.
 * Throws SudokuValidationError on malformed dimensions, invalid values, or conflicting clues.
 */
export function createBoard(input: PuzzleInput): SudokuBoard {
  let normalized: CellValue[][];
  if (typeof input === 'string') {
    normalized = parsePuzzleString(input);
  } else if (Array.isArray(input)) {
    normalized = parsePuzzleGrid(input);
  } else {
    throw new SudokuValidationError(
      'INVALID_DIMENSIONS',
      'Puzzle input must be an 81-character string or a 9x9 array.',
    );
  }

  const cells: SudokuCell[][] = normalized.map((rowValues, row) =>
    rowValues.map((value, col) => ({
      row,
      col,
      value,
      fixed: value !== null,
    })),
  );

  assertNoInitialClueConflicts(cells);
  return { cells };
}

/**
 * Reads a single cell at (row, col).
 */
export function getCell(board: SudokuBoard, row: number, col: number): SudokuCell {
  assertValidCoordinates(row, col);
  return board.cells[row]![col]!;
}

/**
 * Returns true if the target cell is editable (not a fixed clue).
 */
export function canEditCell(board: SudokuBoard, row: number, col: number): boolean {
  return !getCell(board, row, col).fixed;
}

/**
 * Returns a new board with (row, col) updated to `value`, preserving all other cells.
 * Rejects fixed-cell edits, invalid coordinates, and out-of-range values.
 */
export function setCellValue(
  board: SudokuBoard,
  row: number,
  col: number,
  value: CellValue,
): SudokuBoard {
  assertValidCoordinates(row, col);
  if (value !== null && !isValidDigit(value)) {
    throw new SudokuValidationError(
      'INVALID_CELL_VALUE',
      `Invalid cell value "${String(value)}". Expected null or an integer from 1 to 9.`,
    );
  }

  const target = getCell(board, row, col);
  if (target.fixed) {
    throw new SudokuValidationError(
      'FIXED_CELL_EDIT',
      `Cannot modify fixed clue at (${row}, ${col}).`,
    );
  }

  if (target.value === value) {
    return board;
  }

  const cells = board.cells.map((rowCells, r) =>
    r !== row
      ? rowCells
      : rowCells.map((cell, c) => (c !== col ? cell : { ...cell, value })),
  );

  return { cells };
}

/**
 * Clears an editable cell at (row, col) back to null.
 */
export function clearCell(board: SudokuBoard, row: number, col: number): SudokuBoard {
  return setCellValue(board, row, col, null);
}

/**
 * Resets all player-entered cells to null while keeping fixed clues intact.
 */
export function resetBoard(board: SudokuBoard): SudokuBoard {
  const cells = board.cells.map((rowCells) =>
    rowCells.map((cell) => (cell.fixed || cell.value === null ? cell : { ...cell, value: null })),
  );
  return { cells };
}

/**
 * Returns true if at least one editable cell currently contains a player-entered digit.
 */
export function hasPlayerProgress(board: SudokuBoard): boolean {
  return board.cells.some((rowCells) => rowCells.some((cell) => !cell.fixed && cell.value !== null));
}
