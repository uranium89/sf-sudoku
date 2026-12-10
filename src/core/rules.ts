import {
  assertValidCoordinates,
  createBoard,
  getCell,
  isValidDigit,
  SUDOKU_BOX_SIZE,
  SUDOKU_SIZE,
} from './board.js';
import {
  CellConflict,
  CellPosition,
  ConflictScope,
  Digit,
  PlacementValidation,
  PuzzleInput,
  SolutionStatus,
  SudokuBoard,
  SudokuValidationError,
} from './types.js';

function inspectDigitAgainstPeers(
  board: SudokuBoard,
  row: number,
  col: number,
  digit: Digit,
): PlacementValidation {
  const scopes = new Set<ConflictScope>();
  const seenKeys = new Set<string>();
  const conflictsWith: CellPosition[] = [];

  const recordConflict = (peerRow: number, peerCol: number, scope: ConflictScope): void => {
    if (peerRow === row && peerCol === col) {
      return;
    }
    const peer = board.cells[peerRow]![peerCol]!;
    if (peer.value !== digit) {
      return;
    }
    scopes.add(scope);
    const key = `${peerRow},${peerCol}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      conflictsWith.push({ row: peerRow, col: peerCol });
    }
  };

  for (let c = 0; c < SUDOKU_SIZE; c++) {
    recordConflict(row, c, 'row');
  }

  for (let r = 0; r < SUDOKU_SIZE; r++) {
    recordConflict(r, col, 'col');
  }

  const boxStartRow = Math.floor(row / SUDOKU_BOX_SIZE) * SUDOKU_BOX_SIZE;
  const boxStartCol = Math.floor(col / SUDOKU_BOX_SIZE) * SUDOKU_BOX_SIZE;
  for (let r = boxStartRow; r < boxStartRow + SUDOKU_BOX_SIZE; r++) {
    for (let c = boxStartCol; c < boxStartCol + SUDOKU_BOX_SIZE; c++) {
      recordConflict(r, c, 'box');
    }
  }

  const orderedScopes: ConflictScope[] = (['row', 'col', 'box'] as const).filter((scope) =>
    scopes.has(scope),
  );

  return {
    valid: orderedScopes.length === 0,
    scopes: orderedScopes,
    conflictsWith,
  };
}

/**
 * Checks whether placing `value` at `(row, col)` obeys row, column, and 3x3 box rules.
 */
export function validatePlacement(
  board: SudokuBoard,
  row: number,
  col: number,
  value: Digit,
): PlacementValidation {
  assertValidCoordinates(row, col);
  if (!isValidDigit(value)) {
    throw new SudokuValidationError(
      'INVALID_CELL_VALUE',
      `Placement value "${String(value)}" must be an integer between 1 and 9.`,
    );
  }
  return inspectDigitAgainstPeers(board, row, col, value);
}

/**
 * Convenience boolean wrapper around `validatePlacement`.
 */
export function isValidPlacement(
  board: SudokuBoard,
  row: number,
  col: number,
  value: Digit,
): boolean {
  return validatePlacement(board, row, col, value).valid;
}

/**
 * Returns conflict details for the cell at `(row, col)`, or null if empty or conflict-free.
 */
export function getCellConflicts(
  board: SudokuBoard,
  row: number,
  col: number,
): CellConflict | null {
  const cell = getCell(board, row, col);
  if (cell.value === null) {
    return null;
  }

  const check = inspectDigitAgainstPeers(board, row, col, cell.value);
  if (check.valid) {
    return null;
  }

  return {
    row,
    col,
    value: cell.value,
    scopes: check.scopes,
    conflictsWith: check.conflictsWith,
  };
}

/**
 * Returns every conflicting cell across the entire 9x9 board.
 */
export function getBoardConflicts(board: SudokuBoard): CellConflict[] {
  const conflicts: CellConflict[] = [];
  for (let row = 0; row < SUDOKU_SIZE; row++) {
    for (let col = 0; col < SUDOKU_SIZE; col++) {
      const conflict = getCellConflicts(board, row, col);
      if (conflict !== null) {
        conflicts.push(conflict);
      }
    }
  }
  return conflicts;
}

/**
 * Summarizes whether the board is completely and validly solved.
 * When `puzzle` is provided, also verifies that all original fixed clues match.
 */
export function validateSolution(board: SudokuBoard, puzzle?: PuzzleInput): SolutionStatus {
  let emptyCells = 0;
  let matchesClues = true;
  const baseline = puzzle !== undefined ? createBoard(puzzle) : null;

  for (let row = 0; row < SUDOKU_SIZE; row++) {
    for (let col = 0; col < SUDOKU_SIZE; col++) {
      const cell = board.cells[row]![col]!;
      if (cell.value === null) {
        emptyCells++;
      }
      if (baseline !== null) {
        const clue = baseline.cells[row]![col]!;
        if (clue.fixed && cell.value !== clue.value) {
          matchesClues = false;
        }
      }
    }
  }

  const conflicts = getBoardConflicts(board);
  return {
    solved: emptyCells === 0 && conflicts.length === 0 && matchesClues,
    emptyCells,
    conflicts,
  };
}

/**
 * Returns true only when all 81 cells contain digits 1..9 with zero rule conflicts
 * (and matching all fixed clues when `puzzle` is provided).
 */
export function isSolved(board: SudokuBoard, puzzle?: PuzzleInput): boolean {
  return validateSolution(board, puzzle).solved;
}
