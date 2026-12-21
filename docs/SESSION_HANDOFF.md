# Session handoff

Last updated: 2026-12-21, after Phase 6A (data integrity).

## Where things stand

* Branch: `feature/ux-audit-optimization` (main branch: `main`). Nothing pushed or merged.
* Commits: `c80bf69` (through slice 5A), `03ddaf2` (slice 5B), `0bc5b9b` (slice 5C).
* Phase 6A is committed locally: "fix: harden persisted learning progress and schema compatibility".
* `.serena/` is untracked on purpose. `tsconfig.tsbuildinfo` is tracked but generated: typecheck and build rewrite it,
  so leave it out when staging.
* Feature freeze: Phase 6 is production readiness only. No new learning features or redesigns.

## Completed phases

1. Functional fixes. 2. Accessibility. 3. Mobile lesson navigation.
4. Personalised progress, backup and restore, schema v2 (`docs/PROGRESS_DATA.md`).
5. 5A to 5C: design system and every page (`docs/DESIGN_SYSTEM.md`).
6. 6A: multi-tab integrity and newer-schema protection (below).

## Phase 6A changes

* Fixed: any action wrote that tab's whole memory over storage, so a stale tab erased newer progress, brought back
  reset records, and an older app rewrote a newer record.
* `src/store/progress.ts` no longer uses zustand `persist`: each action applies its change to the stored record.
  New `progressStorage.ts`, `mergeProgress.ts`, `components/StorageNotice.tsx`.
* Records from a newer version are never written. Reset, import and restore delete nothing if the safety copy fails.
* Stored format and schema (v2) are unchanged; no migration.
* Behaviour is documented in `docs/PROGRESS_DATA.md` ("Several tabs", "A record from a newer version").

## Test results

* `npm test`: 954 passing (924 before, 30 added). `npm run typecheck` and `npm run build` pass.
* Browser checks in Chrome on the built site: 41 earlier, 75 from 5C and 39 two-tab/storage checks pass; all 54
  lessons, 40 labs and 5 pages at 390 and 1440 px have no overflow, console errors or axe violations.
* Scripts and screenshots are outside the repository (local audit folder `phase6a`), not part of the test suite.

## Known limitations

* **Writes at the same instant can still be lost.** localStorage has no transactions. In Chrome, deliberately
  simultaneous clicks in two tabs lost about 1% after the merge; three or four tabs lost far more. Nothing was lost
  with actions 10 ms or more apart. A guarantee needs IndexedDB (a storage migration: needs approval).
* Protection against newer data relies on a newer build raising the version number.
* A tab still running a build from before 6A keeps the old overwrite behaviour until reloaded.
* Theme choice does not sync between open tabs (it applies on reload).
* Main script is 501.84 kB (gzip 158.61), just over Vite's 500 kB warning.
* Scene diagrams and analogy pictures scroll sideways on phones.
* Not checked: Firefox, Safari, real phones, screen readers, 200% text zoom.

## Proposed next: Phase 6B (needs approval)

1. Commit 6A.
2. Move the browser and axe checks into the repository (needs a Playwright test dependency).
3. Include Firefox and WebKit, above all for the two-tab checks.

Later: performance (route-level splitting, lab chunk loading), manual device and screen reader passes, deployment.

Suggested model: Claude Sonnet 5.5 at High effort.
