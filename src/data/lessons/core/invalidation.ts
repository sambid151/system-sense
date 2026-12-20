import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const invalidationLesson: RichLesson = {
  everyday: {
    scenario: [
      'The kitchen **runs out of soup** at noon.',
      'The menu board at the door **still lists it**, because a board does not update itself.',
      'Someone has to walk out and **wipe it off**, or it stays until tomorrow’s board.',
      'Until then, customers keep ordering something that is not there.',
    ],
    mapping: [
      ['The kitchen changes', 'Data update', 1],
      ['Telling the front', 'Invalidation', 2],
      ['The menu board', 'Cache entry', 3],
      ['A new board each day', 'TTL expiry', 4],
      ['Ordering a gone dish', 'Stale read', 5],
    ],
    why: 'A copy is only right until the original changes, and nothing tells the copy by itself.',
    differs: [
      'A shop has one board. Data is copied in **many places**: browser, CDN, shared cache, application memory.',
      'The message to the front can be **lost**.',
      'A reader can copy the **old** value just after it was wiped, and put it back.',
    ],
  },

  whatIsIt: [
    '**Cache invalidation** removes or replaces a cached copy once the source has changed.',
    'A **TTL** lets copies expire on their own.',
    '**Delete on write** removes the copy at the moment of change.',
    '**Versioned names** give new content a new key, so old copies are simply never asked for.',
  ],

  whyNeed: {
    before: ['Entries are just left to expire.', 'Users see old prices until they do.'],
    atScale: ['Short TTLs send the load back to the database.', 'Several layers each hold their own copy.'],
    benefits: ['Changes appear **quickly**.', 'TTLs can stay **long**, so the database stays quiet.', 'Fewer “I updated it but I still see the old one” reports.'],
  },

  steps: [
    { title: 'Write the database', detail: 'The source of truth changes first.' },
    { title: 'Delete the cached key', detail: 'Delete rather than overwrite: two writers cannot then leave the older value behind.' },
    { title: 'The next read misses', detail: 'The application asks the cache and finds nothing.' },
    { title: 'Load the new value', detail: 'It reads the database.' },
    { title: 'Fill the cache with a TTL', detail: 'The TTL is the safety net if a delete is ever lost.' },
  ],

  architecture: {
    caption: 'Cache-aside with delete on write. Pick a step number to highlight it.',
    height: 480,
    nodes: [
      n('wr', 90, 90, 'server', 'Writer', { sub: 'changes price', size: 'sm' }),
      n('db', 760, 90, 'database', 'Database', { sub: 'source of truth', tone: 'primary', size: 'sm' }),
      n('cache', 420, 260, 'layers', 'Cache', { sub: 'copy', tone: 'accent', size: 'sm' }),
      n('rd', 90, 400, 'server', 'Reader', { sub: 'serves pages', size: 'sm' }),
    ],
    edges: [
      e('wr', 'db', '1 · write', { step: 1, flow: true }),
      e('wr', 'cache', '2 · delete', { step: 2, dashed: true, tone: 'danger' }),
      e('rd', 'cache', '3 · miss', { step: 3, dashed: true, tone: 'warn' }),
      e('rd', 'db', '4 · load', { step: 4, flow: true, tone: 'primary', bend: 260 }),
      e('rd', 'cache', '5 · fill', { step: 5, tone: 'accent', bend: 110 }),
    ],
  },

  components: [
    { name: 'TTL', role: 'Bounds how long a copy can be wrong.' },
    { name: 'Invalidation message', role: 'Says which key to remove.' },
    { name: 'Change log stream', role: 'Reads the database’s log, so no change is forgotten.' },
    { name: 'Versioned key', role: 'A new name for new content, such as app.3f9a.js.' },
    { name: 'Purge API', role: 'Removes copies from a CDN.' },
  ],

  advantages: ['Fresh data soon after a change.', 'Long TTLs become safe.', 'Versioned names avoid invalidation altogether.'],
  tradeoffPoints: [
    'Delete messages can be **lost**.',
    'A slow reader can **restore an old value** after the delete.',
    'Every layer of caching has to be reached.',
    'Deleting a very popular key can cause a **stampede**.',
  ],
  whenToUse: ['Data that changes and must not look old, such as prices and permissions.', 'You want long TTLs for load but quick updates.', 'Content behind a CDN that editors change.'],
  whenNot: ['Content that never changes under the same name: cache it for a long time.', 'Data where a minute’s age is harmless: a short TTL is simpler.', 'Values that must always be exact: read the database.'],

  comparison: {
    columns: ['Method', 'How stale can it get?', 'Database load', 'Weakness'],
    rows: [
      ['TTL only', 'Up to the TTL', 'Higher with short TTLs', 'Every change waits'],
      ['Delete on write', 'Until the next write if a delete is lost', 'Low', 'No safety net'],
      ['Delete plus TTL', 'Normally none; at most the TTL', 'Low', 'Two mechanisms to run'],
      ['Versioned keys', 'None for new names', 'Low', 'Something must publish the new name'],
    ],
  },

  example: { title: 'A price change' },

  takeaways: [
    'Change the source first, then delete the copy.',
    'Always keep a TTL as a backstop.',
    'Delete rather than update.',
    'Version file names for static assets.',
    'List every place a copy lives.',
  ],

  related: [
    { slug: 'caching', why: 'The basics of cache-aside.' },
    { slug: 'write-policies', why: 'Other ways to keep the two in step.' },
    { slug: 'cdns', why: 'Purging copies at the edge.' },
    { slug: 'idempotency-and-outbox', why: 'Not losing the invalidation message.' },
  ],

  tryThis: ['**TTL only**: find a TTL that is both fresh and cheap.', '**Delete on write** with a lost message: how long does the old price stay?', 'Combine **delete and TTL**.'],
  comparisonTitle: 'Ways to invalidate',

  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'A reader misses, loads the old price, then pauses. Meanwhile the price is updated and the key deleted. The reader then fills the cache. What is cached?',
      options: ['The old price, until the TTL expires or the next delete', 'The new price', 'Nothing', 'Both prices'],
      answer: 0,
      explanation: 'The fill happens after the delete, so it restores the old value. A TTL limits the damage; version checks can prevent it.',
      feedback: ['Right: a classic race, and a good reason to keep a TTL.', 'The reader is holding the value it loaded earlier.', 'The fill writes an entry.', 'A key holds one value.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Prices cached for an hour', happens: 'A price is corrected, but shoppers see the old one.', response: 'An hour is too long to wait. Shortening the TTL to seconds would hammer the database.' },
      { stage: 'Add delete on write', happens: 'Saving a price now removes its key.', response: 'The next view loads the new price, and the TTL can stay long.' },
      { stage: 'A delete is lost', happens: 'The cache was briefly unreachable.', response: 'The TTL bounds the damage. Retrying deletes from the database’s change log closes the gap further.' },
      { stage: 'A CDN sits in front', happens: 'The page is also cached at the edge.', response: 'Purge it there too, or the application is right and users still see the old page.' },
      { stage: 'Scripts and images', happens: 'A new release changes app.js.', response: 'Publish it under a **new hashed name**. Nothing needs purging.' },
    ],
    moreTables: [],
    simNote: 'One key, read 10 times a second for 10 minutes. It does not model the reader race, several cache layers or retried deletes.',
  },
};
