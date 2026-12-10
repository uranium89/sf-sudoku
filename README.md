# sf-sudoku

A playable Sudoku MVP built with a platform-independent core rules module and a browser UI layer.

## Toolchain & Runtime

- **Runtime:** Node.js >= 20 (`engines.node`)
- **Language:** TypeScript (strict mode)
- **Bundler / Dev Server:** Vite
- **Test Runner:** Vitest (with `jsdom` for UI tests)
- **Linter:** ESLint (`typescript-eslint`)
- **CI:** GitHub Actions (`.github/workflows/ci.yml`)

## Project Structure

```text
.
├── .github/workflows/ci.yml  # Automated typecheck, lint, test, and build checks
├── index.html                # Browser entry HTML
├── src/
│   ├── core/                 # Platform-independent Sudoku model & rules (no DOM/UI imports)
│   ├── ui/                   # Browser DOM interface and player interaction
│   └── main.ts               # Browser bootstrap entrypoint
└── tests/                    # Automated unit, architecture, and UI tests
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

3. **Run tests**

   ```bash
   npm test
   ```

4. **Run static checks and production build**

   ```bash
   npm run check
   ```

   Individual commands:
   - `npm run typecheck` — TypeScript type checking (`tsc --noEmit`)
   - `npm run lint` — ESLint checks including core/UI boundary rules
   - `npm run build` — Production build output to `dist/`
   - `npm run preview` — Serve the production build locally
