import {
  clearCell,
  createBoard,
  DEFAULT_PUZZLE,
  DIFFICULTIES,
  Difficulty,
  Digit,
  resetBoard,
  setCellValue,
  SUDOKU_BOX_SIZE,
  SUDOKU_SIZE,
  SudokuBoard,
  SudokuPuzzleDefinition,
  validateSolution,
} from '../core/index.js';

interface Position {
  row: number;
  col: number;
}

type StatusState = 'playing' | 'conflict' | 'locked' | 'complete';

const DIFFICULTY_LABELS: Readonly<Record<Difficulty, string>> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

function getBoxIndex(row: number, col: number): number {
  return Math.floor(row / SUDOKU_BOX_SIZE) * SUDOKU_BOX_SIZE + Math.floor(col / SUDOKU_BOX_SIZE);
}

function isPeerCell(a: Position | null, row: number, col: number): boolean {
  if (!a || (a.row === row && a.col === col)) {
    return false;
  }
  return (
    a.row === row ||
    a.col === col ||
    getBoxIndex(a.row, a.col) === getBoxIndex(row, col)
  );
}

/**
 * Mounts the interactive Sudoku board, validation feedback, and completion UI into `container`.
 */
export function mountApp(
  container: HTMLElement,
  puzzleDef: SudokuPuzzleDefinition = DEFAULT_PUZZLE,
): void {
  container.replaceChildren();

  let board: SudokuBoard = createBoard(puzzleDef.puzzle);
  let currentLevel: Difficulty = puzzleDef.difficulty;
  let selected: Position | null = { row: 0, col: 0 };
  let lockedFeedback: string | null = null;

  const shell = document.createElement('main');
  shell.className = 'sudoku-app';
  shell.dataset.testid = 'app-shell';

  const header = document.createElement('header');
  header.className = 'sudoku-header';

  const titleGroup = document.createElement('div');
  titleGroup.className = 'sudoku-title-group';

  const title = document.createElement('h1');
  title.className = 'sudoku-title';
  title.textContent = 'Sudoku';

  const subtitle = document.createElement('p');
  subtitle.className = 'sudoku-subtitle';
  subtitle.textContent = puzzleDef.title;

  titleGroup.append(title, subtitle);

  const levelSelector = document.createElement('div');
  levelSelector.className = 'difficulty-selector';
  levelSelector.dataset.testid = 'difficulty-selector';
  levelSelector.setAttribute('role', 'group');
  levelSelector.setAttribute('aria-label', 'Difficulty level');

  const levelButtons = new Map<Difficulty, HTMLButtonElement>();

  const syncLevelSelector = (): void => {
    levelSelector.dataset.level = currentLevel;
    for (const level of DIFFICULTIES) {
      const btn = levelButtons.get(level);
      if (btn) {
        btn.setAttribute('aria-pressed', String(level === currentLevel));
      }
    }
  };

  DIFFICULTIES.forEach((level, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'difficulty-btn';
    btn.dataset.difficulty = level;
    btn.textContent = DIFFICULTY_LABELS[level];
    btn.addEventListener('click', () => {
      currentLevel = level;
      syncLevelSelector();
    });
    btn.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        const nextLevel = DIFFICULTIES[(index + 1) % DIFFICULTIES.length]!;
        levelButtons.get(nextLevel)?.focus();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        const prevLevel = DIFFICULTIES[(index - 1 + DIFFICULTIES.length) % DIFFICULTIES.length]!;
        levelButtons.get(prevLevel)?.focus();
      }
    });
    levelButtons.set(level, btn);
    levelSelector.append(btn);
  });

  syncLevelSelector();
  header.append(titleGroup, levelSelector);

  const completionBanner = document.createElement('div');
  completionBanner.className = 'sudoku-banner';
  completionBanner.dataset.testid = 'completion-banner';
  completionBanner.setAttribute('role', 'status');
  completionBanner.hidden = true;
  completionBanner.textContent = 'Puzzle complete! Every row, column, and 3×3 box is valid.';

  const workspace = document.createElement('section');
  workspace.className = 'sudoku-workspace';

  const boardPanel = document.createElement('div');
  boardPanel.className = 'sudoku-board-panel';

  const grid = document.createElement('div');
  grid.className = 'sudoku-board';
  grid.setAttribute('role', 'grid');
  grid.setAttribute('aria-label', `${puzzleDef.title} 9 by 9 Sudoku board`);
  grid.dataset.complete = 'false';

  const status = document.createElement('p');
  status.className = 'sudoku-status';
  status.dataset.testid = 'game-status';
  status.dataset.state = 'playing';
  status.setAttribute('aria-live', 'polite');

  const cellButtons: HTMLButtonElement[][] = [];

  const syncGrid = (): void => {
    const solutionStatus = validateSolution(board, puzzleDef.puzzle);
    const conflictKeys = new Set(
      solutionStatus.conflicts.map((conflict) => `${conflict.row},${conflict.col}`),
    );

    for (let row = 0; row < SUDOKU_SIZE; row++) {
      for (let col = 0; col < SUDOKU_SIZE; col++) {
        const cell = board.cells[row]![col]!;
        const button = cellButtons[row]![col]!;
        const isSelected = selected?.row === row && selected?.col === col;
        const isPeer = isPeerCell(selected, row, col);
        const isConflict = conflictKeys.has(`${row},${col}`);

        button.textContent = cell.value === null ? '' : String(cell.value);
        button.dataset.fixed = String(cell.fixed);
        button.dataset.selected = String(isSelected);
        button.dataset.peer = String(isPeer);
        button.dataset.conflict = String(isConflict);
        button.setAttribute('aria-selected', String(isSelected));
        button.setAttribute('aria-invalid', String(isConflict));
        button.tabIndex = isSelected ? 0 : -1;

        const kindLabel = cell.fixed ? 'fixed clue' : 'editable';
        const valueLabel = cell.value === null ? 'empty' : String(cell.value);
        const conflictLabel = isConflict ? ', conflict' : '';
        button.setAttribute(
          'aria-label',
          `Row ${row + 1}, Column ${col + 1}, ${kindLabel}, ${valueLabel}${conflictLabel}`,
        );
      }
    }

    grid.dataset.complete = String(solutionStatus.solved);
    completionBanner.hidden = !solutionStatus.solved;

    let nextState: StatusState = 'playing';
    let nextMessage = '';

    if (solutionStatus.solved) {
      nextState = 'complete';
      nextMessage = 'Puzzle solved! All 81 cells are valid.';
    } else if (lockedFeedback !== null) {
      nextState = 'locked';
      nextMessage = lockedFeedback;
    } else if (solutionStatus.conflicts.length > 0) {
      nextState = 'conflict';
      const count = solutionStatus.conflicts.length;
      nextMessage =
        solutionStatus.emptyCells === 0
          ? `Board is full, but ${count} cells have rule conflicts.`
          : `${count} ${count === 1 ? 'cell has a' : 'cells have'} rule conflict${count === 1 ? '' : 's'}. Correct or clear highlighted cells.`;
    } else {
      nextState = 'playing';
      const remaining = solutionStatus.emptyCells;
      nextMessage = `${remaining} empty ${remaining === 1 ? 'cell' : 'cells'} remaining.`;
    }

    status.dataset.state = nextState;
    status.textContent = nextMessage;
  };

  const selectCell = (row: number, col: number, focus = false): void => {
    selected = { row, col };
    lockedFeedback = null;
    syncGrid();
    if (focus) {
      cellButtons[row]![col]!.focus();
    }
  };

  const reportFixedClueLock = (pos: Position): void => {
    lockedFeedback = `Fixed clue at Row ${pos.row + 1}, Column ${pos.col + 1} cannot be edited.`;
    syncGrid();
  };

  const applyDigitToSelected = (digit: Digit): void => {
    if (!selected) {
      return;
    }
    const target = board.cells[selected.row]![selected.col]!;
    if (target.fixed) {
      reportFixedClueLock(selected);
      return;
    }
    lockedFeedback = null;
    board = setCellValue(board, selected.row, selected.col, digit);
    syncGrid();
  };

  const clearSelected = (): void => {
    if (!selected) {
      return;
    }
    const target = board.cells[selected.row]![selected.col]!;
    if (target.fixed) {
      reportFixedClueLock(selected);
      return;
    }
    lockedFeedback = null;
    board = clearCell(board, selected.row, selected.col);
    syncGrid();
  };

  const moveSelection = (dRow: number, dCol: number): void => {
    const current = selected ?? { row: 0, col: 0 };
    const nextRow = (current.row + dRow + SUDOKU_SIZE) % SUDOKU_SIZE;
    const nextCol = (current.col + dCol + SUDOKU_SIZE) % SUDOKU_SIZE;
    selectCell(nextRow, nextCol, true);
  };

  const handleCellKeyDown = (event: KeyboardEvent, row: number, col: number): void => {
    selected = { row, col };

    if (event.key >= '1' && event.key <= '9') {
      event.preventDefault();
      applyDigitToSelected(Number(event.key) as Digit);
      return;
    }

    if (event.key === 'Backspace' || event.key === 'Delete' || event.key === '0') {
      event.preventDefault();
      clearSelected();
      return;
    }

    const deltas: Record<string, readonly [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };

    const delta = deltas[event.key];
    if (delta) {
      event.preventDefault();
      moveSelection(delta[0], delta[1]);
    }
  };

  for (let row = 0; row < SUDOKU_SIZE; row++) {
    const rowButtons: HTMLButtonElement[] = [];
    for (let col = 0; col < SUDOKU_SIZE; col++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'sudoku-cell';
      button.setAttribute('role', 'gridcell');
      button.dataset.row = String(row);
      button.dataset.col = String(col);
      button.dataset.box = String(getBoxIndex(row, col));

      button.addEventListener('click', () => {
        selectCell(row, col, true);
      });
      button.addEventListener('keydown', (event) => {
        handleCellKeyDown(event, row, col);
      });

      rowButtons.push(button);
      grid.append(button);
    }
    cellButtons.push(rowButtons);
  }

  boardPanel.append(grid, status);

  const controls = document.createElement('aside');
  controls.className = 'sudoku-controls';
  controls.setAttribute('aria-label', 'Number input controls');

  const keypad = document.createElement('div');
  keypad.className = 'keypad-grid';

  for (let d = 1; d <= 9; d++) {
    const digit = d as Digit;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'keypad-btn';
    btn.textContent = String(digit);
    btn.dataset.keypadDigit = String(digit);
    btn.setAttribute('aria-label', `Enter ${digit}`);
    btn.addEventListener('click', () => {
      applyDigitToSelected(digit);
    });
    keypad.append(btn);
  }

  const actionRow = document.createElement('div');
  actionRow.className = 'action-row';

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'action-btn';
  clearBtn.dataset.action = 'clear';
  clearBtn.textContent = 'Clear';
  clearBtn.addEventListener('click', () => {
    clearSelected();
  });

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'action-btn action-btn--secondary';
  resetBtn.dataset.action = 'reset';
  resetBtn.textContent = 'Reset';
  resetBtn.addEventListener('click', () => {
    board = resetBoard(board);
    lockedFeedback = null;
    syncGrid();
  });

  actionRow.append(clearBtn, resetBtn);

  const helpText = document.createElement('p');
  helpText.className = 'sudoku-help';
  helpText.textContent =
    'Select a cell and press 1–9 or use the keypad. Arrow keys move selection; Backspace or Clear erases.';

  controls.append(keypad, actionRow, helpText);
  workspace.append(boardPanel, controls);
  shell.append(header, completionBanner, workspace);
  container.append(shell);

  syncGrid();
}
