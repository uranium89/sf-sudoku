import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { writeReleaseManifest } from './release-lib.mjs';

/**
 * Parse CLI arguments for release manifest generation.
 *
 * @param {string[]} argv
 */
function parseArgs(argv) {
  let expectedTag = '';
  let rootDir = process.cwd();
  let distDir = '';
  let outDir = '';

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--tag' && argv[i + 1]) {
      expectedTag = argv[i + 1];
      i += 1;
    } else if (arg === '--root' && argv[i + 1]) {
      rootDir = resolve(argv[i + 1]);
      i += 1;
    } else if (arg === '--dist' && argv[i + 1]) {
      distDir = resolve(argv[i + 1]);
      i += 1;
    } else if (arg === '--out' && argv[i + 1]) {
      outDir = resolve(argv[i + 1]);
      i += 1;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node scripts/release-manifest.mjs [--tag vX.Y.Z] [--root <dir>] [--dist <dir>] [--out <dir>]',
      );
      process.exit(0);
    } else {
      console.error(`Unknown or incomplete argument: ${arg}`);
      process.exit(2);
    }
  }

  return {
    expectedTag,
    rootDir,
    distDir: distDir || resolve(rootDir, 'dist'),
    outDir: outDir || resolve(rootDir, 'release-artifacts'),
  };
}

function resolveCommitSha(rootDir) {
  if (process.env.GITHUB_SHA) {
    return process.env.GITHUB_SHA;
  }

  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: rootDir,
      encoding: 'utf8',
    }).trim();
  } catch {
    return 'unknown';
  }
}

const { expectedTag, rootDir, distDir, outDir } = parseArgs(process.argv.slice(2));
const commitSha = resolveCommitSha(rootDir);

const { metadata, manifest, sha256Path, manifestPath, notesPath } = writeReleaseManifest({
  rootDir,
  distDir,
  outDir,
  expectedTag,
  commitSha,
});

console.log(
  `Generated release manifest for ${metadata.name} ${metadata.tag} (${manifest.files.length} files):`,
);
console.log(`- ${sha256Path}`);
console.log(`- ${manifestPath}`);
console.log(`- ${notesPath}`);
