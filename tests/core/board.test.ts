import { describe, expect, it } from 'vitest';
import {
  canEditCell,
  clearCell,
  createBoard,
  getCell,
  hasPlayerProgress,
  resetBoard,
  setCellValue,
  SudokuValidationError,
} from '../../src/core/index.js';

const VALID_PUZZLE_STRING =
  '530070000' +
  '600195000' +
  '098000060' +
  '800060003' +
  '400803001' +
  '700020006' +
  '060000280' +
  '000419005' +
  '000080079';

const VALID_PUZZLE_GRID: (number | null)[][] = [
  [5, 3, null, null, 7, null, null, null, null],
  [6, null, null, 1, 9, 5, null, null, null],
  [null, 9, 8, null, null, null, null, 6, null],
  [8, null, null, null, 6, null, null, null, 3],
  [4, null, null, 8, null, 3, null, null, 1],
  [7, null, null, null, 2, null, null, null, 6],
  [null, 6, null, null, null, null, 2, 8, null],
  [null, null, null, 4, 1, 9, null, null, 5],
  [null, null, null, null, 8, null, null, 7, 9],
];

describe('Sudoku board model', () => {
  it('creates a 9x9 board from a valid 81-char string and distinguishes clues from empty cells', () => {
    const board = createBoard(VALID_PUZZLE_STRING);

    expect(board.cells).toHaveLength(9);
    expect(board.cells[0]).toHaveLength(9);

    const clueCell = getCell(board, 0, 0);
    expect(clueCell).toEqual({ row: 0, col: 0, value: 5, fixed: true });
    expect(canEditCell(board, 0, 0)).toBe(false);

    const editableCell = getCell(board, 0, 2);
    expect(editableCell).toEqual({ row: 0, col: 2, value: null, fixed: false });
    expect(canEditCell(board, 0, 2)).toBe(true);
  });

  it('creates an equivalent board from a 9x9 grid using 0 or null for empty cells', () => {
    const fromGrid = createBoard(VALID_PUZZLE_GRID);
    const fromString = createBoard(VALID_PUZZLE_STRING.replaceAll('0', '.'));

    expect(fromGrid).toEqual(fromString);
  });

  it('allows setting, updating, clearing, and resetting editable cells without mutating the original board', () => {
    const board = createBoard(VALID_PUZZLE_STRING);
    const updated = setCellValue(board, 0, 2, 4);

    expect(getCell(board, 0, 2).value).toBeNull();
    expect(getCell(updated, 0, 2)).toEqual({ row: 0, col: 2, value: 4, fixed: false });

    const cleared = clearCell(updated, 0, 2);
    expect(getCell(cleared, 0, 2).value).toBeNull();

    const multiEdited = setCellValue(setCellValue(board, 0, 2, 4), 0, 3, 6);
    expect(hasPlayerProgress(board)).toBe(false);
    expect(hasPlayerProgress(multiEdited)).toBe(true);

    const reset = resetBoard(multiEdited);
    expect(reset).toEqual(board);
    expect(hasPlayerProgress(reset)).toBe(false);
  });

  it('rejects edits to fixed clues', () => {
    const board = createBoard(VALID_PUZZLE_STRING);

    expect(() => setCellValue(board, 0, 0, 9)).toThrow(SudokuValidationError);
    try {
      setCellValue(board, 0, 0, 9);
    } catch (error) {
      expect(error).toBeInstanceOf(SudokuValidationError);
      expect((error as SudokuValidationError).code).toBe('FIXED_CELL_EDIT');
    }

    expect(() => clearCell(board, 0, 0)).toThrow(SudokuValidationError);
  });

  it('rejects out-of-bounds coordinates and out-of-range cell values', () => {
    const board = createBoard(VALID_PUZZLE_STRING);

    expect(() => getCell(board, -1, 0)).toThrow(SudokuValidationError);
    expect(() => getCell(board, 0, 9)).toThrow(SudokuValidationError);
    expect(() => setCellValue(board, 0, 2, 0 as unknown as 1)).toThrow(SudokuValidationError);
    expect(() => setCellValue(board, 0, 2, 10 as unknown as 1)).toThrow(SudokuValidationError);
    expect(() => setCellValue(board, 0, 2, 1.5 as unknown as 1)).toThrow(SudokuValidationError);
  });

  it('rejects malformed board inputs safely with typed errors', () => {
    // Wrong string length
    expect(() => createBoard('12345')).toThrow(SudokuValidationError);
    // Invalid characters in string
    expect(() => createBoard('x'.repeat(81))).toThrow(SudokuValidationError);
    // Wrong grid dimensions
    expect(() => createBoard([[1, 2, 3]])).toThrow(SudokuValidationError);
    expect(() =>
      createBoard(
        Array.from({ length: 9 }, (_, row) =>
          row === 0 ? [1, 2, 3] : Array.from({ length: 9 }, () => null),
        ),
      ),
    ).toThrow(SudokuValidationError);
    // Out-of-range grid cell values
    const badValueGrid = VALID_PUZZLE_GRID.map((r) => [...r]);
    badValueGrid[0]![2] = 12;
    expect(() => createBoard(badValueGrid)).toThrow(SudokuValidationError);

    const floatGrid = VALID_PUZZLE_GRID.map((r) => [...r]);
    floatGrid[0]![2] = 2.5;
    expect(() => createBoard(floatGrid)).toThrow(SudokuValidationError);

    // Null / non-grid input at runtime boundary
    expect(() => createBoard(null as unknown as string)).toThrow(SudokuValidationError);

    // Conflicting fixed clues in initial puzzle (row, column, and 3x3 box)
    const rowConflict = '55' + VALID_PUZZLE_STRING.slice(2);
    const colConflict = VALID_PUZZLE_STRING.slice(0, 27) + '5' + VALID_PUZZLE_STRING.slice(28);
    // Index 20 is (2, 2): no 5 in row 2 or col 2, but collides with (0, 0)=5 in box (0, 0)
    const boxConflict = VALID_PUZZLE_STRING.slice(0, 20) + '5' + VALID_PUZZLE_STRING.slice(21);

    for (const badPuzzle of [rowConflict, colConflict, boxConflict]) {
      try {
        createBoard(badPuzzle);
        expect.unreachable('Expected conflicting clues to throw');
      } catch (error) {
        expect(error).toBeInstanceOf(SudokuValidationError);
        expect((error as SudokuValidationError).code).toBe('INVALID_CLUE_CONFLICT');
      }
    }

    // Setting same value on editable cell is a safe no-op returning the board unchanged
    const editableBoard = createBoard(VALID_PUZZLE_STRING);
    const withFour = setCellValue(editableBoard, 0, 2, 4);
    expect(setCellValue(withFour, 0, 2, 4)).toBe(withFour);
  });
});
