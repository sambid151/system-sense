# Session handoff

Last updated: 2026-12-22, after Phase 6C (performance).

## Where things stand

* Branch: `feature/ux-audit-optimization` (main branch: `main`). Nothing pushed or merged.
* Commits: `c80bf69` (through 5A), `03ddaf2` (5B), `0bc5b9b` (5C), `26b3426` (6A), `db07a5b` (6A.1), `59c7b3f` (6B).
* Phase 6C is in the working tree, **not committed**. It needs approval before committing.
* `.serena/` is untracked on purpose. `tsconfig.tsbuildinfo` is tracked but generated: typecheck and build rewrite it,
  so leave it out when staging.
* Feature freeze: Phase 6 is production readiness only. No new learning features or redesigns.

## Completed phases

1. Functional fixes. 2. Accessibility. 3. Mobile lesson navigation.
4. Personalised progress, backup and restore, schema v2 (`docs/PROGRESS_DATA.md`).
5. 5A to 5C: design system and every page (`docs/DESIGN_SYSTEM.md`).
6. 6A: multi-tab integrity, newer-schema protection. 6A.1: tabs take turns (Web Locks). 6B: browser test suite.
7. 6C: performance. Smaller first download, lower main-thread time on lessons and labs.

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
* Main script is 502.19 kB (gzip 159.84), still over Vite's 500 kB warning. Route-level splitting was tried and
  reverted: see Phase 6C below.
* Scene diagrams and analogy pictures scroll sideways on phones.
* Not checked: real Safari and real phones, screen readers, 200% text zoom.

## Phase 6C changes

Three changes, each measured:

* **A lab no longer downloads its lesson's text.** The analogy pictures sit in a panel that starts closed, so the
  module's content is fetched only when that panel is opened or pointed at. Opening a lab transfers about 48 kB less.
* **Search loads when search is wanted.** The dialog carries the index of every lesson, lab and glossary term; it is
  now its own 5.4 kB chunk, fetched on the first Ctrl+K, hover or focus of the search button.
* **Two small modules split out** so pages that need only a section name or the scenario list stop pulling in the
  whole lesson renderer or the capacity model (`components/lesson/toc.ts`, `lib/buildScenarios.ts`).

Also removed two exports nothing used (`useHeld`, `clearBackup`).

### What was tried and reverted

Route-level code splitting (one chunk per page, lazy-loaded) cut the entry bundle 21%, to 389 kB. It was reverted:
measured against the same baseline it made five of six pages worse, because the page's own code then arrives in a
second round trip. Mobile LCP on a lesson went 0.84 s to 3.17 s and CLS 0 to 0.11, and a placeholder tall enough to
hold the footer still became the largest paint itself. The approved 20% entry-bundle target is not reachable this way
on this app; it would need the page chunks preloaded from the HTML, which this build does not do. The reverted work
is kept under `c:\tmp\systemsense-baseline\phase6c\` (App.tsx, main.tsx, Layout.tsx, routes.ts, RouteBoundary.tsx).

### Results

Lighthouse 13.9.1, headless Chrome, mobile preset, simulated throttling, local gzip server. Medians of four
interleaved runs per side, taken back to back on one machine, because scores drift by 5-10 points between sittings.

| Page (mobile) | Performance | LCP | TBT |
| --- | --- | --- | --- |
| Lesson | 81.5 → 87 | 0.79 → 0.78 s | 753 → 527 ms |
| Lab | 86.5 → 93 | 2.95 → 2.39 s | 344 → 257 ms |

Entry 506.67 → 502.19 kB raw, 160.43 → 159.84 kB gzip. CLS stayed 0. Accessibility stayed 100 on every page scanned.

### Dependency security

`npm audit` reports 3 advisories, all through `vitest` 3.2.7, all development-only: `tinypool` <=2.1.1 (2 critical,
prototype-pollution to RCE in worker options) and `@vitest/mocker` <=4.1.11 (moderate, path traversal and code
injection via mock registration). Neither ships in the built site: `npm audit --omit=dev` reports zero. Remediation
is `vitest` 5.1.2, a major upgrade needing `@types/node` 22+ and new peer packages; not done, as major upgrades need
separate approval. Exposure is limited to running the test suite on untrusted test files.

## Proposed next: Phase 6D (needs approval)

1. Commit 6C.
2. If the bundle still matters: route splitting *with* page chunks preloaded from the HTML, so there is no second
   round trip. Measure before keeping.
3. Manual real-device, Safari and screen-reader passes; deployment.

Suggested model: Claude Sonnet 5.5 at High effort.
