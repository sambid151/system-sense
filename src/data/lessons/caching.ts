import type { RichLesson } from '../../types';
import { e, n } from '../notes/dsl';
import { cachingGuided } from './guided/scaling';

export const cachingLesson: RichLesson = {
  everyday: {
    scenario: [
      'A student keeps the **five books** they use most on their desk.',
      'Grabbing one of those takes seconds; anything else means a **ten-minute walk** to the shelves.',
      'When a sixth book comes back to the desk, **one has to go**.',
      'If the library prints a new edition, the old copy on the desk is **out of date** until someone swaps it.',
    ],
    mapping: [
      ['The student', 'Application', 1],
      ['The desk', 'Cache', 2],
      ['The library shelves', 'Database', 3],
      ['The return cart', 'Eviction', 4],
      ['An old edition still on the desk', 'Stale data', 5],
    ],
    why: 'In both, a small nearby space holds what is used most, so the slow trip happens only when something is missing.',
    differs: [
      'A book does not change by itself. Cached data goes stale whenever the **database is updated**.',
      'Many students share one cache, and they can all miss the same popular item at once (a **stampede**).',
      'A cache can restart and be **empty**, sending every request to the database until it warms up.',
    ],
  },

  whatIsIt: [
    'A **cache** is a small, fast store holding copies of data that is expensive to fetch or compute.',
    'A **hit** means the answer was in the cache; a **miss** means going to the database.',
    'The **hit ratio** (hits ÷ requests) tells you how much work the cache is saving.',
    'The cache is a copy: the **database remains the source of truth**.',
  ],

  whyNeed: {
    before: ['Every read goes to the database, even for data asked for thousands of times.', 'Users wait for a disk or network-bound query each time.'],
    atScale: ['The database becomes the bottleneck and is costly to scale.', 'A few popular items receive most of the reads.'],
    benefits: ['**Lower latency** for repeat reads.', '**Far less load** on the database.', 'Absorbs **read spikes**.'],
  },

  steps: [
    { title: 'The application asks the cache', detail: 'It looks the key up first, for example user:42.' },
    { title: 'Hit: answer immediately', detail: 'The cached value is returned and the database is not touched.' },
    { title: 'Miss: read the database', detail: 'The application fetches the value from the source of truth.' },
    { title: 'Fill the cache', detail: 'The application stores the value with a TTL, so the next request is a hit. This is the cache-aside pattern.' },
    { title: 'Evict when full', detail: 'An eviction policy such as LRU or LFU removes an entry to make room.' },
    { title: 'On an update, write the database and delete the key', detail: 'The next read misses and fetches the new value. Updating the cached value instead risks two writers leaving the older one behind.' },
  ],
  architecture: {
    caption: 'Cache-aside: the application talks to both the cache and the database; the two never talk to each other. Pick a step number to highlight it.',
    height: 500,
    nodes: [
      n('app', 100, 300, 'server', 'Application', { sub: 'owns the logic', size: 'sm' }),
      n('cache', 500, 120, 'zap', 'Cache', { sub: 'small, in memory', size: 'sm', tone: 'accent' }),
      n('db', 880, 300, 'database', 'Database', { sub: 'source of truth', size: 'sm', tone: 'primary' }),
      n('evict', 880, 80, 'trash', 'Evicted entry', { sub: 'makes room', size: 'sm', tone: 'muted' }),
    ],
    edges: [
      e('app', 'cache', '1 · get key', { step: 1, flow: true }),
      e('cache', 'app', '2 · hit', { step: 2, flow: true, tone: 'accent', bend: -110 }),
      e('app', 'db', '3 · miss: read', { step: 3, dashed: true, tone: 'warn' }),
      e('db', 'app', undefined, { step: 3, dashed: true, tone: 'warn', bend: -80 }),
      e('app', 'cache', '4 · fill', { step: 4, tone: 'primary', bend: -110 }),
      e('cache', 'evict', '5 · evict', { step: 5, dashed: true, tone: 'muted' }),
      e('app', 'db', '6 · write', { step: 6, flow: true, tone: 'primary', bend: 200 }),
      e('app', 'cache', '6 · delete key', { step: 6, dashed: true, tone: 'danger', bend: -220 }),
    ],
  },

  components: [
    { name: 'Cache store', role: 'In-memory key-value store such as Redis or Memcached.' },
    { name: 'Cache key', role: 'Identifies one cached answer, for example user:42.' },
    { name: 'TTL', role: 'How long an entry may be used before it expires.' },
    { name: 'Eviction policy', role: 'Chooses what to remove when the cache is full.' },
    { name: 'Invalidation', role: 'Removes or updates an entry when the source data changes.' },
    { name: 'Database', role: 'Holds the authoritative data.' },
  ],

  advantages: ['Reads are much faster when they hit.', 'Protects the database from repeated queries.', 'Small caches work well when popularity is skewed.'],
  tradeoffPoints: [
    'Data can be **stale**.',
    'Invalidation is easy to get wrong.',
    'Another component that can fail; if it does, the database must survive the full load.',
    'A **stampede** can hit the database when a popular key expires.',
    'Memory is limited and costs money.',
  ],
  whenToUse: ['Reads greatly outnumber writes.', 'The same items are asked for repeatedly.', 'Slightly old data is acceptable.'],
  whenNot: ['Data must always be exactly current, such as an account balance used to approve a payment.', 'Every request asks for something different, so the hit ratio stays low.', 'The database is already fast enough.'],

  comparison: {
    columns: ['Pattern', 'How it writes', 'Good when', 'Risk'],
    rows: [
      ['Cache-aside', 'App writes the DB and deletes the cache entry', 'General purpose reads', 'Brief staleness; miss costs extra steps'],
      ['Write-through', 'Writes go to cache and DB together', 'Read right after write', 'Slower writes; caches unused data'],
      ['Write-back', 'Writes the cache now, the DB later', 'Very high write rates', 'Data lost if the cache dies first'],
    ],
  },

  // Told in stages by guided.scenario.
  example: { title: 'A product page' },

  takeaways: [
    'A cache keeps hot data close; the database stays the source of truth.',
    'Hit ratio decides how useful it is.',
    'LRU is a sensible default; frequency-aware policies resist one-off scans.',
    'Every cache needs a plan for staleness: TTL, invalidation or both.',
    'Plan for the cache being empty or down.',
  ],

  related: [
    { slug: 'cdns', why: 'Caching at the edge, close to users.' },
    { slug: 'load-balancing', why: 'Spread the requests in front of the cache.' },
    { slug: 'consistent-hashing', why: 'Split a cache across many nodes.' },
    { slug: 'replication-lag', why: 'Another way copies of data go stale.' },
  ],

  tryThis: [
    'Press **Step** a few times and watch hits, misses and what gets evicted.',
    'Run **LRU** with popular keys plus scans, then switch to **LFU** and compare.',
    'Increase cache slots and see where extra room stops helping much.',
  ],
  guided: cachingGuided,
  comparisonTitle: 'Comparing write patterns',

  quizNotes: [
    { kind: 'Scenario', feedback: ['Right: a scan touches each key once, so frequency-aware eviction keeps the daily favourites.', 'A shorter TTL expires good entries too.', 'FIFO ignores use entirely and is no better under scans.', 'A second database does not change what the cache holds.'] },
    { kind: 'Multiple choice', feedback: ['A miss is normal and should not fail.', 'Right: the application reads the database and fills the cache.', 'That is read-through, where the cache itself loads data.', 'The database does not push values in cache-aside.'] },
    { kind: 'Multiple choice', feedback: ['Right: coalesce the requests or refresh the key early.', 'Write-back is a write pattern.', 'Warming is filling a cache before traffic arrives.', 'Eviction is removing entries for space.'] },
  ],
  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'A price is updated in the database, but the cache entry has a 1 hour TTL and nothing invalidates it. What do users see?',
      options: ['The new price immediately', 'The old price until the entry expires or is evicted', 'An error', 'A random mix of old and new on every request from one cache'],
      answer: 1,
      explanation: 'The cache does not know the database changed. Delete the key on update, or accept staleness up to the TTL.',
      feedback: ['The cache answers without asking the database.', 'Right: staleness is bounded by the TTL unless you invalidate.', 'Stale data is returned normally, with no error.', 'A single cache entry holds one value.'],
    },
  ],
};
