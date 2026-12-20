import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const writePoliciesLesson: RichLesson = {
  everyday: {
    scenario: [
      'A shopkeeper has a **pad on the counter** and an **account book** in the back.',
      'Writing each sale in both at once is safe, but the customer waits.',
      'Writing only on the pad and copying up **at night** is quick.',
      'If the pad goes missing before night, the day’s sales are **gone**.',
    ],
    mapping: [
      ['A sale', 'Write', 1],
      ['The shopkeeper', 'Application', 2],
      ['The counter pad', 'Cache', 3],
      ['The account book', 'Database', 4],
      ['Losing the pad', 'Cache crash', 5],
    ],
    why: 'It makes the choice between speed and safety easy to see.',
    differs: [
      'A real cache can keep **copies** on other machines, which lowers the risk without removing it.',
      'Copying at night lists every sale. A write-back cache **combines** repeated changes to one key.',
      'There is a third habit, **cache-aside**: write the book and cross the line off the pad.',
    ],
  },

  whatIsIt: [
    'A **write policy** decides when a change reaches the database, relative to the cache.',
    '**Write-through**: update cache and database before replying.',
    '**Write-back** (write-behind): update the cache, reply, and save to the database later.',
    '**Cache-aside**: write the database, then delete the cached copy.',
  ],

  whyNeed: {
    before: ['Every write waits for the database.', 'The cache and database can quietly disagree.'],
    atScale: ['Counters and metrics can produce more writes than a database wants to take.', 'Data read right after writing should not miss.'],
    benefits: ['**Write-through**: the cache is warm and current.', '**Write-back**: fast replies and far fewer database writes.', '**Cache-aside**: simple, and caches only what is read.'],
  },

  steps: [
    { title: 'Write-through: both together', detail: 'The application writes to the cache, which saves to the database before the reply.' },
    { title: 'Write-back: cache only', detail: 'The value is stored in the cache, the key is marked dirty and the reply goes at once.' },
    { title: 'Flush later', detail: 'Dirty keys are written in batches. Many changes to one key become one write.' },
    { title: 'A crash before the flush', detail: 'Anything still dirty is lost, although the client was told it had succeeded.' },
    { title: 'Cache-aside: database, then delete', detail: 'The application writes the database and removes the cached copy. The next read reloads it.' },
  ],

  architecture: {
    caption: 'Three separate policies, not one sequence: step 1 is write-through, steps 2 to 4 are write-back, step 5 is cache-aside.',
    height: 600,
    nodes: [
      n('app', 90, 260, 'server', 'Application', { sub: 'writes', size: 'sm' }),
      n('cache', 520, 110, 'layers', 'Cache', { sub: 'fast, volatile', tone: 'accent', size: 'sm' }),
      n('dirty', 520, 430, 'queue', 'Dirty keys', { sub: 'not saved yet', tone: 'warn', size: 'sm' }),
      n('db', 860, 260, 'database', 'Database', { sub: 'durable', tone: 'primary', size: 'sm' }),
    ],
    edges: [
      e('app', 'cache', '1 · write', { step: 1, flow: true, tone: 'accent', bend: -120 }),
      e('cache', 'db', '1 · save now', { step: 1, flow: true, tone: 'accent' }),
      e('app', 'cache', '2 · write', { step: 2, flow: true, tone: 'warn' }),
      e('cache', 'dirty', '2 · mark', { step: 2, dashed: true, tone: 'warn', bend: 120 }),
      e('dirty', 'db', '3 · flush', { step: 3, flow: true, tone: 'warn' }),
      e('cache', 'dirty', '4 · lost ✗', { step: 4, dashed: true, tone: 'danger', bend: -120 }),
      e('app', 'db', '5 · write', { step: 5, flow: true, tone: 'primary', bend: 560 }),
      e('app', 'cache', '5 · delete', { step: 5, dashed: true, tone: 'primary', bend: 120 }),
    ],
  },

  components: [
    { name: 'Cache', role: 'Holds the newest values in memory.' },
    { name: 'Dirty set', role: 'Keys changed in the cache but not yet saved.' },
    { name: 'Flusher', role: 'Writes dirty keys to the database in batches.' },
    { name: 'Persistence or replica', role: 'Reduces what a cache crash can lose.' },
    { name: 'Database', role: 'The durable copy.' },
  ],

  advantages: ['Write-through keeps reads fresh and warm.', 'Write-back absorbs bursts of writes.', 'Cache-aside is simple and tolerates a cache outage.'],
  tradeoffPoints: [
    'Write-through makes **every write slower**.',
    'Write-back can **lose confirmed writes**.',
    'Write-through and write-back cache data that may **never be read**.',
    'Cache-aside takes a **miss** after every write.',
    'Updating two places can leave them **different** if one step fails.',
  ],
  whenToUse: ['Write-back: view counts, metrics, presence.', 'Write-through: data read straight after it is written.', 'Cache-aside: the sensible default.'],
  whenNot: ['Money, orders or stock in a write-back cache.', 'Write-through for data written often and rarely read.', 'Any cache at all when the database is comfortably fast enough.'],

  comparison: {
    columns: ['Policy', 'Write speed', 'Can lose confirmed writes?', 'Weakness'],
    rows: [
      ['Cache-aside', 'Database speed', 'No', 'Miss after each write'],
      ['Write-through', 'Slowest', 'No', 'Slower writes'],
      ['Write-back', 'Fastest', 'Yes', 'Data loss on a crash'],
    ],
  },

  example: { title: 'Views and profiles' },

  takeaways: [
    'Decide what you could bear to lose.',
    'Write-back is fast and risky.',
    'Write-through is safe and slower.',
    'Cache-aside is the common default.',
    'One system can use different policies for different data.',
  ],

  related: [
    { slug: 'caching', why: 'The read side.' },
    { slug: 'cache-invalidation', why: 'Keeping copies correct.' },
    { slug: 'write-ahead-log', why: 'How databases make writes durable.' },
    { slug: 'queues-as-buffers', why: 'Another way to defer writes safely.' },
  ],

  tryThis: ['Try **write-back** with a crash.', 'Compare **database writes** across the policies.', 'Raise the **share of writes**.'],
  comparisonTitle: 'Comparing write policies',

  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'A video gets 1,000 views a second. A write-back cache flushes its total every 5 seconds. How often is the database written for that video?',
      options: ['Once every 5 seconds', '1,000 times a second', 'Never', 'Once per viewer'],
      answer: 0,
      explanation: 'The 5,000 increments between flushes are combined into one write of the new total.',
      feedback: ['Right: that is the whole attraction.', 'That is what write-through would do.', 'It is written at each flush.', 'Increments are combined, not written one by one.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Counting views', happens: 'A popular video gets **1,000 views a second**.', response: 'Writing each one to the database would be 1,000 writes a second for a single number.' },
      { stage: 'Switch to write-back', happens: 'Views are counted in the cache.', response: 'Flushing every 5 seconds turns **5,000 increments into one write**.' },
      { stage: 'The cache node dies', happens: 'Counts since the last flush vanish.', response: 'Up to 5 seconds of views are lost. For a view counter that is a fair price.' },
      { stage: 'A user changes their profile', happens: 'They expect to see it at once, and never to lose it.', response: 'Use **write-through**: database and cache are both updated before “saved” appears.' },
      { stage: 'Stock and payments', happens: 'A wrong or missing value costs real money.', response: 'Write the database and **delete** the cached copy. Never write-back here.' },
    ],
    moreTables: [],
    simNote: 'Ten keys, 400 operations and one cache with no eviction. Latencies are fixed numbers, and write-back flushes every 40 operations.',
  },
};
