# Test Plan

Repository verification plan covering the 20 test types for `sf-sudoku`.

| # | Type | Status | Command or artifact | Reason |
| --- | --- | --- | --- | --- |
| 1 | Unit tests | run | `npm test` (`tests/core/*.test.ts`) | Verifies core board model, rules, curated puzzle pack, non-repeating selection, and architecture boundaries |
| 2 | Component tests | skip | none | No database, queue, filesystem, or HTTP boundary (pure core + client UI) |
| 3 | Functional tests | run | `npm test` (`tests/ui/board-ui.test.ts`, `tests/ui/validation-completion.test.ts`, `tests/ui/mvp-flow.test.ts`, `tests/ui/level-selector.test.ts`, `tests/ui/level-change.test.ts`) | Exercises full play flow, conflict feedback, fixed-clue protection, difficulty switching, confirmation prompts, and completion flow |
| 4 | Contract tests | run | `npm test` (`tests/architecture.test.ts`, `tests/core/board.test.ts`, `tests/deployment.test.ts`, `tests/release.test.ts`) | Enforces core/UI boundary, board contracts, Vercel deployment config, and release metadata/workflow contracts |
| 5 | Acceptance tests | run | `npm test` (`tests/core/*.test.ts`, `tests/ui/*.test.ts`) | Verifies MVP and v0.2 Difficulty Levels acceptance criteria |
| 6 | Regression tests | run | `npm test` (`tests/ui/level-change.test.ts`, `tests/core/puzzles.test.ts`) | Guards repeat-avoidance, confirmation dismissal, and completion-to-next-level resets |
| 7 | Smoke tests | run | `npm test` (`tests/smoke.test.ts`), `npm run build` | Verifies app shell mounting and Vite production bundle |
| 8 | Fuzz tests | covered | `tests/core/board.test.ts` | Malformed puzzle strings, jagged arrays, out-of-range digits, conflicting clues |
| 9 | Property-based tests | covered | `tests/core/rules.test.ts`, `tests/core/puzzles.test.ts` | Row/column/box uniqueness, clue-range bounds, and unique-solution invariants across curated puzzles |
| 10 | Mutation tests | skip | none | Not configured in toolchain |
| 11 | Formal verification | skip | none | Not applicable to current scope |
| 12 | Static analysis | run | `npm run typecheck` | Strict TypeScript compilation check |
| 13 | Lint tests | run | `npm run lint` | ESLint rules including core/UI import & global restrictions |
| 14 | Coverage tests | run | `npm run test:coverage` | Statement/branch coverage verification across core and UI |
| 15 | Performance tests | skip | none | Static client-side shell has no backend SLOs |
| 16 | Benchmark tests | skip | none | No runtime puzzle generator or heavy solver in production bundle |
| 17 | Usability tests | run | CSS token contrast & breakpoint checks (`tests/ui/level-selector.test.ts`) + keyboard navigation tests | Verifies accessible color contrast, visible selection/focus ring, ARIA attributes, and `max-width: 720px` responsive layout |
| 18 | UI/UX tests | run | `npm test` (`tests/ui/*.test.ts`) | Tests 9×9 grid, 3×3 boxes, difficulty selector, confirmation dialog, conflict indicators, and completion banner |
| 19 | Penetration tests | skip | none | Client-side static app with no server, auth, or network endpoints |
| 20 | Threat modeling | skip | none | Client-side static app with no credentials, storage, or user secrets |
