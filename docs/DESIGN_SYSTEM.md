# Design system (Phase 5)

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
and badges. The project floor for rendered text is 12 px. Existing `text-sm` / `text-xs` stay for interface text.
No uppercase eyebrow labels. Lesson prose is 15 px on phones and `text-body` from `sm`, so phone lessons do not grow.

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

**Words in a colour use the text shade** (Phase 6D). `--warn`, `--danger` and `--accent` are for lines, fills and
icons; as words on white they measure 2.2, 3.8 and 2.5 to 1. Text uses `--warn-text`, `--danger-text` and
`--accent-strong` (diagram captions map this automatically in `Caption`). White words need a fill from the `*-fill`
tokens (numbered badges use `--primary-fill`), not `--primary`, which is a light lavender in the dark theme. The
headline gradient ends in `--gradient-end`, a darker green in the light theme.

* Scene pictures (`SceneSvg`) are never drawn narrower than `SCENE_MIN_WIDTH` (860 px). Their smallest text is
  `SCENE_TEXT.small` (14 units), which renders at 12 px or more at that width. A narrower box scrolls sideways
  (`ScrollableDiagram`) instead of shrinking the text. A unit test fails if the constants stop guaranteeing 12 px.
* Box, chip and arrow-label sizes live in `src/lib/sceneLayout.ts` next to the text sizes; change them together.
  The layout tests check every concept picture for overlaps, cut-off captions, and labels covering boxes.
* Arrow labels sit at the middle of the arrow; when a short arrow leaves no room they slide along it, then beside it
  (`placeEdgeLabels`).
* Analogy illustrations all use `IllustrationFrame` (`illustrations/kit.tsx`): the same idea with an 820 px minimum on
  their 800-unit canvas, an Expand button that opens `DiagramViewer`, and the Everyday/System label switch in both.
* Names on the small Home drawings are HTML placed over the SVG (`Labelled` in `homeIllustrations.tsx`), so they stay
  13 px however small the drawing is. Below `lg` the module cards put the drawing beside the text to keep it large.
* Lab charts stretch to their box (`preserveAspectRatio="none"` with `vectorEffect="non-scaling-stroke"`). Axis names
  are HTML (`AxisLabels` in `sims/kit.tsx`); other meanings are written in the caption, not on the chart.
* The load balancer drawing has a narrow layout: it measures its box (`useElementWidth`) and redraws at that width.
* `DiagramViewer` is the full-screen viewer, built on the native `<dialog>` element. Native: inert page behind it,
  Escape, top layer. Added: Tab wrap, scroll lock, focus return to the opener, zoom (Fit, 100%, 150%, 200%, 300%;
  keys `+`, `-`, `0`), mouse drag to pan, and a text version of the diagram. Fit is only offered when the viewer is at
  least `SCENE_MIN_WIDTH` wide. It loads on demand (its own chunk).
* Lab pages draw the two pictures one above the other, because side by side each would be about 600 px wide.

## Lessons, labs and tools (slice 5C)

* Lessons: a reading column of at most 56rem (wide enough for scene diagrams), sections divided by a rule, and "Go to
  the lab" / "Go to the quiz" buttons under the title.
* Comparison tables (`Table` in `lesson/parts.tsx`) are stacked blocks below `sm`, so they never scroll sideways.
* Lab pages put the simulation first. The analogy, its mapping and both pictures follow it (pictures closed by
  default), with a "See the analogy" button in the header.
* Build a system: goals sit above the controls, say "Met" or "Not met" in words, and stick below the header on narrow
  screens at least 640 px tall. Controls are grouped (Traffic in, Data, Writes); scenarios are a radio group.
* Progress reuses `LessonMeter` and `LessonRow`, with one disclosure per module (the current one open).
* Search groups results by type (Lessons, Labs, Glossary) and names each result's module. Ranking is in
  `lib/search.ts`.
