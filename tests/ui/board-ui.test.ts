// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { DEFAULT_PUZZLE } from '../../src/core/index.js';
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

describe('Sudoku board and player input UI (#5)', () => {
  it('renders a 9x9 grid with 81 cells and 3x3 box metadata', () => {
    const container = document.createElement('div');
    mountApp(container);

    const grid = container.querySelector('[role="grid"]');
    expect(grid).not.toBeNull();

    const cells = container.querySelectorAll('button[data-row][data-col]');
    expect(cells).toHaveLength(81);

    expect(getCellButton(container, 0, 0).dataset.box).toBe('0');
    expect(getCellButton(container, 4, 4).dataset.box).toBe('4');
    expect(getCellButton(container, 8, 8).dataset.box).toBe('8');
  });

  it('distinguishes fixed initial clues from editable cells', () => {
    const container = document.createElement('div');
    mountApp(container);

    // Classic #1 starts with clue 5 at (0,0) and empty cell at (0,2)
    const clueCell = getCellButton(container, 0, 0);
    expect(clueCell.dataset.fixed).toBe('true');
    expect(clueCell.textContent?.trim()).toBe('5');

    const editableCell = getCellButton(container, 0, 2);
    expect(editableCell.dataset.fixed).toBe('false');
    expect(editableCell.textContent?.trim()).toBe('');
  });

  it('selects an editable cell, accepts keyboard and keypad input, and preserves board state', () => {
    const container = document.createElement('div');
    mountApp(container);

    const cellA = getCellButton(container, 0, 2);
    cellA.click();
    expect(cellA.dataset.selected).toBe('true');
    expect(cellA.getAttribute('aria-selected')).toBe('true');

    // Enter digit via keyboard
    cellA.dispatchEvent(new KeyboardEvent('keydown', { key: '4', bubbles: true }));
    expect(getCellButton(container, 0, 2).textContent?.trim()).toBe('4');

    // Select another editable cell and enter digit via on-screen keypad
    const cellB = getCellButton(container, 0, 3);
    cellB.click();
    expect(getCellButton(container, 0, 2).dataset.selected).toBe('false');
    expect(getCellButton(container, 0, 3).dataset.selected).toBe('true');

    const padButton = container.querySelector<HTMLButtonElement>('button[data-keypad-digit="6"]');
    expect(padButton).not.toBeNull();
    padButton!.click();

    // Both entered digits remain preserved
    expect(getCellButton(container, 0, 2).textContent?.trim()).toBe('4');
    expect(getCellButton(container, 0, 3).textContent?.trim()).toBe('6');
  });

  it('clears entered digits with keyboard Backspace/Delete or Clear button', () => {
    const container = document.createElement('div');
    mountApp(container);

    const cell = getCellButton(container, 0, 2);
    cell.click();
    cell.dispatchEvent(new KeyboardEvent('keydown', { key: '4', bubbles: true }));
    expect(getCellButton(container, 0, 2).textContent?.trim()).toBe('4');

    getCellButton(container, 0, 2).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }),
    );
    expect(getCellButton(container, 0, 2).textContent?.trim()).toBe('');

    getCellButton(container, 0, 2).dispatchEvent(
      new KeyboardEvent('keydown', { key: '7', bubbles: true }),
    );
    expect(getCellButton(container, 0, 2).textContent?.trim()).toBe('7');

    const clearBtn = container.querySelector<HTMLButtonElement>('button[data-action="clear"]');
    expect(clearBtn).not.toBeNull();
    clearBtn!.click();
    expect(getCellButton(container, 0, 2).textContent?.trim()).toBe('');
  });

  it('supports arrow-key navigation across cells', () => {
    const container = document.createElement('div');
    document.body.append(container);
    mountApp(container);

    const start = getCellButton(container, 0, 2);
    start.click();
    start.focus();

    start.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(getCellButton(container, 0, 3).dataset.selected).toBe('true');

    getCellButton(container, 0, 3).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
    );
    expect(getCellButton(container, 1, 3).dataset.selected).toBe('true');

    getCellButton(container, 1, 3).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
    );
    expect(getCellButton(container, 1, 2).dataset.selected).toBe('true');

    getCellButton(container, 1, 2).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
    );
    expect(getCellButton(container, 0, 2).dataset.selected).toBe('true');

    container.remove();
  });

  it('resets player entries back to initial clues on Reset', () => {
    const container = document.createElement('div');
    mountApp(container, DEFAULT_PUZZLE);

    const cell = getCellButton(container, 0, 2);
    cell.click();
    cell.dispatchEvent(new KeyboardEvent('keydown', { key: '4', bubbles: true }));
    expect(getCellButton(container, 0, 2).textContent?.trim()).toBe('4');

    const resetBtn = container.querySelector<HTMLButtonElement>('button[data-action="reset"]');
    expect(resetBtn).not.toBeNull();
    resetBtn!.click();

    expect(getCellButton(container, 0, 2).textContent?.trim()).toBe('');
    expect(getCellButton(container, 0, 0).textContent?.trim()).toBe('5');
  });
});
