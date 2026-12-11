# Changelog

All notable changes to `sf-sudoku` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html)
(see [docs/RELEASE.md](docs/RELEASE.md) for version bump rules).

## [Unreleased]

### Added
- **Repeatable Release Pipeline (`#27` / PR `#28`):** Added `scripts/release-check.mjs`, `scripts/release-manifest.mjs`, `.github/workflows/release.yml` reproducible build/GitHub Release automation, and `docs/RELEASE.md` versioning and rollback guide.

### Changed
- **Changelog Structure (`#31`):** Documented Keep a Changelog and Semantic Versioning policies and added the `Unreleased` section above released versions.

## [0.2.0] - 2026-12-11

### Added
- **Difficulty Levels Core Model (`#14` / PR `#20`):** Defined `DIFFICULTIES` (`'easy' | 'medium' | 'hard'`) and level-tagged `SudokuPuzzleDefinition` in `src/core/`.
- **Curated Puzzle Pack (`#15` / PR `#21`):** Added 9 curated puzzles (3 Easy, 3 Medium, 3 Hard) with verified unique solutions and `DIFFICULTY_CLUE_RANGES` (`easy`: 36–45, `medium`: 28–35, `hard`: 22–27).
- **Non-Repeating Puzzle Selection (`#16` / PR `#22`):** Added `getPuzzlesByDifficulty` and `pickPuzzle(level, options)` to select matching puzzles while avoiding consecutive repeats when alternatives exist.
- **Accessible Level Selector UI (`#17` / PR `#23`):** Added an Easy / Medium / Hard selector with `aria-pressed` state, arrow-key navigation, 44px touch targets, and responsive 3-column layout at `max-width: 720px`.
- **New Game on Level Change (`#18` / PR `#24`):** Added `hasPlayerProgress(board)` and wired difficulty switching to load a new puzzle and reset the board, showing an inline `role="alertdialog"` confirmation before discarding unfinished progress.
- **Difficulty Level Test Suite (`#19` / PR `#25`):** Added solver-backed uniqueness/clue-range tests, `pickPuzzle` edge-case coverage, and `jsdom` UI tests for level selection, confirmation cancellation/confirmation, and completion transitions.

## [0.1.0] - 2026-12-10

### Added
- **Project Foundation (`#3` / PR `#7`):** TypeScript strict setup, Vite build, Vitest (`jsdom`), ESLint boundary rules, and GitHub Actions CI workflow.
- **Sudoku Core Engine (`#4` / PR `#8`):** Platform-independent 9×9 board model, clue protection, and row/column/3×3 box rule validation (`src/core/`).
- **Playable UI & Validation (`#5`, `#6`, `#2` / PRs `#9`, `#10`, `#11`):** Interactive 9×9 grid, on-screen keypad, keyboard navigation, live conflict highlighting, fixed-clue lock messages, and completion banner.
- **Vercel Deployment (`#12` / PR `#13`):** Committed `vercel.json` configuration and deployment documentation.
