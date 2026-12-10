// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { DEFAULT_PUZZLE, SudokuPuzzleDefinition } from '../../src/core/index.js';
import { mountApp } from '../../src/ui/app.js';

function getCellButton(container: HTMLElement, row: number, col: number): HTMLButtonElement {
  const cell = container.querySelector<HTMLButtonElement>(
    `button[data-row="${row}"][data-col="${col}"]`,
  );
  if (!cell) {
    throw new Error(`Missing cell button at (${row}, ${col})`);
  }
  return cell;
}

function solveAllButLastCell(container: HTMLElement, puzzleDef: SudokuPuzzleDefinition): {
  lastRow: number;
  lastCol: number;
  lastDigit: string;
} {
  let last: { lastRow: number; lastCol: number; lastDigit: string } | null = null;

  for (let i = 0; i < 81; i++) {
    if (puzzleDef.puzzle[i] !== '0' && puzzleDef.puzzle[i] !== '.') {
      continue;
    }
    const row = Math.floor(i / 9);
    const col = i % 9;
    const digit = puzzleDef.solution[i]!;

    if (i === 80 || puzzleDef.puzzle.slice(i + 1).replaceAll(/[0.]/g, '').length === puzzleDef.puzzle.slice(i + 1).length) {
      last = { lastRow: row, lastCol: col, lastDigit: digit };
      continue;
    }

    const cell = getCellButton(container, row, col);
    cell.click();
    cell.dispatchEvent(new KeyboardEvent('keydown', { key: digit, bubbles: true }));
  }

  if (!last) {
    throw new Error('Expected at least one editable cell in puzzle');
  }
  return last;
}

describe('Input validation and puzzle completion feedback (#6)', () => {
  it('prevents edits and clears on fixed clues and explains why', () => {
    const container = document.createElement('div');
    mountApp(container, DEFAULT_PUZZLE);

    const clueCell = getCellButton(container, 0, 0);
    expect(clueCell.textContent?.trim()).toBe('5');

    clueCell.click();
    clueCell.dispatchEvent(new KeyboardEvent('keydown', { key: '9', bubbles: true }));
    expect(clueCell.textContent?.trim()).toBe('5');

    const status = container.querySelector<HTMLElement>('[data-testid="game-status"]');
    expect(status?.dataset.state).toBe('locked');
    expect(status?.textContent).toMatch(/fixed clue/i);

    const clearBtn = container.querySelector<HTMLButtonElement>('button[data-action="clear"]');
    clearBtn?.click();
    expect(clueCell.textContent?.trim()).toBe('5');
  });

  it('indicates rule conflicts without altering unrelated cells and clears them when corrected', () => {
    const container = document.createElement('div');
    mountApp(container, DEFAULT_PUZZLE);

    // Place valid value at (0, 3) first so we verify unrelated cells are untouched
    const unrelatedCell = getCellButton(container, 0, 3);
    unrelatedCell.click();
    unrelatedCell.dispatchEvent(new KeyboardEvent('keydown', { key: '6', bubbles: true }));
    expect(unrelatedCell.textContent?.trim()).toBe('6');

    // Place conflicting 5 at (0, 2) — conflicts with clue 5 at (0, 0) in row and box
    const targetCell = getCellButton(container, 0, 2);
    targetCell.click();
    targetCell.dispatchEvent(new KeyboardEvent('keydown', { key: '5', bubbles: true }));

    expect(targetCell.textContent?.trim()).toBe('5');
    expect(targetCell.dataset.conflict).toBe('true');
    expect(targetCell.getAttribute('aria-invalid')).toBe('true');
    expect(getCellButton(container, 0, 0).dataset.conflict).toBe('true');
    expect(unrelatedCell.textContent?.trim()).toBe('6');
    expect(unrelatedCell.dataset.conflict).toBe('false');

    const status = container.querySelector<HTMLElement>('[data-testid="game-status"]');
    expect(status?.dataset.state).toBe('conflict');

    // Correcting (0, 2) to 4 clears conflict indicators
    targetCell.dispatchEvent(new KeyboardEvent('keydown', { key: '4', bubbles: true }));
    expect(targetCell.dataset.conflict).toBe('false');
    expect(targetCell.getAttribute('aria-invalid')).toBe('false');
    expect(getCellButton(container, 0, 0).dataset.conflict).toBe('false');
    expect(status?.dataset.state).toBe('playing');
  });

  it('does not mark an incomplete board or a filled-but-invalid board as complete', () => {
    const container = document.createElement('div');
    mountApp(container, DEFAULT_PUZZLE);

    const banner = container.querySelector<HTMLElement>('[data-testid="completion-banner"]');
    const grid = container.querySelector<HTMLElement>('[role="grid"]');
    expect(grid?.dataset.complete).toBe('false');
    expect(banner?.hidden).toBe(true);

    // Fill all but last cell
    const { lastRow, lastCol, lastDigit } = solveAllButLastCell(container, DEFAULT_PUZZLE);
    expect(grid?.dataset.complete).toBe('false');
    expect(banner?.hidden).toBe(true);

    // Fill the final cell with a wrong digit (causes conflict while board is 100% full)
    const wrongDigit = lastDigit === '1' ? '2' : '1';
    const lastCell = getCellButton(container, lastRow, lastCol);
    lastCell.click();
    lastCell.dispatchEvent(new KeyboardEvent('keydown', { key: wrongDigit, bubbles: true }));

    expect(grid?.dataset.complete).toBe('false');
    expect(banner?.hidden).toBe(true);
    expect(lastCell.dataset.conflict).toBe('true');

    const status = container.querySelector<HTMLElement>('[data-testid="game-status"]');
    expect(status?.dataset.state).toBe('conflict');
    expect(status?.textContent).toMatch(/conflict/i);
  });

  it('detects a valid completed solution, displays completion state, and resets cleanly', () => {
    const container = document.createElement('div');
    mountApp(container, DEFAULT_PUZZLE);

    const { lastRow, lastCol, lastDigit } = solveAllButLastCell(container, DEFAULT_PUZZLE);
    const lastCell = getCellButton(container, lastRow, lastCol);
    lastCell.click();
    lastCell.dispatchEvent(new KeyboardEvent('keydown', { key: lastDigit, bubbles: true }));

    const grid = container.querySelector<HTMLElement>('[role="grid"]');
    const banner = container.querySelector<HTMLElement>('[data-testid="completion-banner"]');
    const status = container.querySelector<HTMLElement>('[data-testid="game-status"]');

    expect(grid?.dataset.complete).toBe('true');
    expect(banner?.hidden).toBe(false);
    expect(banner?.textContent).toMatch(/solved|complete/i);
    expect(status?.dataset.state).toBe('complete');

    // Resetting clears completion state
    const resetBtn = container.querySelector<HTMLButtonElement>('button[data-action="reset"]');
    resetBtn?.click();

    expect(grid?.dataset.complete).toBe('false');
    expect(banner?.hidden).toBe(true);
    expect(status?.dataset.state).toBe('playing');
  });
});
