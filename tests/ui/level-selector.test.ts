// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_PUZZLE, DIFFICULTIES, getPuzzlesByDifficulty } from '../../src/core/index.js';
import { mountApp } from '../../src/ui/app.js';

describe('Difficulty level selector UI (#17)', () => {
  it('renders an accessible Easy / Medium / Hard selector displaying the current level', () => {
    const container = document.createElement('div');
    mountApp(container, DEFAULT_PUZZLE);

    const selector = container.querySelector<HTMLElement>('[data-testid="difficulty-selector"]');
    expect(selector).not.toBeNull();
    expect(selector?.getAttribute('role')).toBe('group');
    expect(selector?.getAttribute('aria-label')).toBe('Difficulty level');
    expect(selector?.dataset.level).toBe(DEFAULT_PUZZLE.difficulty);

    const buttons = Array.from(
      container.querySelectorAll<HTMLButtonElement>('button[data-difficulty]'),
    );
    expect(buttons.map((b) => b.dataset.difficulty)).toEqual([...DIFFICULTIES]);
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(['Easy', 'Medium', 'Hard']);

    for (const btn of buttons) {
      expect(btn.getAttribute('aria-pressed')).toBe(
        String(btn.dataset.difficulty === DEFAULT_PUZZLE.difficulty),
      );
    }

    const easyContainer = document.createElement('div');
    const easyPuzzle = getPuzzlesByDifficulty('easy')[0]!;
    mountApp(easyContainer, easyPuzzle);
    expect(
      easyContainer
        .querySelector<HTMLButtonElement>('button[data-difficulty="easy"]')
        ?.getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('supports keyboard navigation and updates the active level on selection', () => {
    const container = document.createElement('div');
    document.body.append(container);
    mountApp(container, DEFAULT_PUZZLE);

    const easyBtn = container.querySelector<HTMLButtonElement>('button[data-difficulty="easy"]')!;
    const mediumBtn = container.querySelector<HTMLButtonElement>(
      'button[data-difficulty="medium"]',
    )!;
    const hardBtn = container.querySelector<HTMLButtonElement>('button[data-difficulty="hard"]')!;

    mediumBtn.focus();
    expect(document.activeElement).toBe(mediumBtn);

    mediumBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(hardBtn);

    hardBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(easyBtn);

    easyBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(document.activeElement).toBe(hardBtn);

    hardBtn.click();
    expect(hardBtn.getAttribute('aria-pressed')).toBe('true');
    expect(mediumBtn.getAttribute('aria-pressed')).toBe('false');
    expect(easyBtn.getAttribute('aria-pressed')).toBe('false');
    expect(
      container.querySelector<HTMLElement>('[data-testid="difficulty-selector"]')?.dataset.level,
    ).toBe('hard');

    container.remove();
  });

  it('includes responsive layout rules for the level selector at max-width 720px', () => {
    const css = readFileSync(join(process.cwd(), 'src', 'ui', 'styles.css'), 'utf8');
    expect(css).toMatch(/@media\s*\(max-width:\s*720px\)[\s\S]*\.difficulty-selector/);
    expect(css).toMatch(/\.difficulty-btn[\s\S]*min-height:\s*44px/);
  });
});
