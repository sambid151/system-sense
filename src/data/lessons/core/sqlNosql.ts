import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const sqlNosqlLesson: RichLesson = {
  everyday: {
    scenario: [
      'A clerk can keep records in a **ledger** with ruled columns, or in a **box of folders**.',
      'In the ledger every entry has the same shape and can **point to** others.',
      'A folder holds whatever that customer needs, all in one place.',
      'Totals across everyone are easy in the ledger; pulling one whole file is easy from the box.',
    ],
    mapping: [
      ['The clerk', 'Application', 1],
      ['“What will I ask?”', 'Access patterns', 2],
      ['The ledger book', 'SQL tables', 3],
      ['The box of folders', 'Document store', 4],
      ['Entries that point to each other', 'Joins', 5],
    ],
    why: 'The right container depends on the questions you will ask it.',
    differs: [
      'Many databases now offer **both** styles, such as JSON columns in SQL.',
      '“NoSQL” covers very different things: key-value, document, wide-column and graph.',
      'Neither is faster in general. A query is fast when the data is **laid out for it**.',
    ],
  },

  whatIsIt: [
    '**SQL** (relational) databases keep tables with a schema, and support joins and transactions.',
    '**NoSQL** is a family of other models, each shaped for particular access patterns.',
    'Key-value and document stores usually fetch a whole record **by its key**.',
    'The choice is about **how you read and write**, not about how modern it sounds.',
  ],

  whyNeed: {
    before: ['One relational database holds everything.', 'That is often exactly right.'],
    atScale: ['Some data grows past one machine and is only ever read by key.', 'Some records differ so much that fixed columns get awkward.'],
    benefits: ['**SQL**: flexible questions and strong guarantees.', '**Key-value and wide-column**: predictable speed as data grows.', '**Document**: a whole object in one read.'],
  },

  steps: [
    { title: 'Orders and payments', detail: 'They must change together or not at all, so they go to a relational database with transactions.' },
    { title: 'Product pages', detail: 'Each product has different fields and is read as one object, so a document fits.' },
    { title: 'Sessions', detail: 'Written and read by one key, very often: a key-value store.' },
    { title: 'Reports across everything', detail: 'Copy the data into a reporting store rather than joining across live systems.' },
    { title: 'Growth', detail: 'A key-value store spreads data across shards by its key.' },
  ],

  architecture: {
    caption: 'One application using more than one store, each for what it is good at. Pick a step number to highlight it.',
    height: 600,
    nodes: [
      n('app', 90, 300, 'server', 'Application', { sub: 'queries', size: 'sm' }),
      n('sql', 460, 90, 'database', 'Relational', { sub: 'orders, money', tone: 'primary', size: 'sm' }),
      n('doc', 460, 300, 'file', 'Document', { sub: 'product pages', tone: 'accent', size: 'sm' }),
      n('kv', 460, 510, 'key', 'Key-value', { sub: 'sessions', tone: 'warn', size: 'sm' }),
      n('rep', 830, 190, 'activity', 'Reporting', { sub: 'copied data', size: 'sm' }),
      n('shard', 830, 510, 'layers', 'More shards', { sub: 'split by key', size: 'sm' }),
    ],
    edges: [
      e('app', 'sql', '1 · txn', { step: 1, flow: true, tone: 'primary' }),
      e('app', 'doc', '2 · one record', { step: 2, flow: true, tone: 'accent' }),
      e('app', 'kv', '3 · by key', { step: 3, flow: true, tone: 'warn' }),
      e('sql', 'rep', '4 · copy', { step: 4, dashed: true }),
      e('doc', 'rep', undefined, { step: 4, dashed: true }),
      e('kv', 'shard', '5 · spread', { step: 5, flow: true, tone: 'warn' }),
    ],
  },

  components: [
    { name: 'Schema', role: 'The agreed shape of the data, enforced or left to the application.' },
    { name: 'Index', role: 'Makes a particular query fast.' },
    { name: 'Transaction', role: 'Changes several things together or not at all.' },
    { name: 'Partition key', role: 'Decides which machine holds a record.' },
    { name: 'Change capture', role: 'Copies changes to other stores.' },
  ],

  advantages: ['SQL: mature, with ad hoc queries.', 'NoSQL: easy to spread for the queries it was designed for.', 'Documents: shapes can differ between records.'],
  tradeoffPoints: [
    'SQL: spreading **writes** across machines is harder.',
    'NoSQL: joins and unplanned questions are **limited**.',
    'Flexible schemas push checking into **application code**.',
    'Two stores mean keeping them **in step** and running both.',
  ],
  whenToUse: ['Start with SQL unless a clear need says otherwise.', 'Key-value or wide-column: huge volume, known lookups.', 'Document: self-contained records of varying shape.'],
  whenNot: ['Do not pick NoSQL only because data might be big one day.', 'Do not force highly connected, ever-changing questions into key-value.', 'Do not add a second store when a JSON column would do.'],

  comparison: {
    columns: ['Family', 'Strength', 'Weakness', 'Example use'],
    rows: [
      ['Relational', 'Joins and transactions', 'Harder to scale writes', 'Orders, accounts'],
      ['Document', 'Flexible records', 'Cross-document queries', 'Product catalogue'],
      ['Key-value', 'Very fast and scalable', 'Only lookup by key', 'Sessions, carts'],
      ['Wide-column', 'Huge write volume', 'Tables designed per query', 'Messages, events'],
      ['Graph', 'Following relationships', 'Niche, harder to spread', 'Social links, fraud'],
    ],
  },

  example: { title: 'An online shop' },

  takeaways: [
    'Design from the questions you will ask.',
    'SQL is a strong default.',
    'NoSQL trades flexibility of query for scale or shape.',
    'NoSQL is several different things.',
    'Mixing stores is normal, but each one costs something to run.',
  ],

  related: [
    { slug: 'partitioning', why: 'How data spreads across machines.' },
    { slug: 'consistency-models', why: 'Guarantees differ between stores.' },
    { slug: 'btrees', why: 'How indexes work.' },
    { slug: 'search-service', why: 'Another kind of store.' },
  ],

  tryThis: [],
  comparisonTitle: 'Comparing families',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'Chat messages arrive very fast and are always read as “the latest 50 in this conversation”. Which fits well?',
      options: ['A wide-column or key-value store, keyed by conversation and ordered by time', 'A graph database', 'A spreadsheet file', 'A CDN'],
      answer: 0,
      explanation: 'One known query at high write volume is exactly what these stores are designed for.',
      feedback: ['Right: the key and ordering match the query.', 'Graphs suit following relationships, not appending messages.', 'A file does not cope with many writers.', 'A CDN caches content; it is not a database.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'A new shop', happens: 'Customers, products, orders and payments, at modest volume.', response: 'One **relational** database. Transactions and easy queries matter more than anything exotic.' },
      { stage: 'Products differ wildly', happens: 'A phone and a shirt have almost no fields in common.', response: 'Use a JSON column or a **document** store for the descriptions.' },
      { stage: 'Sessions swamp the database', happens: 'Every page view reads and writes one.', response: 'Move them to a **key-value** store, looked up by session ID.' },
      { stage: 'Marketing wants a new report', happens: '“Which buyers of X also viewed Y?” across everything.', response: 'Easy in SQL. From other stores, **copy the data** into a reporting system first.' },
      { stage: 'Orders outgrow one machine', happens: 'Writes reach the limit.', response: 'Add read replicas, then partition by customer, and accept that queries across customers get expensive.' },
    ],
    moreTables: [],
  },
};
