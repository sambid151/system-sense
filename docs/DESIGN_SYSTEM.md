# Design system (Phase 5, slice 5A)

Colour tokens are unchanged (see `src/styles/index.css`). This slice adds shape, type and diagram rules.

## Shape

| Token | Value | Use |
|---|---|---|
| `rounded-control` | 8 px | buttons, inputs, tabs, chips |
| `rounded-panel` | 14 px | cards, figures, dialogs |
| `rounded-full` | pill | badges, edge labels |

Tailwind's `xl` and `2xl` radii are pointed at the same two values, so existing `rounded-xl` controls and
`rounded-2xl` panels match without editing every file. New code should use the named tokens.
`--shadow-card` is the resting shadow; `--shadow-raised` is for things above the page.

## Type scale

`text-display` (40/1.05, 800) page hero · `text-title` (28/1.15, 700) page heading · `text-heading` (20/1.3, 700)
section heading · `text-lead` (18/1.6) intro line · `text-body` (17/1.7) lesson prose · `text-meta` (13/1.4) captions
and badges. The project floor for rendered text is 12 px. Existing `text-sm` / `text-xs` stay for interface text;
pages move to the named sizes as they are reworked in slices 5B and 5C.

## Learning pages (slice 5B)

* `components/learning/LessonMeter`: one segment per lesson, in lesson order. Green is completed, a half-filled purple
  segment is in progress, grey is not started. It always carries the counts as text or as its accessible name.
* `components/learning/LessonRow`: a lesson with its status (icon plus words) and separate Read, Lab and Quiz
  indicators, each linking to that part of the lesson. Lessons without a lab say "No lab". Used by Curriculum and
  module pages.
* Home, Curriculum and module pages use the named type and radius tokens, have no uppercase eyebrow labels, and number
  things only where there is an order (modules, lesson steps).
* Curriculum keeps search and filter in component state and writes them to the address with `history.replaceState`.
  Binding the search box to router state made it lose keystrokes, because router updates are applied late.

## Diagrams

* Scene pictures (`SceneSvg`) are never drawn narrower than `SCENE_MIN_WIDTH` (860 px). Their smallest text is
  `SCENE_TEXT.small` (14 units), which renders at 12 px or more at that width. A narrower box scrolls sideways
  (`ScrollableDiagram`) instead of shrinking the text. A unit test fails if the constants stop guaranteeing 12 px.
* Box, chip and arrow-label sizes live in `src/lib/sceneLayout.ts` next to the text sizes; change them together.
  The layout tests check every concept picture for overlaps, cut-off captions, and labels covering boxes.
* Arrow labels sit at the middle of the arrow; when a short arrow leaves no room they slide along it, then beside it
  (`placeEdgeLabels`).
* Analogy illustrations (`illustrations/kit.tsx`, `SupermarketIllustration.tsx`) use the same idea with an 820 px minimum
  on their 800-unit canvas. They have no Expand button yet.
* `DiagramViewer` is the full-screen viewer, built on the native `<dialog>` element. Native: inert page behind it,
  Escape, top layer. Added: Tab wrap, scroll lock, focus return to the opener, zoom (Fit, 100%, 150%, 200%, 300%;
  keys `+`, `-`, `0`), mouse drag to pan, and a text version of the diagram. Fit is only offered when the viewer is at
  least `SCENE_MIN_WIDTH` wide. It loads on demand (its own chunk).
* Lab pages draw the two pictures one above the other, because side by side each would be about 600 px wide.
