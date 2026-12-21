# Session handoff

Last updated: 2026-12-21, after Phase 5 slice 5C.

## Where things stand

* Branch: `feature/ux-audit-optimization` (main branch: `main`). Nothing pushed or merged.
* Commits: `c80bf69` (through slice 5A), `03ddaf2` "feat: redesign personalized dashboard and curriculum learning
  journey" (slice 5B).
* Slice 5C is committed locally: "feat: complete SystemSense learning experience and visual refinements".
* `.serena/` is untracked on purpose. `tsconfig.tsbuildinfo` is tracked but generated: typecheck and build rewrite it,
  so leave it out when staging.

## Completed phases

1. Functional fixes (skip link, mobile overflow, titles, 404, system theme).
2. Accessibility (contrast tokens, search combobox, keyboard radio groups, target and text sizes, focus).
3. Mobile lesson navigation.
4. Personalised progress, backup and restore, schema v2 (`docs/PROGRESS_DATA.md`).
5. 5A design system and diagram viewer; 5B Home, Curriculum and module pages; 5C lessons, labs, diagrams, Build,
   Progress and search (`docs/DESIGN_SYSTEM.md`).

## Slice 5C changes

* Lessons: narrower reading column, ruled sections, jump buttons to the lab and quiz, tables stacked on phones.
* Labs: simulation first; analogy and pictures below. Playground grouped by module with solved counts.
* Diagrams: analogy pictures can be expanded; Home and lab chart labels moved out of small SVGs; narrow layout for the
  load balancer lab.
* Build a system: goals on top in words (sticky on tall narrow screens), grouped controls, scenario radio group.
* Progress: same meter and lesson rows as Curriculum, one disclosure per module.
* Search: grouped by type, with module names (`src/lib/search.ts`, tested).
* No change to the saved progress data or its schema, lesson content, simulation models or dependencies.

## Test results

* `npm test`: 924 passing (919 before, 5 added). `npm run typecheck` and `npm run build` pass.
* Browser checks on the built site: all 54 lessons, all 40 labs and 5 other pages at 390 and 1440 px (no overflow,
  console errors, small targets, axe violations or SVG text under 12 px); 41 earlier behaviour checks and 75 new ones
  pass. The loading placeholder's height changed after these runs.
* Screenshots, scripts and Lighthouse reports are outside the repository, in the local audit folder `phase5/slice5c`.
  The scripts are not part of the test suite.

## Before and after (5B to 5C)

* Lab exercise starts (median): 1678 to 257 px at 390, 1383 to 201 px at 1440.
* Sideways-scrolling boxes on phones: lessons 206 to 108, lab pages 80 to 0.
* Drawing labels under 12 px at 390: 73 to 0. axe violations: 58 page views to 0.
* Entry script 494.50 to 498.85 kB (gzip 156.48 to 157.87). Stylesheet 51.99 to 54.57 kB (gzip 9.77 to 10.14).
* Lighthouse mobile, five changed pages, medians of three alternating runs: performance within 2 points, accessibility
  100. Lab page largest paint 0.76 to 1.67 s: the lab, which loads as its own chunk, is now on the first screen.

## Known limitations

* Scene diagrams and analogy pictures still scroll sideways on phones (two per lesson).
* Lessons are a little longer: median 4% on phones; the lab sits 6% (phone) to 8% (desktop) further down the page.
  The "Go to the lab" button covers this.
* The expanded analogy picture has no text version of its own; the mapping table on the lesson page serves as one.
* The returning dashboard shows the current lesson's analogy as text, with no drawing.
* Clicking the header Curriculum link while already filtering replaces that history entry, so Back leaves the page.
* Not checked: Firefox, Safari, real phones, screen readers, 200% text-only zoom.

## Proposed Phase 6 (needs approval)

1. Commit 5C.
2. Data safety: multi-tab sync, and protection against an older app overwriting a newer saved schema.
3. Move the browser and axe checks into the repository (needs a Playwright test dependency).
4. Performance: route-level code splitting, early loading of lab chunks, full Lighthouse pass on a quiet machine.
5. Coverage: Firefox and WebKit, real devices, a screen reader pass, 200% text zoom.
6. Deployment to static hosting (host to be chosen).

Suggested model: Claude Sonnet 5.5 at High effort.
