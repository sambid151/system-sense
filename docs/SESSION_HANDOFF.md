# Session handoff

Last updated: 2026-12-22, after Phase 6F (final release regression on `ee75591`).

## Where things stand

* Branch: `feature/ux-audit-optimization` (main branch: `main`). Nothing pushed or merged.
* Commits: `c80bf69` (through 5A), `03ddaf2` (5B), `0bc5b9b` (5C), `26b3426` (6A), `db07a5b` (6A.1), `59c7b3f` (6B), `2b469d8` (6C), `9456947` (6D: menu, contrast, journal tests), `68e323d` (vitest upgrade), `84060ee` (faded diagram labels, handoff).
* `ee75591` (Phase 6E.1: validated lab settings, untracked `tsconfig.tsbuildinfo`, handoff) is committed locally. Phase 6F
  regression was run on it; its results are below. Nothing is pushed or merged.
* `.serena/` is untracked on purpose: never stage it (add files by name, not `git add -A`). `tsconfig.tsbuildinfo` is now
  ignored and no longer tracked (6E.1); the local copy is kept and typecheck and build still rewrite it.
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
themes. Diagram and contrast specs pass (11). Committed in `84060ee`.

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

## Phase 6E: independent release audit (read-only, on `84060ee`)

Outcome: **CONDITIONAL GO**. No release blockers. The condition is a passing regression run on the final commit, since
the published pass counts predate `9456947`, `68e323d` and `84060ee`. Every handoff claim that was checked against source
held (bundle 502,275 B, `npm audit` 0, muted-node dimming on the box only, menu scrolls under the header, journal replay
idempotent). Source, security, data-integrity, concurrency and deployment review found nothing else.

| Finding | Severity | Outcome |
| --- | --- | --- |
| F-1 Load balancer lab saved settings were read without validation | Low to medium | Fixed in 6E.1 |
| F-2 No application-level error boundary (only simulations have one) | Low (a risk, no fault seen) | **Deferred** |
| F-3 Generated `tsconfig.tsbuildinfo` tracked | Trivial | Fixed in 6E.1 |

## Phase 6E.1: final release preparation

### F-1: saved lab settings (`src/sims/lbModel.ts`, `src/sims/LoadBalancing.tsx`)

`loadPrefs` spread whatever JSON was stored under `systemsense:prefs:load-balancing` into the config. The sliders limit
`servers` to 2 to 6, but a stored `servers` of 1e9 sized an array (heap exhaustion in a probe, which would freeze a tab and
which the lab's error boundary cannot catch). `rate` was also unchecked: it sets how many requests `lbTick` loops over.
Now `parseConfig(text)` checks every field and falls back to its default one field at a time, so one bad value never
discards the others:

* `servers` 2 to 6, `rate` 5 to 80, `capacity` 5 to 25: whole numbers only, matching the slider ranges (step 1).
* `algorithm`: one of the four known names. `slowServer`, `healthChecks`: booleans.
* Not JSON, not an object, an array or `null`: all defaults. Valid saved settings are kept exactly.

Not reachable from the interface: it needed hand-edited storage. Progress data uses a separate key and its own validation
and was never affected.

### F-3: repository hygiene

`tsconfig.tsbuildinfo` removed from the index (`git rm --cached`; the file is still on disk) and `*.tsbuildinfo` added to
`.gitignore`. `.serena/` was left alone, untracked and unstaged.

### F-2: deferred (optional post-release hardening)

A render error outside a simulation unmounts the whole app to a blank page. The likely trigger, a failed dynamic import
after a redeploy, is already handled (`data/content/load.ts`, and every `lazy()` is inside a `Suspense`). If wanted: wrap
`<App />` in `main.tsx` with one boundary offering a reload. A starting point exists in
`c:\tmp\systemsense-baseline\phase6c\RouteBoundary.tsx` (written for the reverted route splitting, so adapt it). Not
required for this release.

### Targeted checks run (and nothing else)

* `npx vitest run src/sims/lbConfig.test.ts src/sims/challenges.test.ts`: 2 files, 64 tests passed (11 new in
  `lbConfig.test.ts`: valid settings kept, malformed or empty JSON, non-objects, missing fields, wrong types, unknown
  algorithm, servers out of range including negative and fractional, extremely large values for all three numbers, and
  numbers JSON cannot hold). The large-value test never allocates a large array: it checks the parsed value and the
  size of the state built from it (at most 6 servers). `challenges.test.ts` was included because it drives the same
  model file (53 tests).
* `npx tsc -b`: no errors.
* Not run, by instruction: the full unit suite, Playwright (any browser), Lighthouse. The new tests were not run
  against the old code to watch them fail; the old `{ ...DEFAULT_CONFIG, ...saved }` accepts every case they reject.

## Phase 6F: final release regression (tested commit `ee75591`)

Run on 2026-12-22 at `ee75591` (the Phase 6E.1 commit), branch `feature/ux-audit-optimization`, working tree clean apart
from the untracked `.serena/`. Node 26.12.1. Playwright 1.66.1 with the already-installed Chromium, Firefox and WebKit.
Nothing installed, upgraded or changed; no source, test or config edits. Suites ran one after another.

| Step | Result | Duration |
| --- | --- | --- |
| `npm run typecheck` | passed | 21 s |
| `npm test` | 21 files, **995 of 995** passed | 5.8 s |
| `npm run build` | passed; entry chunk 502.28 kB (gzip 159.87), still over Vite's 500 kB warning | 53 s with catalog |
| Playwright Chromium | **119 of 119** passed | 2.7 min |
| Playwright Firefox, first run | 83 passed, **1 failed** (see below) | 5.8 min |
| Playwright Firefox, second full run | **84 of 84** passed | 5.7 min |
| Playwright WebKit | **84 of 84** passed | 3.8 min |
| `npm audit` / `npm audit --omit=dev` | 0 vulnerabilities / 0 vulnerabilities | n/a |

Discovery matched expectations exactly: 995 unit, 119 Chromium, 84 Firefox, 84 WebKit. No test was skipped or retried,
and Playwright classified **none as flaky** (the config sets `retries: 0`, so it never gives a test a second attempt and
cannot label one flaky). That is a different thing from the intermittent Firefox failures below, which were observed
across repeated executions.

### Firefox: intermittent failures (history kept as observed)

Three Firefox failures were seen in total; all are in `learning.spec.ts`, Firefox only.

1. **First full Firefox run:** `:10` ("finishing a quiz records the best score") failed on its first navigation with
   `NS_ERROR_CONNECTION_REFUSED` to `localhost:4180`: the browser could not reach the preview server and no assertion
   was reached. Message kept.
2. **Repeat of the whole `learning.spec.ts` six times (36 runs):** two failed, `:10` and `:56` ("the last lesson and
   section opened become the resume point"). **The messages were lost** (output was piped through `tail`), so their cause
   is unknown. That repeat took 23 minutes for 36 short tests, far slower than normal, and `npm audit` was run during it.

None reproduced afterwards: `:10` alone passed; 12 runs of `:10` and `:56` with one worker passed; a second full Firefox
run passed 84 of 84. **The cause is not established.** A loaded machine is a plausible explanation (slow runs, a refused
connection) but is not proven, and a product or Firefox-specific defect has not been ruled out. Nothing was changed to
get a pass, and Firefox was not investigated further, by decision (see "Support strategy"). If either test fails
again during production verification, investigate then.

Two process slips, for the record: WebKit was started in the same command as the failing Firefox run rather than
stopping at once (it only read the build, so it was unaffected), and the 36-run repeat was run with its output piped
through `tail`.

## Support strategy for v1.0.0: Chrome first

Decision (owner, 2026-12-22): **Google Chrome is the primary supported browser**, on desktop and on Android. Chromium
passed 119 of 119, and the unit, typecheck, build and audit results above are all green. Other browsers are secondary
compatibility targets and **are not release gates** for v1.0.0.

* Accepted, non-blocking risk: the intermittent Firefox failures above. Firefox and WebKit were green on their latest
  full runs (84 of 84 each), but Firefox is not yet known to be reliable.
* The Firefox and WebKit Playwright projects stay configured (`playwright.config.ts`, unchanged) for future
  compatibility work. They were not rerun after the decision.
* Architecture unchanged: static, frontend-only, progress in the browser's localStorage. No backend, no new dependencies.

### Not covered by the automated runs

* Production verification: the suites ran against a local `vite preview`, not a deployed host.
* Real devices, including real Chrome on Android. Playwright's Chromium is not the user's installed Chrome.
* WebKit here is Playwright's WebKit build on Windows. It is **not** real Safari on macOS or iOS.
* Screen readers (NVDA, JAWS, VoiceOver, TalkBack), and text-only enlargement.
* Lighthouse was not run in 6F (last measured in 6C).

## Readiness

**GO for the Chrome-first v1.0.0 release, subject to the production smoke test below.** Release candidate `ee75591`;
this sign-off is the documentation commit that follows it (`git log`). Phase 6F is closed. No known open defects. Open
items: the production smoke test, the outstanding manual accessibility checks, the accepted Firefox risk, and F-2 (optional).

## Production smoke test (Chrome first)

Run on the deployed site, in actual Google Chrome on **desktop** and on **Android**. Safari, Firefox and others are
secondary and not gates.

1. Fresh visit: the site loads, no blank page or console errors; a deep link such as `#/learn/scaling/load-balancing` opens.
2. Read a lesson, take the quiz; the score shows on Progress and Home. Reload: it persists.
3. Load-balancer lab: crash a server, meet the challenge; it shows as solved.
4. Second tab: a change in one tab appears in the other without a reload.
5. Export a backup, reset, import it back; everything returns.
6. Ctrl+K search (desktop); theme switch survives a reload.
7. Android: open the menu and reach the last link, expand a diagram, scroll a diagram sideways, rotate the phone.
8. Keyboard-only pass through one lesson on desktop.

## Outstanding manual accessibility checks

Kept open; not covered by any automated run: a screen reader on Home and a lesson (NVDA or JAWS on Chrome desktop,
TalkBack on Android Chrome; VoiceOver for Safari later), and text-only enlargement on a phone.

## Proposed next

1. Phase 7: release and deployment, with the owner's approval at each outward step (push, merge, release, deploy).

Regression commands, in this order (the Phase 6F run followed exactly these, with Firefox and WebKit run separately):

1. `npm run typecheck` (app and e2e types)
2. `npm test` (vitest; read the count from its output)
3. `npm run build` (check the entry chunk stays near 502 kB)
4. `npx playwright test --project=chromium`
5. `npx playwright test --project=firefox --project=webkit`

Steps 4 and 5 are `test:e2e:chromium` and `test:e2e:cross-browser`; each builds first through the config's `webServer`.
Lighthouse is optional.

Test discovery on 2026-12-22, listing only (nothing was run): vitest 21 files, 995 tests (`npx vitest list`); Playwright
119 in Chromium, 84 each in Firefox and WebKit (`npx playwright test --list --project=<name>`). These differ from the
108 and 146 recorded in Phase 6B because 6D added tests and some are Chromium-only. Judge the run by "no failures and
the count matches discovery", not by the older figures.

Suggested model: Claude Sonnet 5.5 at High effort.
