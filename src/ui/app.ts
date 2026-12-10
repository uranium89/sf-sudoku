import {
  clearCell,
  createBoard,
  DEFAULT_PUZZLE,
  Digit,
  resetBoard,
  setCellValue,
  SUDOKU_BOX_SIZE,
  SUDOKU_SIZE,
  SudokuBoard,
  SudokuPuzzleDefinition,
} from '../core/index.js';

interface Position {
  row: number;
  col: number;
}

function getBoxIndex(row: number, col: number): number {
  return Math.floor(row / SUDOKU_BOX_SIZE) * SUDOKU_BOX_SIZE + Math.floor(col / SUDOKU_BOX_SIZE);
}

function countEmptyCells(board: SudokuBoard): number {
  let empty = 0;
  for (let row = 0; row < SUDOKU_SIZE; row++) {
    for (let col = 0; col < SUDOKU_SIZE; col++) {
      if (board.cells[row]![col]!.value === null) {
        empty++;
      }
    }
  }
  return empty;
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
 * Mounts the interactive Sudoku board and player input controls into `container`.
 */
export function mountApp(
  container: HTMLElement,
  puzzleDef: SudokuPuzzleDefinition = DEFAULT_PUZZLE,
): void {
  container.replaceChildren();

  let board: SudokuBoard = createBoard(puzzleDef.puzzle);
  let selected: Position | null = { row: 0, col: 0 };

  const shell = document.createElement('main');
  shell.className = 'sudoku-app';
  shell.dataset.testid = 'app-shell';

  const header = document.createElement('header');
  header.className = 'sudoku-header';

  const title = document.createElement('h1');
  title.className = 'sudoku-title';
  title.textContent = 'Sudoku';

  const subtitle = document.createElement('p');
  subtitle.className = 'sudoku-subtitle';
  subtitle.textContent = puzzleDef.title;

  header.append(title, subtitle);

  const workspace = document.createElement('section');
  workspace.className = 'sudoku-workspace';

  const boardPanel = document.createElement('div');
  boardPanel.className = 'sudoku-board-panel';

  const grid = document.createElement('div');
  grid.className = 'sudoku-board';
  grid.setAttribute('role', 'grid');
  grid.setAttribute('aria-label', `${puzzleDef.title} 9 by 9 Sudoku board`);

  const status = document.createElement('p');
  status.className = 'sudoku-status';
  status.dataset.testid = 'game-status';
  status.setAttribute('aria-live', 'polite');

  const cellButtons: HTMLButtonElement[][] = [];

  const syncGrid = (): void => {
    for (let row = 0; row < SUDOKU_SIZE; row++) {
      for (let col = 0; col < SUDOKU_SIZE; col++) {
        const cell = board.cells[row]![col]!;
        const button = cellButtons[row]![col]!;
        const isSelected = selected?.row === row && selected?.col === col;
        const isPeer = isPeerCell(selected, row, col);

        button.textContent = cell.value === null ? '' : String(cell.value);
        button.dataset.fixed = String(cell.fixed);
        button.dataset.selected = String(isSelected);
        button.dataset.peer = String(isPeer);
        button.setAttribute('aria-selected', String(isSelected));
        button.tabIndex = isSelected ? 0 : -1;

        const kindLabel = cell.fixed ? 'fixed clue' : 'editable';
        const valueLabel = cell.value === null ? 'empty' : String(cell.value);
        button.setAttribute(
          'aria-label',
          `Row ${row + 1}, Column ${col + 1}, ${kindLabel}, ${valueLabel}`,
        );
      }
    }

    const remaining = countEmptyCells(board);
    status.textContent =
      remaining === 0
        ? 'All 81 cells filled.'
        : `${remaining} empty ${remaining === 1 ? 'cell' : 'cells'} remaining.`;
  };

  const selectCell = (row: number, col: number, focus = false): void => {
    selected = { row, col };
    syncGrid();
    if (focus) {
      cellButtons[row]![col]!.focus();
    }
  };

  const applyDigitToSelected = (digit: Digit): void => {
    if (!selected) {
      return;
    }
    const target = board.cells[selected.row]![selected.col]!;
    if (target.fixed) {
      return;
    }
    board = setCellValue(board, selected.row, selected.col, digit);
    syncGrid();
  };

  const clearSelected = (): void => {
    if (!selected) {
      return;
    }
    const target = board.cells[selected.row]![selected.col]!;
    if (target.fixed) {
      return;
    }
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
    syncGrid();
  });

  actionRow.append(clearBtn, resetBtn);

  const helpText = document.createElement('p');
  helpText.className = 'sudoku-help';
  helpText.textContent =
    'Select a cell and press 1–9 or use the keypad. Arrow keys move selection; Backspace or Clear erases.';

  controls.append(keypad, actionRow, helpText);
  workspace.append(boardPanel, controls);
  shell.append(header, workspace);
  container.append(shell);

  syncGrid();
}
