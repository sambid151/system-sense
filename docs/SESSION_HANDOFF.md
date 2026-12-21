# Session handoff

Last updated: 2026-12-21, after Phase 5 slice 5B.

## Where things stand

* Branch: `feature/ux-audit-optimization` (main branch: `main`). Nothing pushed or merged.
* Checkpoint commit: `c80bf69` "feat: complete SystemSense UX, accessibility and learning enhancements through slice 5A".
* Slice 5B is committed locally: "feat: redesign personalized dashboard and curriculum learning journey".
* `.serena/` is untracked on purpose. `tsconfig.tsbuildinfo` is tracked but generated: typecheck and build rewrite it,
  so leave it out when staging.

## Completed phases

1. Functional fixes (skip link, mobile overflow, titles, 404, system theme).
2. Accessibility (contrast tokens, search combobox, keyboard radio groups, target and text sizes, focus).
3. Mobile lesson navigation.
4. Personalised progress, backup and restore, schema v2 (`docs/PROGRESS_DATA.md`).
5. 5A design system and diagram viewer; 5B Home, Curriculum and module pages (`docs/DESIGN_SYSTEM.md`).

## Slice 5B changes

* Home: an introduction for first visits, a dashboard for returning learners.
* Curriculum: module journey with expandable sections, text search and status filters (All, In progress, Not started,
  Completed), expand and collapse all.
* Module pages: overview, next action, lesson rows with Read, Lab and Quiz indicators.
* Completion rule changed app-wide: **completed** = read, lab solved where there is one, quiz taken; **mastered** =
  completed with full marks. Derived only; the saved data and its schema are unchanged.
* New: `src/components/learning/`, `src/store/curriculum.ts` and its tests. Removed: `ConceptCard.tsx`,
  `SectionHeading`.

## Test results

* `npm test`: 919 passing (903 before, 16 added). `npm run typecheck` and `npm run build` pass.
* Browser checks on the built site: 96 views per build (Home, Curriculum, a module; four learning states; 360, 390,
  768 and 1440 px; light and dark): no horizontal overflow, console errors or axe violations. 41 behaviour checks
  pass, including every lesson and lab opening.
* Screenshots, scripts and Lighthouse reports are outside the repository, in the local audit folder `phase5/slice5b`.
  The scripts are not part of the test suite.

## Performance (old build → new build)

* Entry script: 482.20 kB → 494.50 kB (gzip 153.16 → 156.48 kB). Stylesheet: 51.28 → 51.99 kB.
* Lighthouse 13.9.1, local preview server, 48 audits plus a 20-audit recheck. Desktop performance 100 on every case.
  Accessibility 100 on all new pages (old module page: 98). Best practices 100. Layout shift 0.
* First visit on mobile, medians of five alternating runs: Home blocking time 72 → 59 ms, Curriculum 73 → 77 ms,
  performance 100 for both builds.
* The first 48-audit pass showed higher blocking time for the new Home and Curriculum pages. It did not reproduce: the
  machine was much slower during that pass (CPU benchmark 400–750 against about 2,700 in the recheck). Compare
  blocking times only between runs with similar benchmark scores.

## Known limitations

* Labels inside the drawings on the first-visit Home page (featured lesson and three module cards) render at 8.5 px on
  a 390 px screen and 10.9 px at 1440 px, below the 12 px floor. The previous Home page had the same number and size.
* The returning dashboard shows the current lesson's analogy as text, with no drawing.
* Clicking the header Curriculum link while already filtering replaces that history entry, so Back leaves the page.
* Not checked: Firefox, Safari, real phones, screen readers, 200% text-only zoom.

## Remaining tasks

* Slice 5C: expandable analogy illustrations, lab layout (simulation first), remaining responsive diagrams (including
  the small Home drawing labels above).
* Phase 6: multi-tab sync, protection against newer-schema downgrade, route-level code splitting and performance,
  committed Playwright and accessibility tests, browser and device coverage, deployment.

## Next phase

Claude Sonnet 5.5 at High effort.
