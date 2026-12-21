# Session handoff

Last updated: 2026-12-21, after Phase 6A.1 (concurrency).

## Where things stand

* Branch: `feature/ux-audit-optimization` (main branch: `main`). Nothing pushed or merged.
* Commits: `c80bf69` (through slice 5A), `03ddaf2` (5B), `0bc5b9b` (5C), `26b3426` (6A).
* Phase 6A.1 is committed locally: "fix: serialize concurrent progress writes using Web Locks".
* `.serena/` is untracked on purpose. `tsconfig.tsbuildinfo` is tracked but generated: typecheck and build rewrite it,
  so leave it out when staging.
* Feature freeze: Phase 6 is production readiness only. No new learning features or redesigns.

## Completed phases

1. Functional fixes. 2. Accessibility. 3. Mobile lesson navigation.
4. Personalised progress, backup and restore, schema v2 (`docs/PROGRESS_DATA.md`).
5. 5A to 5C: design system and every page (`docs/DESIGN_SYSTEM.md`).
6. 6A: multi-tab integrity and newer-schema protection. 6A.1: tabs take turns writing (below).

## Phase 6A changes

* Fixed: any action wrote that tab's whole memory over storage, so a stale tab erased newer progress, brought back
  reset records, and an older app rewrote a newer record.
* `src/store/progress.ts` no longer uses zustand `persist`: each action applies its change to the stored record.
  New `progressStorage.ts`, `mergeProgress.ts`, `components/StorageNotice.tsx`.
* Records from a newer version are never written. Reset, import and restore delete nothing if the safety copy fails.
* Stored format and schema (v2) are unchanged; no migration.

## Phase 6A.1 changes

* Every write of the record now happens under the exclusive Web Lock `systemsense:progress`, in the order asked for:
  lessons, labs, quizzes, bookmarks, resume, import, restore, reset, record upgrades and their safety copies.
* A lock alone was not enough (each tab reads a cached copy of localStorage). After writing, a tab holds a marker lock
  naming a fingerprint of what it wrote; the next writer waits until its own copy matches. New `progressLock.ts`.
* Changes still appear instantly and are saved when their turn comes; import, restore and reset report success only
  once saved. Waiting changes are written immediately when a tab is hidden or closed.
* Documented in `docs/PROGRESS_DATA.md` ("Taking turns", "Where turns are not taken").

## Test results

* `npm test`: 967 passing (954 before, 13 added). `npm run typecheck` and `npm run build` pass.
* Concurrency against the built app, in Chrome 159, Firefox 141 and WebKit 26.4: 2, 3 and 4 tabs clicking
  simultaneously (3 runs each, 144 changes per count), mixed bookmark/read/resume, four tabs submitting quizzes
  together, reset against ordinary changes, import against restore, refused writes, and a frozen lock holder.
  **Nothing was lost in any engine.** The same suite with Web Locks disabled loses up to 46% (see below).
* Earlier suites still pass in Chrome: 41 from 5B, 75 from 5C, 39 from 6A, and all 198 lesson/lab/page views.
* Delay added by locking: median 16.5 ms (Chrome), 18 ms (Firefox), 29 ms (WebKit) from click to saved; max 77 ms.
* Scripts and logs are outside the repository (local audit folder `phase6a1`), not part of the test suite.

## Evidence that locking is what fixes it

Same suite, Chrome, `navigator.locks` hidden from the page:

| Scenario | With locks | Without |
| --- | --- | --- |
| 2 tabs, simultaneous | 0 of 144 lost | 1 lost |
| 3 tabs | 0 of 144 | 38 lost |
| 4 tabs | 0 of 144 | 65 lost |
| Mixed actions, 4 tabs | 0 of 32 | 12 lost |
| Reset against clicks | 0 of 16 unaccounted | 9 unaccounted, 10 records returned |
| Import against restore | clean every run | mixed every run |

## Known limitations

* Turns are not taken where `navigator.locks` is missing (pre-2022 browsers, or plain HTTP on a non-localhost host),
  in tabs still running an older build, for a change written as a tab closes, or after the 2 s wait limit. The
  merge from 6A still covers those cases, imperfectly.
* In WebKit under automation, closing a tab fires neither `pagehide` nor `visibilitychange`, so a change made in a
  tab's last moments while another holds the lock can be lost. Could not be tested further; real Safari may differ.
* The Firefox tab-close check is flaky in long runs (passes alone, failed once in a full suite). The mismatched
  Playwright build also emits harness errors against Firefox. Worth re-testing in 6B with a matched install.
* Protection against newer data relies on a newer build raising the version number.
* Theme choice does not sync between open tabs (it applies on reload).
* Main script is 504.00 kB (gzip 159.54), over Vite's 500 kB warning.
* Scene diagrams and analogy pictures scroll sideways on phones.
* Not checked: real Safari and real phones, screen readers, 200% text zoom.

## Proposed next: Phase 6B (needs approval)

1. Commit 6A.1.
2. Move the browser, axe and concurrency checks into the repository (needs Playwright as a dev dependency, which
   would also install matching Firefox and WebKit and remove the mismatch noted above).
3. Then: performance (route-level splitting, lab chunk loading), manual device and screen reader passes, deployment.

Suggested model: Claude Sonnet 5.5 at High effort.
