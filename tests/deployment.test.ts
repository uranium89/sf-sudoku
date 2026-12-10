import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

describe('Vercel deployment configuration (#12)', () => {
  it('defines explicit build and output configuration in vercel.json', () => {
    const configPath = join(ROOT, 'vercel.json');
    expect(existsSync(configPath)).toBe(true);

    const config = JSON.parse(readFileSync(configPath, 'utf8')) as {
      framework?: string;
      installCommand?: string;
      buildCommand?: string;
      outputDirectory?: string;
      devCommand?: string;
    };

    expect(config.framework).toBe('vite');
    expect(config.installCommand).toBe('npm ci');
    expect(config.buildCommand).toBe('npm run build');
    expect(config.outputDirectory).toBe('dist');
    expect(config.devCommand).toBe('npm run dev');
  });

  it('ignores local .vercel metadata in .gitignore', () => {
    const gitignore = readFileSync(join(ROOT, '.gitignore'), 'utf8');
    expect(gitignore).toMatch(/^\.vercel\/?$/m);
  });
});
