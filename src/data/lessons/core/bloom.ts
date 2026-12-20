import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const bloomLesson: RichLesson = {
  everyday: {
    scenario: [
      'A bouncer carries a **card of boxes** instead of the whole guest list.',
      'Each invited name ticks **three boxes** chosen from its letters.',
      'An **empty** box means the visitor is definitely not invited.',
      'All three ticked means **check the real list**, because it might be chance.',
    ],
    mapping: [
      ['A visitor’s name', 'Lookup key', 1],
      ['The card of boxes', 'Bit array', 2],
      ['An empty box', 'Definitely absent', 3],
      ['Checking the full list', 'Reading the data', 4],
      ['Ticked but not invited', 'False positive', 5],
    ],
    why: 'A tiny card rules most strangers out before any expensive checking.',
    differs: [
      'Ticks cannot be **erased** in a basic filter, since other names share boxes.',
      'The card’s size and the ticks per name are chosen from the **expected number** of guests.',
      'It can be wrong with a “maybe”, but never with a “no”.',
    ],
  },

  whatIsIt: [
    'A **Bloom filter** is a compact test of whether something is in a set.',
    'It is an array of **bits** and a few **hash functions**.',
    'Its answers are “**definitely not**” or “**maybe**”.',
    'It does not store the items, so it cannot list or return them.',
  ],

  whyNeed: {
    before: ['Every lookup reads the disk, even for keys that are not there.', 'Holding all keys in memory costs too much.'],
    atScale: ['With many files or shards, most do not contain the key.', 'Wasted reads add up to real latency.'],
    benefits: ['**Avoids useless reads**.', 'A few bits per item.', 'Checks are very fast.'],
  },

  steps: [
    { title: 'Ask for a key', detail: 'The lookup reaches the storage engine.' },
    { title: 'Check k bits', detail: 'The key is hashed k times, giving k positions in the bit array.' },
    { title: 'All set: maybe present', detail: 'Read the file. It may still not hold the key.' },
    { title: 'Any zero: definitely absent', detail: 'Skip the file completely.' },
    { title: 'Answer', detail: 'Return the value, or “not found”.' },
  ],

  architecture: {
    caption: 'The filter sits in memory in front of a file on disk. Pick a step number to highlight it.',
    height: 520,
    nodes: [
      n('look', 90, 260, 'search', 'Lookup', { sub: 'get(key)', size: 'sm' }),
      n('hash', 340, 260, 'hash', 'Hash k times', { sub: 'positions', size: 'sm' }),
      n('bits', 600, 260, 'filter', 'Bit array', { sub: 'in memory', tone: 'primary', size: 'sm' }),
      n('file', 880, 120, 'disk', 'Data file', { sub: 'on disk', tone: 'warn', size: 'sm' }),
      n('skip', 880, 420, 'check', 'Skip it', { sub: 'not there', tone: 'accent', size: 'sm' }),
    ],
    edges: [
      e('look', 'hash', '1 · get', { step: 1, flow: true }),
      e('hash', 'bits', '2 · check', { step: 2, flow: true, tone: 'primary' }),
      e('bits', 'file', '3 · maybe', { step: 3, flow: true, tone: 'warn' }),
      e('bits', 'skip', '4 · no', { step: 4, flow: true, tone: 'accent' }),
      e('file', 'look', '5 · value', { step: 5, dashed: true, tone: 'primary', bend: 130 }),
      e('skip', 'look', '5 · not found', { step: 5, dashed: true, tone: 'accent', bend: -150 }),
    ],
  },

  components: [
    { name: 'Bit array', role: 'm bits, all zero at the start.' },
    { name: 'Hash functions', role: 'k positions for each item.' },
    { name: 'False-positive rate', role: 'Set by m, k and the number of items n.' },
    { name: 'The real data', role: 'Has the final say when the answer is maybe.' },
  ],

  advantages: ['Tiny and fast.', 'Never a false “no”.', 'Filters of the same shape can be combined.'],
  tradeoffPoints: [
    '**False positives** cause some wasted reads.',
    'No deletion without a variant such as a counting filter.',
    'Must be **sized in advance**; it degrades as it overfills.',
    'Cannot return or list the items.',
  ],
  whenToUse: ['Avoiding expensive lookups for keys that are usually absent.', 'Skipping files in LSM storage engines.', 'A quick first check before a remote call.'],
  whenNot: ['You need an exact answer.', 'Nearly every key you ask about is present.', 'The set is small enough to keep in a hash set.'],

  comparison: {
    columns: ['Structure', 'Memory', 'Errors', 'Can delete?'],
    rows: [
      ['Hash set', 'Large', 'None', 'Yes'],
      ['Bloom filter', 'Small', 'False positives', 'No'],
      ['Cuckoo filter', 'Small', 'False positives', 'Yes'],
    ],
  },

  example: { title: 'Is this username taken?' },

  takeaways: [
    '“No” means no.',
    '“Maybe” needs checking.',
    'About 10 bits per item gives about a 1% error rate.',
    'Size it for the items you expect.',
    'The database stays the authority.',
  ],

  related: [
    { slug: 'lsm-trees', why: 'Where filters are used heavily.' },
    { slug: 'btrees', why: 'Indexes that actually locate data.' },
    { slug: 'caching', why: 'Another way to skip work.' },
    { slug: 'cdns', why: 'Used to avoid caching one-off requests.' },
  ],

  tryThis: ['Raise the number of **bits**.', 'Change the number of **hashes**.', 'Test a word that was never added.'],
  comparisonTitle: 'Set membership options',

  quizNotes: [
    { kind: 'Multiple choice', feedback: ['It is certain.', 'Right: no false negatives.', 'k does not change that.', 'Not a coin flip.'] },
    { kind: 'Predict the outcome', feedback: ['Too few hashes.', 'Right: about 0.7 × 10.', 'Too many bits get set.', 'Far too many.'] },
    { kind: 'Scenario', feedback: ['It uses the first column.', 'It uses both columns.', 'Right: the first column is skipped.', 'The index is already in this order.'] },
  ],
  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'A filter sized for 1 million items now holds 5 million. What happens?',
      options: ['False positives rise sharply, so build a larger filter', 'It starts missing items that were added', 'It stops accepting new items', 'Nothing changes'],
      answer: 0,
      explanation: 'More items set more bits until most are set, and then almost everything looks present.',
      feedback: ['Right: it never forgets, but it stops being useful.', 'Set bits are never cleared, so there are no false negatives.', 'It accepts them and gets worse.', 'The error rate depends on how full it is.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Ask the database every time', happens: 'Sign-up checks each username against **10 million** accounts.', response: 'It works, but most new names are free and each still costs a query.' },
      { stage: 'Add a filter', happens: 'At 10 bits a name it takes about **12.5 MB** of memory.', response: 'With seven hashes, about 1% of free names are wrongly flagged.' },
      { stage: 'A “no”', happens: 'The filter has a zero bit for this name.', response: 'Say “available” at once, with no query. A **unique constraint** still guards the final insert.' },
      { stage: 'A “maybe”', happens: 'All the bits are set.', response: 'Query the database. Usually the name is taken; occasionally it was a false positive.' },
      { stage: 'The service grows', happens: 'Accounts pass what the filter was sized for, and some are deleted.', response: 'Build a **new, larger filter** from the database and switch over.' },
    ],
    moreTables: [
      {
        title: 'Filter or index?',
        columns: ['Question', 'Bloom filter', 'Index'],
        rows: [
          ['What it answers', 'Could this be here?', 'Where is it?'],
          ['Exact?', 'No', 'Yes'],
          ['Memory', 'A few bits an item', 'The keys and pointers'],
          ['Range queries', 'No', 'Yes, for a B-tree'],
        ],
      },
    ],
    simNote: 'Its numbers are tiny, at most 128 bits and 14 words, so the measured error rate can differ from the formula.',
  },
};
