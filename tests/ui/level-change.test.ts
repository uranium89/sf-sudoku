// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { DEFAULT_PUZZLE, getPuzzlesByDifficulty } from '../../src/core/index.js';
import { mountApp } from '../../src/ui/app.js';

function readGridValues(container: HTMLElement): string {
  return Array.from(container.querySelectorAll<HTMLButtonElement>('button[data-row][data-col]'))
    .map((btn) => (btn.textContent?.trim() || '0'))
    .join('');
}

function getFirstEditableCell(container: HTMLElement): HTMLButtonElement {
  const cell = container.querySelector<HTMLButtonElement>(
    'button[data-row][data-col][data-fixed="false"]',
  );
  if (!cell) {
    throw new Error('Expected at least one editable cell');
  }
  return cell;
}

describe('New game on difficulty level change (#18)', () => {
  it('loads a matching puzzle immediately when changing levels without player progress', () => {
    const container = document.createElement('div');
    mountApp(container, DEFAULT_PUZZLE);

    const easyPuzzleStrings = new Set(getPuzzlesByDifficulty('easy').map((p) => p.puzzle));
    const easyPuzzleTitles = new Set(getPuzzlesByDifficulty('easy').map((p) => p.title));

    const easyBtn = container.querySelector<HTMLButtonElement>('button[data-difficulty="easy"]')!;
    easyBtn.click();

    const confirm = container.querySelector<HTMLElement>('[data-testid="level-change-confirm"]');
    expect(confirm?.hidden).toBe(true);

    expect(easyBtn.getAttribute('aria-pressed')).toBe('true');
    expect(easyPuzzleStrings.has(readGridValues(container))).toBe(true);
    expect(
      easyPuzzleTitles.has(
        container.querySelector<HTMLElement>('[data-testid="puzzle-title"]')?.textContent ?? '',
      ),
    ).toBe(true);

    // Switching back to medium avoids repeating the initial Classic #1 puzzle
    const mediumBtn = container.querySelector<HTMLButtonElement>(
      'button[data-difficulty="medium"]',
    )!;
    mediumBtn.click();
    expect(readGridValues(container)).not.toBe(DEFAULT_PUZZLE.puzzle);
  });

  it('asks for confirmation before discarding player progress and cancels cleanly', () => {
    const container = document.createElement('div');
    document.body.append(container);
    mountApp(container, DEFAULT_PUZZLE);

    const editable = getFirstEditableCell(container);
    editable.click();
    editable.dispatchEvent(new KeyboardEvent('keydown', { key: '4', bubbles: true }));
    expect(editable.textContent?.trim()).toBe('4');

    const hardBtn = container.querySelector<HTMLButtonElement>('button[data-difficulty="hard"]')!;
    hardBtn.click();

    const confirm = container.querySelector<HTMLElement>('[data-testid="level-change-confirm"]')!;
    expect(confirm.hidden).toBe(false);
    expect(confirm.getAttribute('role')).toBe('alertdialog');
    expect(confirm.textContent).toMatch(/Hard/i);

    // Board and active difficulty remain unchanged until confirmed
    expect(readGridValues(container)).not.toBe(DEFAULT_PUZZLE.puzzle);
    expect(editable.textContent?.trim()).toBe('4');
    expect(
      container
        .querySelector<HTMLButtonElement>('button[data-difficulty="medium"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('true');

    // Cancelling hides confirmation and preserves player progress
    const cancelBtn = container.querySelector<HTMLButtonElement>(
      'button[data-action="cancel-level-change"]',
    )!;
    cancelBtn.click();
    expect(confirm.hidden).toBe(true);
    expect(editable.textContent?.trim()).toBe('4');
    expect(
      container
        .querySelector<HTMLButtonElement>('button[data-difficulty="medium"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('true');

    container.remove();
  });

  it('starts the new level game and resets board state once confirmed', () => {
    const container = document.createElement('div');
    mountApp(container, DEFAULT_PUZZLE);

    const editable = getFirstEditableCell(container);
    editable.click();
    editable.dispatchEvent(new KeyboardEvent('keydown', { key: '4', bubbles: true }));

    const hardBtn = container.querySelector<HTMLButtonElement>('button[data-difficulty="hard"]')!;
    hardBtn.click();

    const confirmBtn = container.querySelector<HTMLButtonElement>(
      'button[data-action="confirm-level-change"]',
    )!;
    confirmBtn.click();

    const confirm = container.querySelector<HTMLElement>('[data-testid="level-change-confirm"]')!;
    expect(confirm.hidden).toBe(true);
    expect(hardBtn.getAttribute('aria-pressed')).toBe('true');

    const hardPuzzleStrings = new Set(getPuzzlesByDifficulty('hard').map((p) => p.puzzle));
    expect(hardPuzzleStrings.has(readGridValues(container))).toBe(true);

    // Clicking the already active level does not prompt or reset progress
    const hardEditable = getFirstEditableCell(container);
    hardEditable.click();
    hardEditable.dispatchEvent(new KeyboardEvent('keydown', { key: '9', bubbles: true }));
    hardBtn.click();
    expect(confirm.hidden).toBe(true);
    expect(hardEditable.textContent?.trim()).toBe('9');
  });
});
