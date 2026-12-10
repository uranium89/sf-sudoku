import { SUDOKU_SIZE } from '../core/index.js';

/**
 * Mounts the browser application shell into the target DOM container.
 */
export function mountApp(container: HTMLElement): void {
  container.replaceChildren();

  const shell = document.createElement('main');
  shell.dataset.testid = 'app-shell';

  const heading = document.createElement('h1');
  heading.textContent = 'Sudoku';

  const summary = document.createElement('p');
  summary.textContent = `A ${SUDOKU_SIZE}×${SUDOKU_SIZE} Sudoku workspace is ready.`;

  shell.append(heading, summary);
  container.append(shell);
}
