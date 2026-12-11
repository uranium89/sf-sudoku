# Contributing to sf-sudoku

Thank you for contributing to `sf-sudoku`!

## Development Checks

Before opening a pull request, run the full verification suite locally:

```bash
npm ci
npm run check
```

`npm run check` runs TypeScript type checking, ESLint (including core/UI architecture boundaries), Vitest, the production Vite build, and release metadata validation (`scripts/release-check.mjs`).

## Updating `CHANGELOG.md`

Every user-facing pull request (changes to `src/`, UI behavior, public configuration, or user-visible bug fixes) must add an entry under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/):

- Place entries under the appropriate subsection (`Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, or `Security`).
- Reference the issue and/or PR number concisely (for example, `- **Feature Name (\`#42\`):** Short user-facing summary.`).
- Do **not** modify already-published version sections (`## [X.Y.Z] - YYYY-MM-DD`).
- Documentation-only, internal refactoring, or CI-only PRs that have no user-facing impact may omit a changelog entry if not needed.

## Versioning Policy (SemVer)

`sf-sudoku` follows [Semantic Versioning 2.0.0](https://semver.org/) (`MAJOR.MINOR.PATCH`). See [docs/RELEASE.md](docs/RELEASE.md#versioning-policy) for the full release policy and bump rules:

- **Pre-`1.0.0` (`0.MINOR.PATCH`):** Bump `MINOR` for new features or breaking changes; bump `PATCH` for bug fixes, security patches, and documentation/process updates.
- **Post-`1.0.0` (`MAJOR.MINOR.PATCH`):** Bump `MAJOR` for incompatible changes, `MINOR` for backwards-compatible features, and `PATCH` for backwards-compatible fixes.

## Cutting a Release

Maintainers promote `## [Unreleased]` into a dated `## [X.Y.Z] - YYYY-MM-DD` section, tag `vX.Y.Z`, and publish the GitHub Release via the workflow documented in [docs/RELEASE.md](docs/RELEASE.md).
