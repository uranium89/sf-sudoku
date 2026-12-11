export function isValidSemver(version: string): boolean;

export function normalizeTag(rawTag: string): string;

export interface ChangelogSection {
  date: string;
  body: string;
}

export function extractChangelogSection(
  changelogText: string,
  version: string,
): ChangelogSection | null;

export interface ReleaseValidationResult {
  ok: boolean;
  name: string;
  version: string;
  tag: string;
  changelogDate: string;
  changelogBody: string;
  errors: string[];
}

export function validateReleaseMetadata(options?: {
  rootDir?: string;
  expectedTag?: string;
}): ReleaseValidationResult;

export function collectFilesDeterministic(dirPath: string, rootPath?: string): string[];

export function computeSha256(filePath: string): string;

export interface ChecksumEntry {
  path: string;
  bytes: number;
  sha256: string;
}

export function buildChecksumManifest(distDir: string): {
  files: ChecksumEntry[];
  sha256Sums: string;
};

export interface ReleaseManifest {
  name: string;
  version: string;
  tag: string;
  changelogDate: string;
  commitSha: string;
  nodeVersion: string;
  buildCommand: string;
  files: ChecksumEntry[];
}

export function writeReleaseManifest(options?: {
  rootDir?: string;
  distDir?: string;
  outDir?: string;
  expectedTag?: string;
  commitSha?: string;
  nodeVersion?: string;
}): {
  metadata: ReleaseValidationResult;
  manifest: ReleaseManifest;
  sha256Path: string;
  manifestPath: string;
  notesPath: string;
};
