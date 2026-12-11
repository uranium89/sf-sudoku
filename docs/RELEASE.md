# Release & Rollback Process

This document defines the repeatable, verifiable release and rollback process for `sf-sudoku`.

## Versioning Policy

`sf-sudoku` follows [Semantic Versioning 2.0.0](https://semver.org/) (`MAJOR.MINOR.PATCH`):

- **Pre-`1.0.0` (`0.MINOR.PATCH`):** Increment `MINOR` for new features or breaking changes while the app is pre-`1.0.0`; increment `PATCH` for bug fixes, security fixes, documentation/process updates, or hotfix reverts.
- **Post-`1.0.0` (`MAJOR.MINOR.PATCH`):** Increment `MAJOR` for incompatible changes, `MINOR` for backwards-compatible features, and `PATCH` for backwards-compatible fixes.
- **Pre-releases:** Optional SemVer pre-release identifiers (for example `0.3.0-rc.1`) map to pre-release GitHub Releases automatically.

### Version Single Source of Truth

All release metadata must remain synchronized in Git:

| Artifact | Required Format |
| :--- | :--- |
| `package.json` | `"version": "X.Y.Z"` |
| `package-lock.json` | Root `"version"` and `packages[""].version` matching `package.json` |
| `CHANGELOG.md` | Non-empty section headed `## [X.Y.Z] - YYYY-MM-DD` |
| Git tag | Annotated tag `vX.Y.Z` pointing to the approved `main` commit |
| `vercel.json` | `installCommand: "npm ci"`, `buildCommand: "npm run build"`, `outputDirectory: "dist"` |

`npm run release:check` (run locally via `npm run check` and in CI on every pull request) enforces this alignment automatically.

---

## Contributor Changelog Updates

Contributors add user-facing changes under `## [Unreleased]` in [CHANGELOG.md](../CHANGELOG.md) during regular feature and bug-fix PRs (see [CONTRIBUTING.md](../CONTRIBUTING.md)). Maintainers leave `## [Unreleased]` in place at the top of `CHANGELOG.md` and promote its entries into a dated release section when cutting a release.

---

## Release Workflow

### 1. Pre-flight Checks

1. Confirm all issues/PRs planned for the release are merged to `main` and passing [CI](../.github/workflows/ci.yml).
2. Review the `## [Unreleased]` section of `CHANGELOG.md` to decide the appropriate SemVer bump (`MAJOR`, `MINOR`, or `PATCH`).
3. Sync your local `main` branch:
   ```bash
   git checkout main
   git pull --ff-only origin main
   ```

### 2. Prepare the Release Branch

Create a `release/` branch following repository conventions:

```bash
git checkout -b release/vX.Y.Z
```

1. Bump the version in both `package.json` and `package-lock.json` without creating a local tag yet:
   ```bash
   npm version X.Y.Z --no-git-tag-version
   ```
2. Move the entries from `## [Unreleased]` in `CHANGELOG.md` into a new `## [X.Y.Z] - YYYY-MM-DD` section directly below it, keeping `## [Unreleased]` at the top for future PRs and grouping items under `Added`, `Changed`, `Fixed`, and `Security` as applicable.
3. Update `README.md` or `TEST_PLAN.md` if release-facing features, scripts, or test coverage changed.

### 3. Verify Locally

Run the full verification suite and generate local manifest artifacts to inspect before pushing:

```bash
npm ci
npm run check
npm run release:manifest -- --tag vX.Y.Z
```

`npm run check` executes `typecheck`, `lint`, `test`, `build`, and `release:check`.
`npm run release:manifest` writes `SHA256SUMS.txt`, `release-manifest.json`, and `RELEASE_NOTES.md` into `release-artifacts/` (gitignored).

### 4. Open Release PR (Human Approval Required)

1. Commit and push the release branch:
   ```bash
   git add package.json package-lock.json CHANGELOG.md
   git commit -m "chore: prepare vX.Y.Z release"
   git push -u origin release/vX.Y.Z
   ```
2. Open a pull request against `main` with a summary of changes, verification results, and deployment notes.
3. Wait for all CI checks to pass.
4. **Do not merge without explicit human approval.** Release PRs require human review and approval before merging to `main`.

### 5. Merge and Tag

Once the release PR is approved and merged to `main`:

1. Vercel Git Integration automatically builds and deploys `main` to production.
2. Pull the merged `main` commit and create an annotated tag (after explicit human approval to publish):
   ```bash
   git checkout main
   git pull --ff-only origin main
   git tag -a vX.Y.Z -m "Release vX.Y.Z"
   git push origin vX.Y.Z
   ```

### 6. Automated Release Verification & GitHub Release

Pushing a `v*.*.*` tag triggers [the Release workflow](file:///Users/vinhpham/Documents/Github/sf-sudoku/.github/workflows/release.yml):

1. Installs dependencies deterministically with `npm ci` on Node.js `22`.
2. Runs `npm run typecheck`, `npm run lint`, `npm test`, and `node scripts/release-check.mjs --tag "$RELEASE_TAG"`.
3. Executes **two clean builds** (`npm run build`), generates `SHA256SUMS.txt` for each build, and runs `diff -u` to prove the static build output in `dist/` is reproducible.
4. Packages a deterministic archive `sf-sudoku-vX.Y.Z.tar.gz` (sorted entries, fixed mtime `UTC 1970-01-01`, numeric owner `0:0`, `gzip -n`) along with:
   - `sf-sudoku-vX.Y.Z.tar.gz.sha256`
   - `SHA256SUMS.txt` (per-file SHA-256 digests for `dist/`)
   - `release-manifest.json` (version, tag, commit SHA, Node version, build command, file checksums)
   - `RELEASE_NOTES.md` (extracted from `CHANGELOG.md`)
5. Uploads the artifacts to the workflow run and publishes the GitHub Release for `vX.Y.Z` (refusing to overwrite an existing release).

You can also run `.github/workflows/release.yml` manually via **Actions -> Release -> Run workflow** (`workflow_dispatch`) to dry-run reproducibility checks and inspect workflow artifacts without publishing a GitHub Release.

---

## Reproducibility Verification

Anyone can reproduce and verify a release from the repository:

```bash
git checkout vX.Y.Z
npm ci
npm run check
npm run release:manifest -- --tag vX.Y.Z
```

To verify downloaded GitHub Release assets:

```bash
sha256sum -c sf-sudoku-vX.Y.Z.tar.gz.sha256
mkdir verify && tar -xzf sf-sudoku-vX.Y.Z.tar.gz -C verify
(cd verify/dist && sha256sum -c ../SHA256SUMS.txt)
```

---

## Rollback Procedures

### Scenario A: Immediate Production Rollback (Vercel)

If a newly deployed release causes a production regression, restore the previous healthy deployment immediately without rewriting Git history:

1. **Vercel CLI:**
   ```bash
   vercel rollback
   ```
   Or inspect recent deployments with `vercel ls` and promote the last known-good production deployment.
2. **Vercel Dashboard:**
   Open the `sf-sudoku` project -> **Deployments** -> locate the previous known-good production deployment -> **Promote to Production**.
3. Verify the live site works as expected, then proceed to Scenario B so Git (`main`) matches production.

### Scenario B: Forward Source Rollback via GitOps

Never force-push `main` or rewrite published history. Roll back in Git via a pull request:

1. Sync `main` and create a `hotfix/` or `bug/` branch:
   ```bash
   git checkout main
   git pull --ff-only origin main
   git checkout -b hotfix/<issue>-revert-vX-Y-Z
   ```
2. Revert the offending commit(s) on `main`:
   ```bash
   git revert <commit-sha>
   ```
   (Use `git revert -m 1 <merge-commit-sha>` if reverting a non-squashed merge commit.)
3. Run `npm run check`, open a pull request to `main`, wait for CI to pass, and merge.
4. Merging to `main` triggers Vercel production deployment with the reverted code.
5. Prepare a patch release `vX.Y.(Z+1)` documenting the rollback/fix in `CHANGELOG.md` and note in the superseded GitHub Release description that users should upgrade to `vX.Y.(Z+1)`.

### Scenario C: Failed Tag / Unpublished Release Cleanup

- Never move or overwrite a tag that has already been published as a GitHub Release or distributed externally; always issue a new patch release `vX.Y.(Z+1)`.
- If a tag push failed in CI *before* any GitHub Release was published, fix the issue via a normal PR to `main` and release under the next patch version (or only remove an unpublished tag with explicit maintainer approval).
