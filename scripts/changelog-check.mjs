import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Evaluate whether a pull request satisfies the changelog policy.
 *
 * @param {{ changedFiles: string[], labels?: string[] }} input
 * @returns {{ ok: boolean, skipped: boolean, reason: string }}
 */
export function evaluateChangelogCheck({ changedFiles, labels = [] }) {
  if (labels.includes('skip-changelog')) {
    return {
      ok: true,
      skipped: true,
      reason: 'Changelog check bypassed via "skip-changelog" label.',
    };
  }

  const normalizedFiles = changedFiles.map((file) => file.replaceAll('\\', '/').trim()).filter(Boolean);
  const hasSrcChange = normalizedFiles.some((file) => file.startsWith('src/'));
  const hasChangelogChange = normalizedFiles.includes('CHANGELOG.md');

  if (hasSrcChange && !hasChangelogChange) {
    return {
      ok: false,
      skipped: false,
      reason:
        'Pull request modifies files under src/ without updating CHANGELOG.md. Add an entry under "## [Unreleased]" or apply the "skip-changelog" label.',
    };
  }

  return {
    ok: true,
    skipped: false,
    reason: hasSrcChange
      ? 'CHANGELOG.md updated alongside src/ changes.'
      : 'No src/ changes detected.',
  };
}

/**
 * Parse PR labels JSON from environment variable.
 *
 * @param {string | undefined} rawJson
 * @returns {string[]}
 */
export function parseLabelsJson(rawJson) {
  if (!rawJson) {
    return [];
  }

  const parsed = JSON.parse(rawJson);
  if (!Array.isArray(parsed)) {
    throw new Error('PR_LABELS_JSON must be a JSON array of label names.');
  }
  return parsed.filter((item) => typeof item === 'string');
}

/**
 * Collect changed files between base and head commits via git diff.
 *
 * @param {string} baseSha
 * @param {string} headSha
 * @returns {string[]}
 */
function getGitChangedFiles(baseSha, headSha) {
  const output = execFileSync('git', ['diff', '--name-only', `${baseSha}...${headSha}`], {
    encoding: 'utf8',
  });
  return output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function main() {
  const baseSha = process.env.BASE_SHA ?? '';
  const headSha = process.env.HEAD_SHA ?? 'HEAD';
  const labels = parseLabelsJson(process.env.PR_LABELS_JSON);

  if (!baseSha) {
    console.error('BASE_SHA environment variable is required.');
    process.exit(2);
  }

  const changedFiles = getGitChangedFiles(baseSha, headSha);
  const result = evaluateChangelogCheck({ changedFiles, labels });

  if (!result.ok) {
    console.error(`::error::${result.reason}`);
    process.exit(1);
  }

  console.log(result.reason);
}

const isMainModule =
  process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  main();
}
