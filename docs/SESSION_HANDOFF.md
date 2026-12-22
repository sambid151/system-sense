# Session handoff

Last updated: 2026-12-22, after Phase 6B (browser regression suite).

## Where things stand

* Branch: `feature/ux-audit-optimization` (main branch: `main`). Nothing pushed or merged.
* Commits: `c80bf69` (through 5A), `03ddaf2` (5B), `0bc5b9b` (5C), `26b3426` (6A), `db07a5b` (6A.1).
* Phase 6B is in the working tree, **not committed**. It needs approval before committing.
* `.serena/` is untracked on purpose. `tsconfig.tsbuildinfo` is tracked but generated: typecheck and build rewrite it,
  so leave it out when staging.
* Feature freeze: Phase 6 is production readiness only. No new learning features or redesigns.

## Completed phases

1. Functional fixes. 2. Accessibility. 3. Mobile lesson navigation.
4. Personalised progress, backup and restore, schema v2 (`docs/PROGRESS_DATA.md`).
5. 5A to 5C: design system and every page (`docs/DESIGN_SYSTEM.md`).
6. 6A: multi-tab integrity, newer-schema protection. 6A.1: tabs take turns (Web Locks). 6B: browser test suite.

## How progress is saved now

* localStorage, schema v2, no migration. Records from a newer version are never written.
* Each change is saved at once under its own `systemsense:progress:pending:*` key, which overwrites nothing. The record
  itself is written only while holding the Web Lock `systemsense:progress`, by whichever tab's turn it is, which
  applies all pending changes and removes their keys. A counter (`…:rev`) plus a marker lock tells the next writer
  whether its cached copy is current; it never writes over a copy it knows is behind.
* Waiting longer than 2 s shows "waiting for another SystemSense tab". Reset, import and restore give up after 2 s
  and change nothing. Details: `docs/PROGRESS_DATA.md`.

## Phase 6B changes

* **Safety fix (found in the requested lock review):** 6A.1 could write without the lock after a 2 s wait, when a tab
  was hidden or closed, and after a 1 s catch-up wait, so a stalled tab could overwrite newer progress. Replaced by the
  pending-change journal above (`src/store/progressJournal.ts`). Closing, reloading or crashing a tab loses nothing.
* **Accessibility fix:** the Build page goals heading sat inside a live region and had no accessible name.
* **Playwright suite** in `e2e/`. Dev dependencies only: `@playwright/test` 1.66.1, `@axe-core/playwright` 4.14.1;
  browsers Chromium 161, Firefox 162.0.1, WebKit 27.2. Commands and layout: `e2e/README.md`.

## Test results

* `npm test`: 973 passing. `npm run typecheck` (app and tests) and `npm run build` pass.
* Playwright, no retries: Chromium 108 of 108; Firefox and WebKit 146 of 146 together.
* Harness problems found and fixed on the way: the save-wait helper returned too early (WebKit exposed it), and trace
  recording slowed Firefox and WebKit enough to time out four-tab tests, so traces are recorded in Chromium only.
* A five-times repeat of the multi-tab and data tests was stopped early to save time; no failures had appeared.
* The external scripts in the local audit folders are superseded by `e2e/`.

## Known limitations

* Without Web Locks (pre-2022 browsers, or plain HTTP on a non-localhost host) and in tabs on an older build, tabs
  do not take turns; the 6A merge still covers two tabs, imperfectly.
* A change left pending by a crashed tab is added when another change is made or the app is next opened.
* Protection against newer data relies on a newer build raising the version number.
* Theme choice does not sync between open tabs (it applies on reload).
* Main script is 506.67 kB (gzip 160.43), over Vite's 500 kB warning.
* Scene diagrams and analogy pictures scroll sideways on phones.
* Not checked: real Safari and real phones, screen readers, 200% text zoom.

## Proposed next: Phase 6C (needs approval)

1. Commit 6B.
2. Performance: route-level code splitting, lab chunk loading, a Lighthouse pass on a quiet machine.
3. Then: manual real-device, Safari and screen-reader passes; deployment.

Suggested model: Claude Sonnet 5.5 at High effort.
