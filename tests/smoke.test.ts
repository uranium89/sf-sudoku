// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { SUDOKU_BOX_SIZE, SUDOKU_SIZE } from '../src/core/index.js';
import { mountApp } from '../src/ui/app.js';

describe('Foundation smoke check', () => {
  it('exposes standard 9x9 Sudoku dimensions from the platform-independent core', () => {
    expect(SUDOKU_SIZE).toBe(9);
    expect(SUDOKU_BOX_SIZE).toBe(3);
  });

  it('mounts the browser application shell into a container element', () => {
    const container = document.createElement('div');
    mountApp(container);

    expect(container.textContent).toContain('Sudoku');
    expect(container.querySelector('[data-testid="app-shell"]')).not.toBeNull();
  });
});
