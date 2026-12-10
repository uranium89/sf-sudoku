# Test Plan

Repository verification plan covering the 20 test types for `sf-sudoku`.

| # | Type | Status | Command or artifact | Reason |
| --- | --- | --- | --- | --- |
| 1 | Unit tests | run | `npm test` | Verifies core board model, rules, and architecture boundaries |
| 2 | Component tests | skip | none | No database, queue, filesystem, or HTTP boundary (pure core + client UI) |
| 3 | Functional tests | run | `npm test` (`tests/ui/board-ui.test.ts`, `tests/ui/validation-completion.test.ts`, `tests/ui/mvp-flow.test.ts`) | Exercises full end-to-end play, conflict feedback, fixed-clue protection, and completion flow |
| 4 | Contract tests | run | `npm test` (`tests/architecture.test.ts`, `tests/core/board.test.ts`, `tests/deployment.test.ts`) | Enforces core/UI boundary, board contracts, and Vercel deployment config |
| 5 | Acceptance tests | run | `npm test` (`tests/core/rules.test.ts`, `tests/ui/*.test.ts`) + live Vercel HTTP verification | Verifies #4, #5, #6, #2, and #12 acceptance criteria |
| 6 | Regression tests | skip | none | No bug fixes recorded yet |
| 7 | Smoke tests | run | `npm test` (`tests/smoke.test.ts`), `npm run build`, `vercel build --prod`, live Vercel URL check | Verifies app shell, Vite build, Vercel build output, and live deployed HTTP serving |
| 8 | Fuzz tests | covered | `tests/core/board.test.ts` | Malformed puzzle strings, jagged arrays, out-of-range digits, conflicting clues |
| 9 | Property-based tests | covered | `tests/core/rules.test.ts` | Row, column, box uniqueness and clue-preservation invariants |
| 10 | Mutation tests | skip | none | Deferred until core rules module exists in Issue #4 |
| 11 | Formal verification | skip | none | No state machine or rules algorithm yet in Issue #3 |
| 12 | Static analysis | run | `npm run typecheck` | Strict TypeScript compilation check |
| 13 | Lint tests | run | `npm run lint` | ESLint rules including core/UI import & global restrictions |
| 14 | Coverage tests | run | `npm run test:coverage` | Baseline line/branch coverage report |
| 15 | Performance tests | skip | none | Static client-side shell has no backend SLOs |
| 16 | Benchmark tests | skip | none | No solver or hot algorithm yet |
| 17 | Usability tests | run | CSS token contrast audit + keyboard navigation tests | Verifies accessible color contrast, visible selection/focus ring, and responsive layout |
| 18 | UI/UX tests | run | `npm test` (`tests/ui/*.test.ts`) | Tests 9×9 grid, 3×3 boxes, conflict indicators, completion banner, and end-to-end flow |
| 19 | Penetration tests | skip | none | Client-side static app with no server, auth, or network endpoints |
| 20 | Threat modeling | skip | none | Client-side static app with no credentials, storage, or user secrets |
