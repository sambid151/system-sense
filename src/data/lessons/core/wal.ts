import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const walLesson: RichLesson = {
  everyday: {
    scenario: [
      'A busy chef puts an **order slip on a spike** before starting to cook.',
      'Writing a slip takes seconds; cooking and plating take far longer.',
      'If the power cuts, the slips show **exactly what was promised**.',
      'Dishes already served are ticked off, and the rest are cooked from the slips.',
    ],
    mapping: [
      ['An order', 'Change request', 1],
      ['The chef', 'Database', 2],
      ['A slip on the spike', 'Log record', 3],
      ['A cooked dish', 'Data pages', 4],
      ['A power cut', 'Crash and recovery', 5],
    ],
    why: 'A short note, written in order, is quick to save and tells you what still has to be done.',
    differs: [
      'A slip is safe once on the spike. A log record is safe only once **flushed to disk**, not merely written to memory.',
      'Old slips are thrown away. A log is trimmed after a **checkpoint** confirms the data files are up to date.',
      'Replaying must give the same result even if done **twice**.',
    ],
  },

  whatIsIt: [
    'A **write-ahead log** (WAL) is an append-only record of changes.',
    'Each change is written to the log, and flushed, **before** the data files are updated.',
    'A commit is confirmed once its log record is durable.',
    'After a crash the database **replays** the log to rebuild what was missing.',
  ],

  whyNeed: {
    before: ['Data files are updated in place, at scattered positions.', 'A crash halfway through leaves them inconsistent.'],
    atScale: ['Thousands of commits a second cannot each rewrite many pages.', 'Confirmed payments must survive any restart.'],
    benefits: ['**Durability**: confirmed means recoverable.', '**Speed**: one sequential append instead of many scattered writes.', 'The same stream can feed **replicas** and change capture.'],
  },

  steps: [
    { title: 'Receive a change', detail: 'A transaction asks to commit.' },
    { title: 'Append to the log and flush', detail: 'The record reaches durable storage. Many commits can share one flush (group commit).' },
    { title: 'Confirm the commit', detail: 'The application is told it succeeded, although the data files may be unchanged.' },
    { title: 'Update the data files later', detail: 'Changed pages are written in batches. A checkpoint then lets old log be removed.' },
    { title: 'Replay after a crash', detail: 'Logged changes missing from the data files are applied again.' },
  ],

  architecture: {
    caption: 'The log is written first; the data files catch up later. Pick a step number to highlight it.',
    height: 520,
    nodes: [
      n('app', 90, 260, 'server', 'Application', { sub: 'commits', size: 'sm' }),
      n('db', 390, 260, 'cpu', 'Database', { sub: 'pages in memory', tone: 'primary', size: 'sm' }),
      n('log', 760, 90, 'disk', 'Log on disk', { sub: 'append only', tone: 'accent', size: 'sm' }),
      n('data', 760, 430, 'database', 'Data files', { sub: 'updated later', size: 'sm' }),
    ],
    edges: [
      e('app', 'db', '1 · commit', { step: 1, flow: true }),
      e('db', 'log', '2 · append', { step: 2, flow: true, tone: 'accent' }),
      e('db', 'app', '3 · OK', { step: 3, dashed: true, tone: 'primary', bend: 100 }),
      e('db', 'data', '4 · later', { step: 4, dashed: true, tone: 'primary' }),
      e('log', 'data', '5 · replay', { step: 5, dashed: true, tone: 'danger' }),
    ],
  },

  components: [
    { name: 'Log record', role: 'What changed, with a position number.' },
    { name: 'Flush (fsync)', role: 'Forces the record from memory to durable storage.' },
    { name: 'Group commit', role: 'Lets many transactions share one flush.' },
    { name: 'Checkpoint', role: 'Marks how far the data files are up to date.' },
    { name: 'Recovery', role: 'Replays the log after a crash.' },
  ],

  advantages: ['Survives crashes without losing confirmed changes.', 'Fast commits through sequential writes.', 'Enables replication and point-in-time recovery.'],
  tradeoffPoints: [
    'Data is written **twice**: log and data files.',
    'Each commit waits for a **flush**.',
    'The log needs disk space and must be trimmed.',
    'Long recovery if checkpoints are rare.',
  ],
  whenToUse: ['Any database holding data you cannot lose.', 'A storage engine that buffers changes in memory.', 'You want to stream changes to other systems.'],
  whenNot: ['A cache that can be rebuilt from elsewhere.', 'Temporary data where losing the last seconds is fine.', 'Writing your own: use a database that already has one.'],

  comparison: {
    columns: ['Flush setting', 'Lost on a crash', 'Speed', 'Fits'],
    rows: [
      ['Every commit', 'Nothing confirmed', 'Slowest', 'Payments'],
      ['Group commit', 'Nothing confirmed', 'Fast under load', 'Busy databases'],
      ['Every second or so', 'Up to the last interval', 'Fastest', 'Logs and metrics'],
    ],
  },

  example: { title: 'A payment and a power cut' },

  takeaways: [
    'Log first, apply later.',
    'Committed means the log record is durable.',
    'Group commit keeps safety and cuts flushes.',
    'Flushing on a timer can lose confirmed changes.',
    'Checkpoints keep recovery short.',
  ],

  related: [
    { slug: 'btrees', why: 'The pages the log protects.' },
    { slug: 'lsm-trees', why: 'Also writes a log first.' },
    { slug: 'replication-lag', why: 'Replicas apply the same log.' },
    { slug: 'idempotency-and-outbox', why: 'Change capture reads the log.' },
  ],

  tryThis: ['With **no log**, see which payments vanish.', 'Flush **on every commit** and count the flushes.', 'Compare flushing **now and then** with **group commit**.'],
  comparisonTitle: 'Comparing flush settings',

  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'A database flushes its log once a second and confirms commits immediately. The power fails. What can happen?',
      options: ['Commits confirmed in the last second or so are lost', 'Nothing, because a log exists', 'The whole database is lost', 'Only reads are lost'],
      answer: 0,
      explanation: 'A record that is still in memory is not yet in the log on disk. Having a log is not enough: it must be flushed before you confirm.',
      feedback: ['Right: fast, but it risks the latest commits.', 'The unflushed part of the log is gone.', 'Older flushed changes survive and are replayed.', 'Reads change nothing to lose.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'A payment arrives', happens: 'A transfer changes two account rows.', response: 'The database appends one record describing both changes and **flushes** it.' },
      { stage: 'The app is told “done”', happens: 'The data files still hold the old balances.', response: 'That is safe: the truth is now in the log.' },
      { stage: 'The power fails', happens: 'Changed pages in memory are lost.', response: 'On restart, replay applies the logged transfer to the data files.' },
      { stage: 'Traffic climbs', happens: 'A flush per commit becomes the limit.', response: '**Group commit**: transactions arriving together share one flush, and each is confirmed only after it.' },
      { stage: 'The log keeps growing', happens: 'Disk fills and recovery would take too long.', response: 'A checkpoint writes changed pages out, after which older log can be removed or archived.' },
    ],
    moreTables: [],
    simNote: '157 commits and then one crash. It counts flushes and losses; it does not measure time or replay real records.',
  },
};
