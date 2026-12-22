# SystemSense

A personal study site for system design. Each of the 54 concepts follows the same path:

1. **Everyday life**: a familiar scene, an illustration, a mapping table and where real systems differ.
2. **Explanation**: what it is, why it is needed, and a numbered architecture diagram with its components.
3. **Simulation challenge** (40 of the concepts): a live model with a concrete goal you must reach.
4. **Trade-offs and practice**: benefits, costs, a comparison table and a worked example.
5. **Knowledge check**: scenario questions with a reason for every option, then key takeaways and related concepts.

Plus a **Playground** (all 40 labs), **Build a system** (three capacity-planning scenarios with latency, budget and redundancy goals), **Progress** tracking and a **Glossary** of 80 terms.

### Guided lessons

All 54 lessons use the **guided layout**: what, why, analogy, a diagram you can step through, pros and cons, when to use it, a simulation where it helps, a five-stage scenario, then the knowledge check. Each has a `guided` block, a `step` number on each diagram arrow and its own drawing. Most live in `src/data/lessons/core/`; the first eleven are in `src/data/lessons/` with their additions in `src/data/lessons/guided/`. `docs/CONTENT_AUDIT.md` records the audit and how it was closed.

## Run it

```powershell
npm install
npm run dev        # http://localhost:5173
npm test           # content checks + every simulation challenge is solvable
npm run build      # static site in dist/
npm run typecheck  # app and test types
npm run test:e2e:smoke  # quick browser check; all browser tests: see e2e/README.md
```

The build uses hash routing and relative asset paths, so `dist/` works from any static host (GitHub Pages, Netlify, Vercel, S3) without server rewrites.

## Structure

```
src/
  data/content/    one entry per module, loaded when you open a lesson or lab
  data/concepts/   first 30 concepts: summary, analogy, trade-offs, quiz
  data/notes/      their bullet notes and pictures
  data/lessons/    their full lesson content
  data/topics/     compact specs for the 24 later concepts (their lessons are in data/lessons/core)
  data/catalog.ts  light index for lists and search (catalog.generated.ts is built by npm run catalog)
  data/            modules, glossary
  sims/            kit.tsx (shared shell & controls), one file of simulations per module,
                   registry.ts (lazy-loaded), challenges.test.ts
  lib/             seeded RNG + hashing, Build-a-system capacity model, picture layout maths
  components/      layout, search (Ctrl K), lesson sections, SceneView (animated SVG pictures), quiz, sim frame
  pages/           Home, Curriculum, Module, Lesson, Playground/Lab, Build, Progress, Glossary, About
  store/           progress (Zustand + localStorage), theme
```

Each simulation keeps its model as an exported pure function (`runCache`, `runRetries`, `evaluateAlerts`, …). The tests drive those functions to check that every challenge fails with its starting settings and passes with the intended technique.

## Adding a concept

1. Add a `topic({...})` entry to the module's file in `src/data/topics/` (pass a new file to `assembleModule` in `src/data/content/` if the module has none).
2. Write its guided lesson in `src/data/lessons/core/` and draw its analogy in `src/components/illustrations/`, then pass both to `assembleModule`. The tests fail for a concept without a guided lesson.
3. If it needs a lab, add the component in `src/sims/`, register it in `registry.ts` and add a solvability test.
4. Run `npm run catalog`, then `npm test`.

## Notes

- Progress is stored only in the browser’s localStorage.
- Simulation numbers are illustrative models, not vendor benchmarks.
- The interview-question section of the reference site is intentionally not included.
