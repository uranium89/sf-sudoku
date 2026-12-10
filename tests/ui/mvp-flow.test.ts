// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { DEFAULT_PUZZLE } from '../../src/core/index.js';
import { mountApp } from '../../src/ui/app.js';

describe('Sudoku MVP end-to-end play flow (#2)', () => {
  it('supports opening a puzzle, handling invalid input, clearing via Delete/0, and completing it', () => {
    const container = document.createElement('div');
    mountApp(container, DEFAULT_PUZZLE);

    const grid = container.querySelector<HTMLElement>('[role="grid"]');
    const banner = container.querySelector<HTMLElement>('[data-testid="completion-banner"]');
    const status = container.querySelector<HTMLElement>('[data-testid="game-status"]');

    expect(grid?.dataset.complete).toBe('false');
    expect(banner?.hidden).toBe(true);
    expect(status?.textContent).toContain('51 empty cells remaining');

    // Enter a conflicting digit, then clear via Delete
    const firstEditable = container.querySelector<HTMLButtonElement>(
      'button[data-row="0"][data-col="2"]',
    )!;
    firstEditable.click();
    firstEditable.dispatchEvent(new KeyboardEvent('keydown', { key: '5', bubbles: true }));
    expect(firstEditable.dataset.conflict).toBe('true');

    firstEditable.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
    expect(firstEditable.textContent?.trim()).toBe('');
    expect(firstEditable.dataset.conflict).toBe('false');

    // Enter a value, clear via '0' key, then solve the full puzzle using keypad & keyboard
    firstEditable.dispatchEvent(new KeyboardEvent('keydown', { key: '9', bubbles: true }));
    firstEditable.dispatchEvent(new KeyboardEvent('keydown', { key: '0', bubbles: true }));
    expect(firstEditable.textContent?.trim()).toBe('');

    for (let i = 0; i < 81; i++) {
      if (DEFAULT_PUZZLE.puzzle[i] !== '0') {
        continue;
      }
      const row = Math.floor(i / 9);
      const col = i % 9;
      const cell = container.querySelector<HTMLButtonElement>(
        `button[data-row="${row}"][data-col="${col}"]`,
      )!;
      cell.click();

      const digit = DEFAULT_PUZZLE.solution[i]!;
      if (i % 2 === 0) {
        container
          .querySelector<HTMLButtonElement>(`button[data-keypad-digit="${digit}"]`)!
          .click();
      } else {
        cell.dispatchEvent(new KeyboardEvent('keydown', { key: digit, bubbles: true }));
      }
    }

    expect(grid?.dataset.complete).toBe('true');
    expect(banner?.hidden).toBe(false);
    expect(status?.dataset.state).toBe('complete');
  });
});
