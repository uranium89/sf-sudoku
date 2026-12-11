import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildChecksumManifest,
  extractChangelogSection,
  isValidSemver,
  normalizeTag,
  validateReleaseMetadata,
  writeReleaseManifest,
} from '../scripts/release-lib.mjs';

const ROOT = process.cwd();
const tempDirs: string[] = [];

function createTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function seedReleaseFixture(dir: string, overrides?: {
  pkgVersion?: string;
  lockVersion?: string;
  lockRootPkgVersion?: string;
  changelog?: string;
  installCommand?: string;
}): void {
  const pkgVersion = overrides?.pkgVersion ?? '1.2.3';
  const lockVersion = overrides?.lockVersion ?? pkgVersion;
  const lockRootPkgVersion = overrides?.lockRootPkgVersion ?? pkgVersion;
  const installCommand = overrides?.installCommand ?? 'npm ci';

  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify({ name: 'sf-sudoku', version: pkgVersion }, null, 2),
    'utf8',
  );
  writeFileSync(
    join(dir, 'package-lock.json'),
    JSON.stringify(
      {
        name: 'sf-sudoku',
        version: lockVersion,
        packages: { '': { name: 'sf-sudoku', version: lockRootPkgVersion } },
      },
      null,
      2,
    ),
    'utf8',
  );
  writeFileSync(
    join(dir, 'CHANGELOG.md'),
    overrides?.changelog ??
      `# Changelog\n\n## [${pkgVersion}] - 2026-12-11\n\n### Added\n- Initial release setup.\n`,
    'utf8',
  );
  writeFileSync(
    join(dir, 'vercel.json'),
    JSON.stringify(
      {
        framework: 'vite',
        installCommand,
        buildCommand: 'npm run build',
        outputDirectory: 'dist',
      },
      null,
      2,
    ),
    'utf8',
  );
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && existsSync(dir)) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('Release helpers (#27)', () => {
  it('validates SemVer 2.0.0 strings and normalizes git refs', () => {
    expect(isValidSemver('0.2.0')).toBe(true);
    expect(isValidSemver('1.0.0-rc.1')).toBe(true);
    expect(isValidSemver('1.2.3+build.5')).toBe(true);
    expect(isValidSemver('v0.2.0')).toBe(false);
    expect(isValidSemver('01.2.3')).toBe(false);
    expect(isValidSemver('1.2')).toBe(false);

    expect(normalizeTag('refs/tags/v0.2.0')).toBe('v0.2.0');
    expect(normalizeTag(' v0.2.0 ')).toBe('v0.2.0');
  });

  it('extracts matching CHANGELOG.md sections and rejects empty or missing ones', () => {
    const changelog = [
      '# Changelog',
      '',
      '## [0.2.0] - 2026-12-11',
      '',
      '### Added',
      '- Feature A',
      '',
      '## [0.1.0] - 2026-12-10',
      '',
      '### Added',
      '- Initial MVP',
    ].join('\n');

    expect(extractChangelogSection(changelog, '0.2.0')).toEqual({
      date: '2026-12-11',
      body: '### Added\n- Feature A',
    });
    expect(extractChangelogSection(changelog, '0.1.0')).toEqual({
      date: '2026-12-10',
      body: '### Added\n- Initial MVP',
    });
    expect(extractChangelogSection(changelog, '0.3.0')).toBeNull();

    const emptySection = '## [0.2.0] - 2026-12-11\n\n## [0.1.0] - 2026-12-10\n- Ok\n';
    expect(extractChangelogSection(emptySection, '0.2.0')).toBeNull();
  });

  it('validates real repository release metadata cleanly', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
      version: string;
    };
    const result = validateReleaseMetadata({
      rootDir: ROOT,
      expectedTag: `v${pkg.version}`,
    });

    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.tag).toBe(`v${pkg.version}`);
    expect(result.changelogBody.length).toBeGreaterThan(0);
  });

  it('reports mismatches in lockfile versions, changelog, vercel.json, and tags', () => {
    const dir = createTempDir('sf-sudoku-release-err-');
    seedReleaseFixture(dir, {
      pkgVersion: '1.2.3',
      lockVersion: '1.2.2',
      lockRootPkgVersion: '1.2.0',
      changelog: '# Changelog\n\n## [1.2.2] - 2026-12-10\n\n- Old\n',
      installCommand: 'npm install',
    });

    const result = validateReleaseMetadata({
      rootDir: dir,
      expectedTag: 'refs/tags/v1.2.4',
    });

    expect(result.ok).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining('package-lock.json root version'),
        expect.stringContaining('packages[""].version'),
        expect.stringContaining('CHANGELOG.md'),
        expect.stringContaining('vercel.json "installCommand"'),
        expect.stringContaining('Release tag (v1.2.4)'),
      ]),
    );
  });

  it('builds deterministic SHA-256 manifests and writes release artifacts', () => {
    const dir = createTempDir('sf-sudoku-manifest-');
    seedReleaseFixture(dir, { pkgVersion: '0.2.0' });

    const distDir = join(dir, 'dist');
    mkdirSync(join(distDir, 'assets'), { recursive: true });
    writeFileSync(join(distDir, 'index.html'), '<html></html>\n', 'utf8');
    writeFileSync(join(distDir, 'assets', 'z.js'), 'console.log(1);\n', 'utf8');
    writeFileSync(join(distDir, 'assets', 'a.css'), 'body{}\n', 'utf8');

    const first = buildChecksumManifest(distDir);
    const second = buildChecksumManifest(distDir);

    expect(first.files.map((f) => f.path)).toEqual([
      'assets/a.css',
      'assets/z.js',
      'index.html',
    ]);
    expect(first.sha256Sums).toBe(second.sha256Sums);

    const outDir = join(dir, 'out');
    const written = writeReleaseManifest({
      rootDir: dir,
      distDir,
      outDir,
      expectedTag: 'v0.2.0',
      commitSha: 'abc1234',
      nodeVersion: 'v22.0.0',
    });

    expect(existsSync(written.sha256Path)).toBe(true);
    expect(existsSync(written.manifestPath)).toBe(true);
    expect(existsSync(written.notesPath)).toBe(true);

    const manifestJson = JSON.parse(readFileSync(written.manifestPath, 'utf8')) as {
      version: string;
      tag: string;
      commitSha: string;
      files: Array<{ path: string }>;
    };
    expect(manifestJson.version).toBe('0.2.0');
    expect(manifestJson.tag).toBe('v0.2.0');
    expect(manifestJson.commitSha).toBe('abc1234');
    expect(manifestJson.files).toHaveLength(3);
  });

  it('throws when dist directory is missing or empty', () => {
    const emptyDir = createTempDir('sf-sudoku-empty-dist-');
    expect(() => buildChecksumManifest(emptyDir)).toThrow(/missing or empty/i);
    expect(() => buildChecksumManifest(join(emptyDir, 'nonexistent'))).toThrow(
      /missing or empty/i,
    );
  });
});

describe('Release CLI and CI/CD contracts (#27)', () => {
  it('runs scripts/release-check.mjs cleanly and fails on mismatched tag', () => {
    const okOut = execFileSync('node', [join(ROOT, 'scripts', 'release-check.mjs')], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    expect(okOut).toContain('Release check passed:');

    expect(() =>
      execFileSync('node', [join(ROOT, 'scripts', 'release-check.mjs'), '--tag', 'v99.99.99'], {
        cwd: ROOT,
        encoding: 'utf8',
        stdio: 'pipe',
      }),
    ).toThrow();
  });

  it('generates manifest files via scripts/release-manifest.mjs into a target directory', () => {
    const distDir = createTempDir('sf-sudoku-cli-dist-');
    const outDir = createTempDir('sf-sudoku-cli-out-');
    writeFileSync(join(distDir, 'index.html'), '<!doctype html>\n', 'utf8');

    const output = execFileSync(
      'node',
      [
        join(ROOT, 'scripts', 'release-manifest.mjs'),
        '--dist',
        distDir,
        '--out',
        outDir,
      ],
      { cwd: ROOT, encoding: 'utf8' },
    );

    expect(output).toContain('Generated release manifest');
    expect(existsSync(join(outDir, 'SHA256SUMS.txt'))).toBe(true);
    expect(existsSync(join(outDir, 'release-manifest.json'))).toBe(true);
    expect(existsSync(join(outDir, 'RELEASE_NOTES.md'))).toBe(true);
  });

  it('defines release checks in CI and reproducible GitHub Release workflow', () => {
    const ciYml = readFileSync(join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
    expect(ciYml).toContain('npm run release:check');

    const releaseYml = readFileSync(join(ROOT, '.github', 'workflows', 'release.yml'), 'utf8');
    expect(releaseYml).toContain("tags:\n      - 'v*.*.*'");
    expect(releaseYml).toContain('workflow_dispatch:');
    expect(releaseYml).toContain('npm ci');
    expect(releaseYml).toContain('scripts/release-check.mjs');
    expect(releaseYml).toContain('scripts/release-manifest.mjs');
    expect(releaseYml).toContain('diff -u');
    expect(releaseYml).toContain('--sort=name');
    expect(releaseYml).toContain('gh release create');

    const releaseDoc = readFileSync(join(ROOT, 'docs', 'RELEASE.md'), 'utf8');
    expect(releaseDoc).toContain('Semantic Versioning');
    expect(releaseDoc).toContain('vercel rollback');
    expect(releaseDoc).toContain('git revert');
    expect(releaseDoc).toContain('SHA256SUMS.txt');

    const gitignore = readFileSync(join(ROOT, '.gitignore'), 'utf8');
    expect(gitignore).toMatch(/^release-artifacts\/?$/m);
  });
});
