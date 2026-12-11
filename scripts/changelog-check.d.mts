export interface ChangelogCheckResult {
  ok: boolean;
  skipped: boolean;
  reason: string;
}

export function evaluateChangelogCheck(input: {
  changedFiles: string[];
  labels?: string[];
}): ChangelogCheckResult;

export function parseLabelsJson(rawJson: string | undefined): string[];
