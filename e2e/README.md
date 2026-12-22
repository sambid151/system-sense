# Browser tests

End-to-end checks of the built app with Playwright. Unit tests (`npm test`) are separate and run in Node.

## Setting up

```bash
npm install
npx playwright install chromium firefox webkit
```

## Running

| Command | What it runs |
| --- | --- |
| `npm run test:e2e:smoke` | The `@smoke` subset in Chromium, for a quick check |
| `npm run test:e2e:chromium` | Everything in Chromium |
| `npm run test:e2e:cross-browser` | Firefox and WebKit (everything except `@chromium-only`) |
| `npm run test:e2e` | All three engines |
| `npm run test:e2e:a11y` | The axe scans (`@a11y`) |
| `npx playwright test tabs --project=firefox` | One file in one engine |
| `npx playwright test -g "reset is ordered" --repeat-each=10` | One test, repeated, to look for flakiness |

Each run builds the app and serves it on port 4180, which must be free. A failed test leaves a screenshot and a trace
under `test-results/` (`npx playwright show-trace <trace.zip>`); the HTML report is in `playwright-report/`
(`npx playwright show-report`). Both folders are ignored by git.

## Layout

| File | Covers |
| --- | --- |
| `navigation`, `routes` | Home, Curriculum, module and lesson navigation; every lesson and lab route |
| `search-filters` | Search dialog, curriculum and playground filters, keyboard use |
| `theme` | Light, dark, following the system, the saved choice |
| `lesson-navigation` | Section bar, side list, scroll-spy |
| `diagrams` | Expand, zoom, drag, text version, focus return |
| `labs` | Lab challenges, charts, Build a system |
| `learning` | Quizzes, completion and mastery, recommendations, resume |
| `progress-data` | Persistence, migration, export, import, safety copy |
| `tabs` | Several tabs: turns, ordering, stalled, closed, reloaded and crashed tabs |
| `safety` | No storage, refused writes, no Web Locks, records from a newer version |
| `loading` | On-demand loading: lab and lesson content, search code, slow and failed page downloads, address-opened pages |
| `a11y`, `responsive` | axe scans; sideways overflow at five widths |

`support/` holds the fixtures (`seed`, a console-error guard that applies to every test, `saved`, `holdWriteLock`,
`downloadedText`, `axeViolations`), deterministic data, and shared learner actions.

## Writing tests

* Each test has its own browser context. Seed state with `seed(...)`; never rely on another test.
* Select by role, label or text. Wait on what the learner sees or on `saved(page)`, not on time.
* Two tests do use time on purpose: a simultaneous click needs a shared start, and "no further writes" needs a window
  to watch.
* A replacement (reset, import, restore) is refused after 2 s if another tab holds the lock, so tests that queue one
  behind `holdWriteLock` press the button with `dispatchEvent('click')`.
* Traces are recorded only for Chromium: recording one slows Firefox and WebKit enough to time out the multi-tab
  tests. Debug those with `--trace=on` on a single test.
* To hold a download back until a state has been seen, `route` the file and await a promise you resolve afterwards; a
  fixed delay makes the check depend on timing.
* No retries are configured. A test that sometimes fails is a bug in the test or the app.
