import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, posix, relative, sep } from 'node:path';

const SEMVER_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Check whether a string conforms to Semantic Versioning 2.0.0.
 *
 * @param {string} version
 * @returns {boolean}
 */
export function isValidSemver(version) {
  return typeof version === 'string' && SEMVER_PATTERN.test(version);
}

/**
 * Normalize a git tag or ref name (e.g. `refs/tags/v0.2.0` -> `v0.2.0`).
 *
 * @param {string} rawTag
 * @returns {string}
 */
export function normalizeTag(rawTag) {
  return rawTag.replace(/^refs\/tags\//, '').trim();
}

/**
 * Escape special regex characters in a literal string.
 *
 * @param {string} value
 * @returns {string}
 */
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Extract the release date and markdown body for a version from CHANGELOG.md.
 * Expects a heading formatted as `## [X.Y.Z] - YYYY-MM-DD`.
 *
 * @param {string} changelogText
 * @param {string} version
 * @returns {{ date: string, body: string } | null}
 */
export function extractChangelogSection(changelogText, version) {
  if (!changelogText || !version) {
    return null;
  }

  const escapedVersion = escapeRegExp(version);
  const headingRegex = new RegExp(
    `^##\\s+\\[${escapedVersion}\\]\\s+-\\s+(\\d{4}-\\d{2}-\\d{2})\\s*$`,
    'm',
  );
  const match = headingRegex.exec(changelogText);
  if (!match || match[1] === undefined) {
    return null;
  }

  const date = match[1];
  if (!ISO_DATE_PATTERN.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    return null;
  }

  const sectionStart = match.index + match[0].length;
  const rest = changelogText.slice(sectionStart);
  const nextHeadingMatch = /^##\s+\[/m.exec(rest);
  const rawBody = nextHeadingMatch ? rest.slice(0, nextHeadingMatch.index) : rest;
  const body = rawBody.trim();

  if (!body) {
    return null;
  }

  return { date, body };
}

/**
 * Safely read and parse a JSON file, returning an error message if missing or malformed.
 *
 * @param {string} filePath
 * @param {string} label
 * @returns {{ data: Record<string, unknown> | null, error: string | null }}
 */
function readJsonFile(filePath, label) {
  if (!existsSync(filePath)) {
    return { data: null, error: `Missing required file: ${label}` };
  }

  try {
    const parsed = JSON.parse(readFileSync(filePath, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { data: null, error: `${label} must contain a JSON object` };
    }
    return { data: parsed, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { data: null, error: `Failed to parse ${label}: ${message}` };
  }
}

/**
 * Validate release metadata across package.json, package-lock.json, CHANGELOG.md,
 * vercel.json, and an optional git tag.
 *
 * @param {{ rootDir?: string, expectedTag?: string }} [options]
 */
export function validateReleaseMetadata(options = {}) {
  const rootDir = options.rootDir ?? process.cwd();
  const expectedTag = options.expectedTag ? normalizeTag(options.expectedTag) : '';
  const errors = [];

  const pkgResult = readJsonFile(join(rootDir, 'package.json'), 'package.json');
  if (pkgResult.error) errors.push(pkgResult.error);

  const lockResult = readJsonFile(join(rootDir, 'package-lock.json'), 'package-lock.json');
  if (lockResult.error) errors.push(lockResult.error);

  const vercelResult = readJsonFile(join(rootDir, 'vercel.json'), 'vercel.json');
  if (vercelResult.error) errors.push(vercelResult.error);

  const pkg = pkgResult.data;
  const name = typeof pkg?.name === 'string' ? pkg.name : '';
  const version = typeof pkg?.version === 'string' ? pkg.version : '';

  if (pkg) {
    if (!name) {
      errors.push('package.json must define a non-empty "name".');
    }
    if (!isValidSemver(version)) {
      errors.push(`package.json "version" (${JSON.stringify(version)}) is not valid SemVer.`);
    }
  }

  const lock = lockResult.data;
  if (lock && isValidSemver(version)) {
    if (lock.version !== version) {
      errors.push(
        `package-lock.json root version (${String(lock.version)}) does not match package.json (${version}).`,
      );
    }

    const packages = lock.packages;
    const rootPackage =
      packages && typeof packages === 'object' && !Array.isArray(packages)
        ? /** @type {Record<string, unknown>} */ (packages)['']
        : undefined;
    const rootLockVersion =
      rootPackage && typeof rootPackage === 'object' && !Array.isArray(rootPackage)
        ? /** @type {Record<string, unknown>} */ (rootPackage).version
        : undefined;

    if (rootLockVersion !== version) {
      errors.push(
        `package-lock.json packages[""].version (${String(rootLockVersion)}) does not match package.json (${version}).`,
      );
    }
  }

  let changelogDate = '';
  let changelogBody = '';
  const changelogPath = join(rootDir, 'CHANGELOG.md');
  if (!existsSync(changelogPath)) {
    errors.push('Missing required file: CHANGELOG.md');
  } else if (isValidSemver(version)) {
    const changelogText = readFileSync(changelogPath, 'utf8');
    const section = extractChangelogSection(changelogText, version);
    if (!section) {
      errors.push(
        `CHANGELOG.md must contain a non-empty "## [${version}] - YYYY-MM-DD" release section.`,
      );
    } else {
      changelogDate = section.date;
      changelogBody = section.body;
    }
  }

  const vercel = vercelResult.data;
  if (vercel) {
    if (vercel.installCommand !== 'npm ci') {
      errors.push(
        `vercel.json "installCommand" must be "npm ci" for reproducible installs (got ${JSON.stringify(vercel.installCommand)}).`,
      );
    }
    if (vercel.buildCommand !== 'npm run build') {
      errors.push(
        `vercel.json "buildCommand" must be "npm run build" (got ${JSON.stringify(vercel.buildCommand)}).`,
      );
    }
    if (vercel.outputDirectory !== 'dist') {
      errors.push(
        `vercel.json "outputDirectory" must be "dist" (got ${JSON.stringify(vercel.outputDirectory)}).`,
      );
    }
  }

  const expectedVersionTag = version ? `v${version}` : '';
  if (expectedTag && isValidSemver(version) && expectedTag !== expectedVersionTag) {
    errors.push(
      `Release tag (${expectedTag}) does not match package.json version (${expectedVersionTag}).`,
    );
  }

  return {
    ok: errors.length === 0,
    name,
    version,
    tag: expectedVersionTag,
    changelogDate,
    changelogBody,
    errors,
  };
}

/**
 * Recursively collect files in deterministic lexicographical POSIX path order.
 *
 * @param {string} dirPath
 * @param {string} [rootPath]
 * @returns {string[]}
 */
export function collectFilesDeterministic(dirPath, rootPath = dirPath) {
  if (!existsSync(dirPath)) {
    return [];
  }

  const entries = readdirSync(dirPath, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFilesDeterministic(fullPath, rootPath));
    } else if (entry.isFile()) {
      const rel = relative(rootPath, fullPath).split(sep).join(posix.sep);
      files.push(rel);
    }
  }

  files.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return files;
}

/**
 * Compute SHA-256 hex digest for a file.
 *
 * @param {string} filePath
 * @returns {string}
 */
export function computeSha256(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

/**
 * Build deterministic SHA-256 file entries and SHA256SUMS.txt content for a directory.
 *
 * @param {string} distDir
 */
export function buildChecksumManifest(distDir) {
  const relativePaths = collectFilesDeterministic(distDir);
  if (relativePaths.length === 0) {
    throw new Error(`Build output directory is missing or empty: ${distDir}`);
  }

  const files = relativePaths.map((relPath) => {
    const fullPath = join(distDir, relPath);
    const { size } = statSync(fullPath);
    const sha256 = computeSha256(fullPath);
    return {
      path: relPath,
      bytes: size,
      sha256,
    };
  });

  const sha256Sums = files.map((entry) => `${entry.sha256}  ${entry.path}`).join('\n') + '\n';
  return { files, sha256Sums };
}

/**
 * Write reproducible release manifest files (SHA256SUMS.txt, release-manifest.json,
 * and RELEASE_NOTES.md) after validating release metadata and dist/ output.
 *
 * @param {{
 *   rootDir?: string,
 *   distDir?: string,
 *   outDir?: string,
 *   expectedTag?: string,
 *   commitSha?: string,
 *   nodeVersion?: string,
 * }} [options]
 */
export function writeReleaseManifest(options = {}) {
  const rootDir = options.rootDir ?? process.cwd();
  const distDir = options.distDir ?? join(rootDir, 'dist');
  const outDir = options.outDir ?? join(rootDir, 'release-artifacts');
  const commitSha = options.commitSha ?? 'unknown';
  const nodeVersion = options.nodeVersion ?? process.version;

  const metadata = validateReleaseMetadata({
    rootDir,
    expectedTag: options.expectedTag,
  });

  if (!metadata.ok) {
    throw new Error(`Release validation failed:\n- ${metadata.errors.join('\n- ')}`);
  }

  const { files, sha256Sums } = buildChecksumManifest(distDir);

  mkdirSync(outDir, { recursive: true });

  const manifest = {
    name: metadata.name,
    version: metadata.version,
    tag: metadata.tag,
    changelogDate: metadata.changelogDate,
    commitSha,
    nodeVersion,
    buildCommand: 'npm run build',
    files,
  };

  const releaseNotes = `## ${metadata.name} ${metadata.tag} (${metadata.changelogDate})\n\n${metadata.changelogBody}\n`;

  const sha256Path = join(outDir, 'SHA256SUMS.txt');
  const manifestPath = join(outDir, 'release-manifest.json');
  const notesPath = join(outDir, 'RELEASE_NOTES.md');

  writeFileSync(sha256Path, sha256Sums, 'utf8');
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  writeFileSync(notesPath, releaseNotes, 'utf8');

  return {
    metadata,
    manifest,
    sha256Path,
    manifestPath,
    notesPath,
  };
}
