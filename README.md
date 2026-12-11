# sf-sudoku

A playable Sudoku web app built with a platform-independent core rules module and a browser UI layer.

## Features

- **Difficulty Levels (Easy / Medium / Hard):** Accessible level selector in the header with 9 curated puzzles (3 per level), non-repeating puzzle selection, and a confirmation prompt before discarding unfinished board progress.
- **9×9 Sudoku Grid:** Clear 3×3 box boundaries, distinct fixed clues vs. player-entered digits, and peer/selection highlights.
- **Keyboard & Pointer Input:** Click/tap cells or navigate with arrow keys; enter digits `1`–`9` via keyboard or the on-screen keypad; erase with `Backspace`, `Delete`, `0`, or `Clear`; restore initial clues with `Reset`.
- **Fixed-Clue Protection & Conflict Feedback:** Fixed clues cannot be overwritten and explain why when targeted; row, column, and 3×3 box conflicts are highlighted live without silently changing unrelated cells.
- **Completion Detection:** Recognizes a complete, valid 81-cell solution matching the current puzzle while ensuring incomplete or filled-but-invalid boards are never marked complete.

## Toolchain & Runtime

- **Runtime:** Node.js >= 20 (`engines.node`)
- **Language:** TypeScript (strict mode)
- **Bundler / Dev Server:** Vite
- **Test Runner:** Vitest (with `jsdom` for UI tests)
- **Linter:** ESLint (`typescript-eslint`)
- **CI:** GitHub Actions (`.github/workflows/ci.yml`, `.github/workflows/release.yml`)

## Project Structure

```text
.
├── .github/workflows/
│   ├── ci.yml                # Automated typecheck, lint, test, build, and release metadata checks
│   └── release.yml           # Reproducible release build, checksum manifest, and GitHub Release
├── docs/
│   └── RELEASE.md            # Versioning, release workflow, reproducibility, and rollback guide
├── scripts/
│   ├── release-check.mjs     # Validates SemVer, lockfile sync, CHANGELOG.md, and git tag
│   └── release-manifest.mjs  # Generates deterministic SHA256SUMS.txt & release-manifest.json
├── index.html                # Browser entry HTML
├── src/
│   ├── core/                 # Platform-independent Sudoku model & rules (no DOM/UI imports)
│   ├── ui/                   # Browser DOM interface, styles, and player interaction
│   └── main.ts               # Browser bootstrap entrypoint
└── tests/                    # Automated unit, architecture, release, and UI tests
```

Framework and browser DOM choices are confined to `src/ui/` and `src/main.ts`; `src/core/` stays independent of any platform or UI framework (enforced by ESLint rules and `tests/architecture.test.ts`).

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start the local development server**

   ```bash
   npm run dev
   ```

   Open the local URL printed by Vite (by default `http://localhost:5173/`).

3. **Run tests**

   ```bash
   npm test
   ```

   To generate a coverage report:

   ```bash
   npm run test:coverage
   ```

4. **Run static checks and production build**

   ```bash
   npm run check
   ```

   Individual commands:
   - `npm run typecheck` — TypeScript type checking (`tsc --noEmit`)
   - `npm run lint` — ESLint checks including core/UI import & global restrictions
   - `npm run build` — Production build output to `dist/`
   - `npm run release:check` — Verify version, lockfile, `CHANGELOG.md`, and deployment config
   - `npm run release:manifest` — Generate deterministic checksums and release notes in `release-artifacts/`
   - `npm run preview` — Serve the production build locally

## Release Process & Contributing

- See [CONTRIBUTING.md](CONTRIBUTING.md) for pull request checks, `CHANGELOG.md` (`Unreleased`) update instructions, and SemVer bump rules.
- See [docs/RELEASE.md](docs/RELEASE.md) for the Semantic Versioning policy, release checklist, reproducible artifact verification, and Vercel/Git rollback procedures.

## Changelog & Security

- **Release History:** See [CHANGELOG.md](CHANGELOG.md) for unreleased work and dated release notes.
- **Security Policy:** See [SECURITY.md](SECURITY.md) for supported versions and private vulnerability reporting instructions.

## Deployment (Vercel)

Deployment settings are committed in `vercel.json`:

- **Framework Preset:** `vite`
- **Install Command:** `npm ci`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Node.js Engine:** `>=20.0.0` (declared in `package.json`)

### Updating via Git Integration (Recommended)

The Vercel project is connected to `https://github.com/uranium89/sf-sudoku`:

- Pushing or merging to `main` triggers a production deployment.
- Opening or updating a pull request creates an isolated Vercel preview deployment.

### Local Build & Manual CLI Deployment

```bash
vercel link --yes --project sf-sudoku
vercel build --prod
vercel deploy --prod --prebuilt
```

## Known Limitations

- Ships with a curated pack of 9 puzzles (3 per difficulty level) rather than a runtime puzzle generator.
- Board progress lives in memory for the current session and resets on page reload.
- Automated UI verification runs in `jsdom`; responsive sizing and contrast were audited via CSS tokens and layout rules (`max-width: 720px` single-column mobile breakpoint).

## Follow-Up Ideas

The following enhancements remain out of current scope and are tracked as future follow-up work:

- Runtime Sudoku puzzle generator
- Candidate pencil marks (notes mode)
- Undo / redo move history
- Hint system and elapsed-time / persistence support
