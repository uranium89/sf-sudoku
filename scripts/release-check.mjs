import { resolve } from 'node:path';
import { validateReleaseMetadata } from './release-lib.mjs';

/**
 * Parse CLI arguments (`--tag <tag>`, `--root <dir>`).
 *
 * @param {string[]} argv
 */
function parseArgs(argv) {
  let expectedTag = '';
  let rootDir = process.cwd();

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--tag' && argv[i + 1]) {
      expectedTag = argv[i + 1];
      i += 1;
    } else if (arg === '--root' && argv[i + 1]) {
      rootDir = resolve(argv[i + 1]);
      i += 1;
    } else if (arg === '--help' || arg === '-h') {
      console.log('Usage: node scripts/release-check.mjs [--tag vX.Y.Z] [--root <dir>]');
      process.exit(0);
    } else {
      console.error(`Unknown or incomplete argument: ${arg}`);
      process.exit(2);
    }
  }

  return { expectedTag, rootDir };
}

const { expectedTag, rootDir } = parseArgs(process.argv.slice(2));
const result = validateReleaseMetadata({ rootDir, expectedTag });

if (!result.ok) {
  console.error('Release check failed:');
  for (const error of result.errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(
  `Release check passed: ${result.name} ${result.tag} (CHANGELOG ${result.changelogDate})`,
);
