import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const CORE_DIR = join(process.cwd(), 'src', 'core');

function collectTsFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTsFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      files.push(fullPath);
    }
  }

  return files;
}

describe('Architecture boundary', () => {
  it('keeps src/core free of UI imports and browser DOM globals', () => {
    const coreFiles = collectTsFiles(CORE_DIR);
    expect(coreFiles.length).toBeGreaterThan(0);

    for (const file of coreFiles) {
      const source = readFileSync(file, 'utf8');
      expect(source).not.toMatch(/from\s+['"][^'"]*ui[^'"]*['"]/);
      expect(source).not.toMatch(/\b(window|document|HTMLElement)\b/);
    }
  });
});
