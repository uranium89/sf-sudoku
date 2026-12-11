import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { evaluateChangelogCheck, parseLabelsJson } from '../scripts/changelog-check.mjs';

const ROOT = process.cwd();
const tempDirs: string[] = [];

function createTempRepo(): string {
  const dir = mkdtempSync(join(tmpdir(), 'sf-sudoku-changelog-'));
  tempDirs.push(dir);
  execFileSync('git', ['init'], { cwd: dir, stdio: 'pipe' });
  execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: dir, stdio: 'pipe' });
  execFileSync('git', ['config', 'user.name', 'Test User'], { cwd: dir, stdio: 'pipe' });
  writeFileSync(join(dir, 'CHANGELOG.md'), '# Changelog\n', 'utf8');
  mkdirSync(join(dir, 'src'), { recursive: true });
  writeFileSync(join(dir, 'src', 'index.ts'), 'export const v = 1;\n', 'utf8');
  execFileSync('git', ['add', '.'], { cwd: dir, stdio: 'pipe' });
  execFileSync('git', ['commit', '-m', 'init'], { cwd: dir, stdio: 'pipe' });
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && existsSync(dir)) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('Changelog PR check (#35)', () => {
  it('fails when src/ changes without a CHANGELOG.md update or skip-changelog label', () => {
    const result = evaluateChangelogCheck({
      changedFiles: ['src/core/board.ts', 'tests/core/board.test.ts'],
      labels: ['type: feature'],
    });

    expect(result.ok).toBe(false);
    expect(result.skipped).toBe(false);
    expect(result.reason).toContain('CHANGELOG.md');
    expect(result.reason).toContain('skip-changelog');
  });

  it('passes when src/ changes alongside CHANGELOG.md', () => {
    const result = evaluateChangelogCheck({
      changedFiles: ['src/ui/app.ts', 'CHANGELOG.md'],
      labels: [],
    });

    expect(result.ok).toBe(true);
    expect(result.skipped).toBe(false);
  });

  it('bypasses the check when the skip-changelog label is present', () => {
    const result = evaluateChangelogCheck({
      changedFiles: ['src/core/rules.ts'],
      labels: ['skip-changelog'],
    });

    expect(result.ok).toBe(true);
    expect(result.skipped).toBe(true);
  });

  it('passes when only non-src files change without CHANGELOG.md', () => {
    const result = evaluateChangelogCheck({
      changedFiles: ['README.md', '.github/workflows/ci.yml'],
      labels: [],
    });

    expect(result.ok).toBe(true);
    expect(result.skipped).toBe(false);
  });

  it('parses PR_LABELS_JSON safely', () => {
    expect(parseLabelsJson(undefined)).toEqual([]);
    expect(parseLabelsJson('["area: ci","skip-changelog"]')).toEqual([
      'area: ci',
      'skip-changelog',
    ]);
    expect(() => parseLabelsJson('{"not":"an-array"}')).toThrow();
  });

  it('defines the GitHub Actions workflow and Dependabot config', () => {
    const workflowPath = join(ROOT, '.github', 'workflows', 'changelog-check.yml');
    expect(existsSync(workflowPath)).toBe(true);
    const workflow = readFileSync(workflowPath, 'utf8');
    expect(workflow).toContain('pull_request:');
    expect(workflow).toContain('labeled');
    expect(workflow).toContain('node scripts/changelog-check.mjs');

    const dependabotPath = join(ROOT, '.github', 'dependabot.yml');
    expect(existsSync(dependabotPath)).toBe(true);
    const dependabot = readFileSync(dependabotPath, 'utf8');
    expect(dependabot).toContain('package-ecosystem: "npm"');
    expect(dependabot).toContain('package-ecosystem: "github-actions"');
  });

  it('executes scripts/changelog-check.mjs CLI against git commits and PR labels', () => {
    const repo = createTempRepo();
    const baseSha = execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: repo,
      encoding: 'utf8',
    }).trim();

    writeFileSync(join(repo, 'src', 'index.ts'), 'export const v = 2;\n', 'utf8');
    execFileSync('git', ['add', 'src/index.ts'], { cwd: repo, stdio: 'pipe' });
    execFileSync('git', ['commit', '-m', 'feat: update src'], { cwd: repo, stdio: 'pipe' });

    const headSha = execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: repo,
      encoding: 'utf8',
    }).trim();

    const scriptPath = join(ROOT, 'scripts', 'changelog-check.mjs');

    expect(() =>
      execFileSync('node', [scriptPath], {
        cwd: repo,
        env: { ...process.env, BASE_SHA: baseSha, HEAD_SHA: headSha, PR_LABELS_JSON: '[]' },
        stdio: 'pipe',
      }),
    ).toThrow();

    const bypassedOut = execFileSync('node', [scriptPath], {
      cwd: repo,
      env: {
        ...process.env,
        BASE_SHA: baseSha,
        HEAD_SHA: headSha,
        PR_LABELS_JSON: '["skip-changelog"]',
      },
      encoding: 'utf8',
    });
    expect(bypassedOut).toContain('skip-changelog');

    writeFileSync(join(repo, 'CHANGELOG.md'), '# Changelog\n\n## [Unreleased]\n- Update\n', 'utf8');
    execFileSync('git', ['add', 'CHANGELOG.md'], { cwd: repo, stdio: 'pipe' });
    execFileSync('git', ['commit', '-m', 'docs: update changelog'], { cwd: repo, stdio: 'pipe' });
    const headWithChangelog = execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: repo,
      encoding: 'utf8',
    }).trim();

    const okOut = execFileSync('node', [scriptPath], {
      cwd: repo,
      env: {
        ...process.env,
        BASE_SHA: baseSha,
        HEAD_SHA: headWithChangelog,
        PR_LABELS_JSON: '[]',
      },
      encoding: 'utf8',
    });
    expect(okOut).toContain('CHANGELOG.md updated');
  });
});
