# SystemSense audit and improvement plan

## Audit

**Stack:** Vite, React 19, TypeScript, Tailwind 4, React Router (hash routing), Zustand. No backend, no authentication, progress in localStorage.

### Already working well
- 30 concepts at the time of the audit (54 now) in 10 modules, each with an analogy, two animated pictures, bullet notes, trade-off table, lab and quiz.
- 30 labs, a "Build a system" page, progress, glossary, Ctrl K search, light and dark themes.
- No route scrolls sideways at 375px width (12 routes checked).
- Tests cover lab solvability, content completeness and overlapping diagram boxes.

### Needed improvement
- Lessons had no "what / why / how / when" structure, no component list, example, takeaways or related concepts.
- Quizzes revealed the answer on the first click, with one shared explanation.
- No bookmarks.
- Diagrams could not be enlarged, so labels were small on phones.
- Analogy pictures are box-and-arrow diagrams, not true illustrations.

### Reused and refactored
- Reused: SceneView, SimShell and controls, progress store, quiz data, content tests.
- Refactored: lesson page now picks the rich or standard body; load balancing sim moved to its own model (`lbModel.ts`) and view.

## Done: Load Balancing benchmark lesson
Everyday story, illustration and mapping, what and why, numbered architecture diagram with a failure path, component list, new simulation, trade-offs and algorithm comparison, practical example, 4-question knowledge check, takeaways, related concepts, bookmark.

## Phase 1 done
Caching, consistent hashing, replication and partitioning now use the full template, each with its own illustration. Caching steps one request at a time and shows the database path and evictions. Replication has 1–4 followers that can go offline, background writes and step mode. Hashing and partitioning explain each outcome.

## Phase 2 done
Queues as buffers, delivery guarantees, partitioned logs, rate limiting, load shedding and retries use the full template with their own illustrations. The queue lab has producer and worker speed, a worker outage switch and step mode; every lab explains its outcome.

## Phase 3 done
Coordination, observability, storage and transactions (12 lessons) use the full template. Their drawings use a shared card layout (`sceneIllustration.tsx`), simpler than the hand-drawn scenes of phases 1 and 2, and every lab explains its outcome. 23 of 30 lessons are now complete. (Those shared card drawings have since been replaced by hand-drawn ones, and that file removed.)

## Phase 4 done
Quorums, CDNs, DNS steering, head-of-line blocking, URL shortener, news feed and chat use the template. All 30 lessons are complete.

The older bullet notes, side-by-side pictures, key points and trade-off rows are still in `src/data` but the lesson page no longer shows them (the lab pages still show the two pictures).

## Plan for the rest

Each concept gets the same schema (`RichLesson` in `src/types.ts`, one file in `src/data/lessons/`, one illustration).

| Phase | Concepts | Simulation |
|---|---|---|
| 1 | Caching, consistent hashing, replication, partitioning | Upgrade existing |
| 2 | Queues, delivery guarantees, partitioned logs, rate limiting, shedding, retries | Upgrade existing |
| 3 | Coordination, observability, storage, transactions | Upgrade existing |
| 4 | Edge and the three walkthroughs | Upgrade existing |
| 5 | New concepts (below) | Only where a mechanism needs it |

### Topics in the brief that the site does not cover yet
- **New lessons needed:** vertical vs horizontal scaling, reverse proxy, autoscaling, stateless services, write-through/write-back, cache invalidation, SQL vs NoSQL, CAP, consistency models, Pub/Sub, dead-letter queues, bulkheads, failover, logging and metrics, write-ahead log, TCP, HTTP, TLS, API gateway, WebSockets.
- **New system examples:** notification system, file storage, video streaming, search service.
- **Partly covered inside another lesson:** TTL, LRU, read replicas, indexing, Kafka, consumer groups, backpressure, exponential backoff, timeouts, leader election, distributed locks, SLIs, compaction, DNS, CDN, connection pooling.

Suggested approach for new concepts: a diagram, comparison table and knowledge check by default; a simulation for autoscaling, cache write policies, CAP partition, dead-letter queues and bulkheads.

## Content split by module
Lesson content now loads per module (`src/data/content`), and lists and search use a generated index (`npm run catalog`, run automatically before `dev` and `build`). The first download went from 817 kB to 432 kB (137 kB gzipped).

## Missing topics done
24 topics added (54 lessons in total), written from compact specs in `src/data/topics`. Five have new simulations: autoscaling, cache write policies, CAP, dead-letter queues and bulkheads; the other 19 rely on diagrams and quizzes. The main JavaScript bundle is now about 820 kB (266 kB gzipped); splitting lesson content by module would shrink the first load.
