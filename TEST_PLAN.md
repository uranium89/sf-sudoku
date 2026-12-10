# Test Plan

Repository verification plan covering the 20 test types for `sf-sudoku`.

| # | Type | Status | Command or artifact | Reason |
| --- | --- | --- | --- | --- |
| 1 | Unit tests | run | `npm test` | Verifies core dimensions and architecture boundaries |
| 2 | Component tests | skip | none | No database, queue, filesystem, or HTTP boundary yet (Issue #3 setup) |
| 3 | Functional tests | skip | none | Playable Sudoku flow will be added in Issues #5 and #6 |
| 4 | Contract tests | run | `npm test` (`tests/architecture.test.ts`) | Enforces core/UI separation boundary |
| 5 | Acceptance tests | skip | none | Playable MVP acceptance scenarios arrive in Issues #4–#6 |
| 6 | Regression tests | skip | none | No bug fixes recorded yet on initial setup |
| 7 | Smoke tests | run | `npm test` (`tests/smoke.test.ts`) + `npm run build` | Verifies app shell mounts and production bundle builds |
| 8 | Fuzz tests | skip | none | No puzzle/board parser implemented yet (added in Issue #4) |
| 9 | Property-based tests | skip | none | No board rule invariants implemented yet (added in Issue #4) |
| 10 | Mutation tests | skip | none | Deferred until core rules module exists in Issue #4 |
| 11 | Formal verification | skip | none | No state machine or rules algorithm yet in Issue #3 |
| 12 | Static analysis | run | `npm run typecheck` | Strict TypeScript compilation check |
| 13 | Lint tests | run | `npm run lint` | ESLint rules including core/UI import & global restrictions |
| 14 | Coverage tests | run | `npm run test:coverage` | Baseline line/branch coverage report |
| 15 | Performance tests | skip | none | Static client-side shell has no backend SLOs |
| 16 | Benchmark tests | skip | none | No solver or hot algorithm yet |
| 17 | Usability tests | skip | none | Full playable UI arrives in Issues #5, #6, and #2 |
| 18 | UI/UX tests | skip | none | Board UI arrives in Issue #5 |
| 19 | Penetration tests | skip | none | Client-side static app with no server, auth, or network endpoints |
| 20 | Threat modeling | skip | none | Client-side static app with no credentials, storage, or user secrets |
