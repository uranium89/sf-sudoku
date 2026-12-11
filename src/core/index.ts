export {
  SUDOKU_BOX_SIZE,
  SUDOKU_SIZE,
  assertValidCoordinates,
  canEditCell,
  clearCell,
  createBoard,
  getCell,
  hasPlayerProgress,
  isValidDigit,
  resetBoard,
  setCellValue,
} from './board.js';

export {
  getBoardConflicts,
  getCellConflicts,
  isSolved,
  isValidPlacement,
  validatePlacement,
  validateSolution,
} from './rules.js';

export {
  DEFAULT_PUZZLE,
  DIFFICULTY_CLUE_RANGES,
  getPuzzlesByDifficulty,
  pickPuzzle,
  STARTER_PUZZLES,
  type ClueRange,
  type PickPuzzleOptions,
  type SudokuPuzzleDefinition,
} from './puzzles.js';

export {
  DIFFICULTIES,
  SudokuValidationError,
  type CellConflict,
  type CellPosition,
  type CellValue,
  type ConflictScope,
  type Difficulty,
  type Digit,
  type PlacementValidation,
  type PuzzleInput,
  type SolutionStatus,
  type SudokuBoard,
  type SudokuCell,
  type SudokuErrorCode,
} from './types.js';
