import { topic } from './builder';

export const storageTopics = [
  topic({
    slug: 'write-ahead-log', module: 'storage', title: 'Write-ahead log', level: 'Intermediate', simId: 'write-ahead-log',
    summary: 'Record what you are about to change before changing it, so a crash can be recovered.',
    analogy: 'A chef’s order slip',
    story: ['A chef **writes each order** on a slip before cooking.', 'If the power cuts, the slips show what was promised.', 'Dishes already served are ticked.', 'On return, the chef finishes the unticked ones.'],
    items: [['🧾', 'An order', 'Change request', 'zap'], ['🧑‍🍳', 'Chef', 'Database', 'cpu'], ['📌', 'Slip on the spike', 'Log record', 'file'], ['🍽️', 'Cooked dish', 'Data pages', 'database'], ['⚡', 'Power cut', 'Crash recovery', 'alert']],
    differs: ['The log must be **flushed to disk** before saying yes.', 'Old log parts are removed after checkpoints.'],
    what: ['A **WAL** is an append-only record of changes.', 'It is written **before** the data pages.', 'Recovery replays it.'],
    steps: [['Receive a change', 'A transaction wants to commit.'], ['Append and flush', 'The record reaches durable storage.'], ['Update pages', 'Possibly much later, in batches.'], ['Replay', 'Redo logged changes that were not applied.'], ['Confirm commit', 'Safe once the log is flushed.']],
    costs: ['Data written twice.', 'Flush latency per commit.', 'The log needs disk space.'],
    rows: [['Flush every commit', 'No loss of confirmed data', 'Slower'], ['Group commit', 'Shares a flush', 'Small added wait'], ['Flush periodically', 'Fast', 'Recent commits can be lost']],
    takeaways: ['Log first, apply later.', 'Commit means the log is durable.', 'Recovery replays the log.', 'The same log can replicate.'],
    realWorld: ['PostgreSQL WAL, MySQL redo log.', 'Debezium reads these logs for change capture.'],
    quiz: [
      ['Multiple choice', 'What must happen before a commit is confirmed?', ['The log record is durably stored', 'it can then be replayed.'], ['All pages are rewritten', 'They can follow later.'], ['The server restarts', 'No.'], ['The client caches it', 'Not durable.']],
      ['Predict the outcome', 'Crash after the log flush but before pages update. On restart?', ['The change is replayed from the log', 'so it is not lost.'], ['The change is lost', 'It is in the log.'], ['The database deletes the log', 'No.'], ['Nothing can start', 'Recovery handles it.']],
      ['Scenario', 'Why is appending to a log faster than updating pages at random?', ['Sequential writes avoid seeking around', 'one append instead of many places.'], ['Logs are kept in RAM only', 'They are flushed.'], ['Logs skip the disk', 'No.'], ['Pages are bigger than logs', 'Not the reason.']],
    ],
  }),
];
