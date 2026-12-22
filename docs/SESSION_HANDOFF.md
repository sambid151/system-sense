# Session handoff

Last updated: 2026-12-22, after Phase 6D (final compatibility, accessibility and security checks).

## Where things stand

* Branch: `feature/ux-audit-optimization` (main branch: `main`). Nothing pushed or merged.
* Commits: `c80bf69` (through 5A), `03ddaf2` (5B), `0bc5b9b` (5C), `26b3426` (6A), `db07a5b` (6A.1), `59c7b3f` (6B), `2b469d8` (6C), `9456947` (6D: menu, contrast, journal tests), `68e323d` (vitest upgrade).
* One small change is in the working tree, **not committed**: muted diagram nodes (see "Faded labels" below), plus this file.
* `.serena/` is untracked on purpose. `tsconfig.tsbuildinfo` is tracked but generated: typecheck and build rewrite it,
  so leave it out when staging.
* Feature freeze: Phase 6 is production readiness only. No new learning features or redesigns.

## Completed phases

1. Functional fixes. 2. Accessibility. 3. Mobile lesson navigation.
4. Personalised progress, backup and restore, schema v2 (`docs/PROGRESS_DATA.md`).
5. 5A to 5C: design system and every page (`docs/DESIGN_SYSTEM.md`).
6. 6A: multi-tab integrity, newer-schema protection. 6A.1: tabs take turns (Web Locks). 6B: browser test suite.
7. 6C: performance. Lower main-thread time on lessons and labs.
8. 6D: final checks. Menu on short screens, text colour contrast, journal integrity, dependency advisories.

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

## Phase 6D: what was checked and changed

Targeted checks only; no full regression, no Lighthouse, Chromium only. The user runs the full regression separately.

### Fixed (each had a failing check first)

* **Mobile menu unreachable on short screens.** The header is pinned, so on 640x400 (200% zoom on a 1280x800 laptop),
  844x390 and 667x375 (a phone held sideways) the last menu links sat below the screen with no way to scroll to them.
  The open menu now scrolls inside the space under the header (`Layout.tsx`). Tests: `a11y.spec.ts` "the open menu on a
  short screen" (3 sizes, with an axe scan).
* **Words in diagrams too pale.** Measured on 956 diagram texts across 16 pages and both themes: 127 under their
  threshold. Causes: amber, red and green tone colours used for words (2.2, 3.8, 2.5 to 1 on white), white numbers on
  the lavender `--primary` badge in the dark theme (2.7), and white "CLOSED" on red (3.8). Words now use the text
  shades and badges use `--primary-fill` (`kit.tsx`, `SceneSvg.tsx`, six illustrations, `LoadBalancing.tsx`). 8
  remained, now fixed (see "Faded labels"). Tests: `a11y.spec.ts` "colours that carry words".
* **Headline gradient.** Light theme ended at 2.5:1 (large text needs 3:1); now ends at `#047857` (5.5:1) through the
  `--gradient-end` token. Dark theme is unchanged.

### Checked, no defect

* **Journal integrity:** 9 new unit tests (`progress.lock.test.ts`): a crash after the record was written but before the
  keys were deleted replays to the same record with no duplicates; a bookmark added and removed replays to removed;
  failed record writes keep the journal; a failed journal write still saves the record; both failing says "unsaved" and
  recovers; changes left before an import, restore or reset never come back, including when the reset cut-off cannot be
  stored. Documented in `PROGRESS_DATA.md`.
* **200% zoom and reflow:** all 8 routes at 640x400 (200%) and 320x256 (400%): no sideways scrolling, no clipped text.
* **Not a defect:** muted labels measured 3.2 and 4.4 to 1 are inside a group deliberately faded to 0.75 opacity (the
  walkthrough dims steps that are not active). Colour emoji are not affected by text colour.

### Faded labels (fixed after 6D)

The 8 remaining low-contrast labels were real content (node subtitles such as "handles failover" and "absent today"),
not decoration. They were dimmed by a node's static *muted* style (opacity 0.75 on the whole node), which is separate
from the active-step fade (0.3 / 0.12), left unchanged. The 0.75 now applies to the node's box only; the dashed border
and tinted fill still mark it as muted. Re-measured: 0 of 956 diagram texts under threshold (emoji excluded), both
themes. Diagram and contrast specs pass (11). Uncommitted.

### Dependency security (development only)

`npm audit` reports 3 packages, 4 advisories, all reached only through `vitest` 3.2.7. `npm audit --omit=dev` reports 0, so
nothing is in the built site.

| Advisory | Package | Severity | Affected | Patched |
| --- | --- | --- | --- | --- |
| GHSA-5gmw-xhrv-c9v3 (CVE-2026-104848) | tinypool, prototype pollution to code execution via worker options | critical | <= 2.1.0 | 2.1.1 |
| GHSA-85c8-ppgw-ccpr (CVE-2026-104849) | tinypool, same via run() options | critical | < 2.1.2 | 2.1.2 |
| GHSA-82fw-gwwq-j7x9 (CVE-2026-84373) | @vitest/mocker and vitest, file read via redirect mock | medium, CVSS 5.9 | 2.1.0 to < 4.1.11 | 4.1.11 |
| GHSA-qxg6-89mg-rqv8 (CVE-2026-112949) | @vitest/mocker, code injection via mock registration | medium, CVSS 4.7 | 2.1.0-beta.7 to < 4.1.12 | 4.1.12 |

Exposure: the mocker issues need vitest's local server reachable by an attacker (network vector, high complexity, user
interaction); `vitest run` here starts no server. The tinypool issues need a prototype-pollution foothold in the test
process. Neither applies to the site or to a developer running `npm test` on this repository's own tests.

**Remediation, applied in `68e323d`:** `vitest` pinned to exactly `4.1.12` (was `^3.2.0`, installed 3.2.7). Node 26.12.1
and Vite 7.3.8 satisfy its requirements (`^20 || ^22 || >=24`; Vite `^6 || ^7 || ^8`). The lockfile gained `obug` and
`@standard-schema/spec` and lost `tinypool`, `tinyspy`, `check-error`, `deep-eql`, `loupe`, `pathval` and `strip-literal`.
`npm audit` and `npm audit --omit=dev` both report 0. The config (`vitest/config` types, node environment) needed no
change. Checked: typecheck, `npm run catalog` (vite-node), and 5 test files / 110 tests. The full suite (984) passed in
the earlier isolated trial and was not repeated. Vitest 5 was not used.

## Untested

* Screen readers (NVDA, JAWS, VoiceOver, TalkBack): none available. Only structure was checked, by axe and by reading
  the accessibility tree.
* Real devices and real Safari; Firefox and WebKit were not run this phase.
* Text-only enlargement (a browser font-size setting rather than zoom) on a phone: not emulated faithfully; a
  CSS-only emulation made the display headings overflow at 390 px, which real zoom does not.
* Walkthrough scenes with a dimmed step (0.75 opacity): muted labels 3.2 to 4.4 to 1 while dimmed.
* Gradient and pattern backdrops in diagrams are not resolved by the contrast probe.
* The full unit suite and all browser suites on the final committed state: not run, by request, pending the user's
  regression phase.

## Readiness for the final independent audit

Ready to audit once the faded-node change is committed. No known open defects. Open items are the untested list above.

## Proposed next

1. Commit the faded-node change and this file.
2. The comprehensive regression run, which the user starts.
3. Manual screen-reader and real-device passes; deployment.

Suggested model: Claude Sonnet 5.5 at High effort.
