# Lesson content coverage audit

Audited 20 December 2026, before the Load Balancing rework. Counts come from the loaded lesson data. The simulation verdicts and the "boxes are ideas" notes are editorial judgement. Technical accuracy was **not** checked line by line, except for Load Balancing.

## Progress since the audit

Lessons 1–3, 10, 12, 16–18 and 21–23 (the eleven hand-written ones) now use the guided layout, with a step-through diagram, a five-phase scenario and a note on what the lab leaves out. Their diagrams were redrawn or step-tagged, which fixed arrows that did not match the text in several of them. The eight core interview topics (stateless services, cache invalidation, quorums, CAP, consistency models, failover, Raft, write-ahead log) followed, each with its own drawing, a hand-made diagram and fuller text. Four of them gained labs, so there are now 39. The five remaining Scaling and Databases lessons followed (vertical vs horizontal, reverse proxy, autoscaling, write policies, SQL vs NoSQL), so both modules are complete. Publish/subscribe, dead-letter queues, bulkheads, failure detection and leases then completed Queues, Resilience and Coordination. B-trees, LSM trees, Bloom filters, two-phase commit, sagas and the outbox then completed Storage and Transactions. The four Observability lessons followed. The eight Edge lessons followed, with a new TCP lost-packet lab, so there are now 40. The seven Walkthroughs completed the work, so all 54 lessons now use the guided layout. Technical accuracy has still not had an independent review. The table below describes the lessons before that work.

## Summary

Every concept already has all the sections. The gaps are in quality, not presence.

| Item | Present | What is weak |
|---|---|---|
| What is it, why it matters | 54/54 | 43 lessons have only one bullet each for "without it" and "at scale" |
| Real-life analogy | 54/54 | A few settings repeat (see below) |
| Analogy illustration | 54/54 | **11 drawn**, 43 are five emoji cards |
| Mapping table | 54/54 | Fine |
| Architecture diagram | 54/54 | **12 hand-made**, 42 use a fixed five-box template |
| How it works | 54/54 | Five steps tied to the template's five arrows |
| Advantages, disadvantages | 54/54 | Fine to thin |
| When to use / not use | 54/54 | 43 lessons have one bullet each |
| Simulation | 35/54 | 5 more would be worth adding |
| Practical scenario | 54/54 | A static bullet list |
| Comparison table | 54/54 | Fine |
| Quiz and takeaways | 54/54 | At least 3 questions, with a reason for every option |

## Per concept

- **Art**: `drawn` = bespoke illustration, `cards` = generic emoji cards (needs a real one).
- **Diagram**: `own` = hand-made, `template` = fixed five boxes (needs review or redraw), `template*` = the boxes are ideas, not system components (redraw first).
- **Sim**: `yes` = exists, `add` = worth building, `optional` = small gain, `no` = a diagram and table explain it better.
- **Table** and **Quiz**: present everywhere; the number is rows or questions.
- **Text**: `full` = several bullets per part, `thin` = one bullet for why and when.

| # | Module | Concept | Art | Diagram | Sim | Table | Quiz | Text |
|---|---|---|---|---|---|---|---|---|
| 1 | Scaling | Load balancing | drawn | own | yes | 5 | 4 | full |
| 2 | Scaling | Caching and eviction | drawn | own | yes | 3 | 4 | full |
| 3 | Scaling | Consistent hashing | drawn | own | yes | 4 | 3 | full |
| 4 | Scaling | Vertical vs horizontal scaling | cards | template* | optional | 3 | 3 | thin |
| 5 | Scaling | Reverse proxy | cards | template | no | 3 | 3 | thin |
| 6 | Scaling | Autoscaling | cards | template | yes | 3 | 3 | thin |
| 7 | Scaling | Stateless services | cards | template | **add** | 3 | 3 | thin |
| 8 | Scaling | Write-through and write-back | cards | template | yes | 3 | 3 | thin |
| 9 | Scaling | Cache invalidation | cards | template | **add** | 3 | 3 | thin |
| 10 | Databases | Replication and lag | drawn | own | yes | 3 | 4 | full |
| 11 | Databases | Quorums | cards | template | yes | 3 | 3 | thin |
| 12 | Databases | Partitioning (sharding) | drawn | own | yes | 3 | 3 | full |
| 13 | Databases | SQL vs NoSQL | cards | template* | no | 3 | 3 | thin |
| 14 | Databases | CAP theorem | cards | template* | yes | 3 | 3 | thin |
| 15 | Databases | Strong and eventual consistency | cards | template* | optional | 3 | 3 | thin |
| 16 | Queues | Queues as buffers | drawn | own | yes | 3 | 3 | full |
| 17 | Queues | Delivery guarantees | drawn | own | yes | 3 | 3 | full |
| 18 | Queues | Partitioned logs | drawn | own | yes | 3 | 3 | full |
| 19 | Queues | Publish / subscribe | cards | template | optional | 3 | 3 | thin |
| 20 | Queues | Dead-letter queues | cards | template | yes | 3 | 3 | thin |
| 21 | Resilience | Rate limiting algorithms | drawn | own | yes | 4 | 3 | full |
| 22 | Resilience | Load shedding and backpressure | drawn | own | yes | 4 | 3 | full |
| 23 | Resilience | Retries, timeouts and circuit breakers | drawn | own | yes | 4 | 3 | full |
| 24 | Resilience | Bulkheads | cards | template | yes | 3 | 3 | thin |
| 25 | Resilience | Failover | cards | template | **add** | 3 | 3 | thin |
| 26 | Coordination | Failure detection | cards | template | yes | 3 | 3 | thin |
| 27 | Coordination | Raft consensus | cards | template | yes | 4 | 3 | thin |
| 28 | Coordination | Locks, leases and fencing | cards | own | yes | 3 | 3 | thin |
| 29 | Observability | Percentiles and tail latency | cards | template | yes | 4 | 3 | thin |
| 30 | Observability | Distributed tracing | cards | template | yes | 3 | 3 | thin |
| 31 | Observability | SLOs, error budgets and alerting | cards | template* | yes | 3 | 3 | thin |
| 32 | Observability | Logging and metrics | cards | template | no | 3 | 3 | thin |
| 33 | Storage | B-trees and page writes | cards | template | yes | 3 | 3 | thin |
| 34 | Storage | LSM trees and compaction | cards | template | yes | 3 | 3 | thin |
| 35 | Storage | Indexes and Bloom filters | cards | template | yes | 3 | 3 | thin |
| 36 | Storage | Write-ahead log | cards | template | **add** | 3 | 3 | thin |
| 37 | Transactions | Two-phase commit | cards | template | yes | 3 | 3 | thin |
| 38 | Transactions | Sagas and compensation | cards | template | yes | 2 | 3 | thin |
| 39 | Transactions | Idempotency keys and the outbox | cards | template | yes | 3 | 3 | thin |
| 40 | Edge | CDNs and edge caching | cards | template | yes | 3 | 3 | thin |
| 41 | Edge | DNS and traffic steering | cards | template | yes | 3 | 3 | thin |
| 42 | Edge | Connections and head-of-line blocking | cards | template | yes | 3 | 3 | thin |
| 43 | Edge | TCP | cards | template* | **add** | 3 | 3 | thin |
| 44 | Edge | HTTP | cards | template* | no | 3 | 3 | thin |
| 45 | Edge | TLS and HTTPS | cards | template* | no | 3 | 3 | thin |
| 46 | Edge | API gateway | cards | template | no | 3 | 3 | thin |
| 47 | Edge | WebSockets | cards | template | optional | 3 | 3 | thin |
| 48 | Walkthroughs | URL shortener | cards | template | yes | 3 | 3 | thin |
| 49 | Walkthroughs | News feed | cards | template | yes | 3 | 3 | thin |
| 50 | Walkthroughs | Chat system | cards | template | yes | 3 | 3 | thin |
| 51 | Walkthroughs | Notification system | cards | template | no | 3 | 3 | thin |
| 52 | Walkthroughs | File storage | cards | template | no | 3 | 3 | thin |
| 53 | Walkthroughs | Video streaming | cards | template | no | 3 | 3 | thin |
| 54 | Walkthroughs | Search service | cards | template | optional | 3 | 3 | thin |

## Analogies that sit too close together

| Concepts | Shared setting |
|---|---|
| Reverse proxy, API gateway | Reception desk and security desk |
| Publish/subscribe, CDNs, News feed | Newspapers |
| Delivery guarantees, Distributed tracing | Courier parcel |
| Stateless services, Partitioned logs, URL shortener | Tokens at a counter |
| Dead-letter queues, Chat system | Post office and undeliverable mail |

## Suggested rollout order

1. **Reference lesson**: Load Balancing.
2. **The other hand-written lessons** (2, 3, 10, 12, 16–18, 21–23): they already have art and diagrams, so they are the cheapest to move to the new layout.
3. **Core interview topics with thin content**: CAP, consistency models, quorums, failover, stateless services, cache invalidation, Raft, write-ahead log.
4. **Everything else**, one module at a time.
