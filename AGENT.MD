You are working in this repository. Your task is to work through all open GitHub issues
in dependency order, implementing each one following GitOps practices.

## Branch types
Choose the branch prefix from the issue's labels, title, and content:

| Issue type                          | Branch prefix | Commit type |
|-------------------------------------|---------------|-------------|
| New feature or enhancement          | `feat/`       | `feat`      |
| Defect or regression                | `bug/`        | `fix`       |
| Urgent production fix               | `hotfix/`     | `fix`       |
| CI/CD pipeline, workflows           | `ci/`         | `ci`        |
| Release prep, versioning, changelog | `release/`    | `chore`     |
| Build system, dependencies          | `build/`      | `build`     |
| Infrastructure / deployment config  | `infra/`      | `chore`     |
| Refactor without behavior change    | `refactor/`   | `refactor`  |
| Performance improvement             | `perf/`       | `perf`      |
| Tests only                          | `test/`       | `test`      |
| Documentation                       | `docs/`       | `docs`      |
| Maintenance / anything else         | `chore/`      | `chore`     |

If an issue fits more than one type, pick the primary intent. If it fits none, use
`chore/` and flag it in the plan.

## Step 1: Discover and plan
1. List all open issues (e.g. `gh issue list --state open --limit 200 --json number,title,body,labels`).
2. For each issue, identify dependencies: explicit references ("blocked by #12",
   "depends on #5"), task lists, linked issues, and implicit dependencies
   (shared code, schema, pipeline, or API changes).
3. Classify each issue using the branch types table above.
4. Build a dependency graph and produce an ordered execution plan: issues with no
   dependencies first, and no issue before its blockers. Flag any cycles or
   ambiguities and ask me before proceeding.
5. Show me the plan (issue number, type, proposed branch name, dependencies) and wait
   for my approval before implementing anything.

## Step 2: Implement one issue at a time (GitOps workflow)
For each issue in order:
1. Sync with the main branch and create a branch: `<type>/<issue-number>-<short-slug>`
   (e.g. `feat/12-token-refresh`, `bug/34-null-user-crash`, `ci/41-add-lint-workflow`,
   `release/50-v1-2-0`).
2. Implement the change, keeping scope limited to that issue.
3. Add or update tests where applicable, and run the linter and test suite locally.
   Fix failures.
4. Update any declarative config the change affects (manifests, Helm charts,
   Terraform, CI/CD pipelines). Git is the single source of truth, so make no manual
   or out-of-band changes to environments.
5. Commit with Conventional Commits using the commit type from the table and
   reference the issue (e.g. `ci: add lint workflow (#41)`,
   `fix(api): handle null user (#34)`).
6. Push the branch and open a pull request that includes `Closes #<number>`, a summary
   of changes, how it was tested, and any deployment notes.
7. Wait for CI to pass and for review/merge. Do not merge your own PR or push directly
   to main unless I tell you to.
8. Once merged and the GitOps controller (e.g. Argo CD / Flux) has reconciled, confirm
   the issue is closed, then move to the next one.

## Rules
- Never start an issue until all its dependencies are merged.
- Branch names must always follow `<type>/<issue-number>-<short-slug>` using a type
  from the table.
- For `release/` issues, do not tag or publish a release unless the issue explicitly
  says to and I approve.
- If an issue is unclear, blocked, or too large, comment on it, skip it, and report it to me.
- After each issue, give a short status: done, in progress, blocked, remaining.
- At the end, summarize all PRs, skipped issues, and follow-up work.