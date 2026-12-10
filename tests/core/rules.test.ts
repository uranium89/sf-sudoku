import { describe, expect, it } from 'vitest';
import {
  createBoard,
  getBoardConflicts,
  getCellConflicts,
  isSolved,
  isValidPlacement,
  setCellValue,
  STARTER_PUZZLES,
  SudokuValidationError,
  validatePlacement,
  validateSolution,
} from '../../src/core/index.js';

const PUZZLE =
  '530070000' +
  '600195000' +
  '098000060' +
  '800060003' +
  '400803001' +
  '700020006' +
  '060000280' +
  '000419005' +
  '000080079';

const SOLUTION =
  '534678912' +
  '672195348' +
  '198342567' +
  '859761423' +
  '426853791' +
  '713924856' +
  '961537284' +
  '287419635' +
  '345286179';

function applySolution(puzzleStr: string, solutionStr: string) {
  let board = createBoard(puzzleStr);
  for (let i = 0; i < 81; i++) {
    const row = Math.floor(i / 9);
    const col = i % 9;
    if (puzzleStr[i] === '0') {
      const digit = Number(solutionStr[i]) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
      board = setCellValue(board, row, col, digit);
    }
  }
  return board;
}

describe('Sudoku rules and solution validation', () => {
  it('validates placements against row, column, and 3x3 box rules', () => {
    const board = createBoard(PUZZLE);

    // (0, 2) can legally take 4 (solution digit)
    expect(isValidPlacement(board, 0, 2, 4)).toBe(true);
    expect(validatePlacement(board, 0, 2, 4)).toEqual({
      valid: true,
      scopes: [],
      conflictsWith: [],
    });

    // (0, 2) conflicts with 3 in row & box, 8 in col & box, 7 in row
    const conflict3 = validatePlacement(board, 0, 2, 3);
    expect(conflict3.valid).toBe(false);
    expect(conflict3.scopes).toEqual(['row', 'box']);
    expect(conflict3.conflictsWith).toContainEqual({ row: 0, col: 1 });

    // (0, 2) placing 8 conflicts with (2, 2) in both col and box
    const conflict8 = validatePlacement(board, 0, 2, 8);
    expect(conflict8.valid).toBe(false);
    expect(conflict8.scopes).toEqual(['col', 'box']);
    expect(conflict8.conflictsWith).toContainEqual({ row: 2, col: 2 });

    // (0, 2) placing 7 conflicts with (0, 4) in row only
    const conflict7 = validatePlacement(board, 0, 2, 7);
    expect(conflict7.valid).toBe(false);
    expect(conflict7.scopes).toEqual(['row']);
    expect(conflict7.conflictsWith).toEqual([{ row: 0, col: 4 }]);
  });

  it('reports cell and board conflicts without altering unrelated cells', () => {
    let board = createBoard(PUZZLE);
    board = setCellValue(board, 0, 2, 5); // conflicts with clue (0, 0) = 5 in row & box

    const cellConflicts = getCellConflicts(board, 0, 2);
    expect(cellConflicts).toEqual({
      row: 0,
      col: 2,
      value: 5,
      scopes: ['row', 'box'],
      conflictsWith: [{ row: 0, col: 0 }],
    });

    const allConflicts = getBoardConflicts(board);
    expect(allConflicts).toHaveLength(2); // (0,2) and (0,0) both participate in the conflict
  });

  it('detects a valid completed solution', () => {
    const solvedBoard = applySolution(PUZZLE, SOLUTION);

    expect(isSolved(solvedBoard)).toBe(true);
    expect(validateSolution(solvedBoard)).toEqual({
      solved: true,
      emptyCells: 0,
      conflicts: [],
    });
  });

  it('does not mark an incomplete board as solved', () => {
    const board = createBoard(PUZZLE);
    expect(isSolved(board)).toBe(false);

    const status = validateSolution(board);
    expect(status.solved).toBe(false);
    expect(status.emptyCells).toBeGreaterThan(0);
    expect(status.conflicts).toEqual([]);
  });

  it('does not mark a filled-but-invalid board as solved', () => {
    let board = applySolution(PUZZLE, SOLUTION);
    // Swap an editable cell (0, 2) from 4 to 6 to create a conflict while staying full
    board = setCellValue(board, 0, 2, 6);

    expect(isSolved(board)).toBe(false);
    const status = validateSolution(board);
    expect(status.solved).toBe(false);
    expect(status.emptyCells).toBe(0);
    expect(status.conflicts.length).toBeGreaterThan(0);
  });

  it('treats clearing or replacing a conflicting value as resolving the conflict', () => {
    let board = createBoard(PUZZLE);
    board = setCellValue(board, 0, 2, 5);
    expect(getBoardConflicts(board).length).toBeGreaterThan(0);

    board = setCellValue(board, 0, 2, 4);
    expect(getBoardConflicts(board)).toEqual([]);
  });

  it('rejects a solved board that does not match the original puzzle clues', () => {
    const otherValidSolution =
      '123456789' +
      '456789123' +
      '789123456' +
      '234567891' +
      '567891234' +
      '891234567' +
      '345678912' +
      '678912345' +
      '912345678';
    const otherBoard = createBoard(otherValidSolution);

    expect(isSolved(otherBoard)).toBe(true);
    expect(isSolved(otherBoard, PUZZLE)).toBe(false);
  });

  it('validates invalid placement digits and verifies all starter puzzles with their solutions', () => {
    const board = createBoard(PUZZLE);
    expect(() => validatePlacement(board, 0, 2, 0 as unknown as 1)).toThrow(SudokuValidationError);

    for (const def of STARTER_PUZZLES) {
      const solved = applySolution(def.puzzle, def.solution);
      expect(isSolved(solved, def.puzzle)).toBe(true);
    }
  });
});
