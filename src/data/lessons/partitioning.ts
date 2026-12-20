import type { RichLesson } from '../../types';
import { e, n } from '../notes/dsl';
import { partitioningGuided } from './guided/databases';

export const partitioningLesson: RichLesson = {
  everyday: {
    scenario: [
      'A university must seat **thousands of students** for an exam; no single hall fits them.',
      'A **rule** on the roll number sends each student to one hall.',
      'A good rule fills the halls **evenly**; seating by surname would overcrowd one.',
      'One star student with **40 guests** overflows a hall unless the guests are split up.',
    ],
    mapping: [
      ['Students', 'Rows or requests', 1],
      ['Exam halls', 'Shards (partitions)', 2],
      ['The seating rule', 'Partition key and function', 3],
      ['A star student with many guests', 'Hot key', 4],
      ['Splitting the guests across halls', 'Salting', 5],
    ],
    why: 'The rule decides both how evenly work is spread and how easy it is to find someone later.',
    differs: [
      'Exam seating is fixed. Data keeps **growing**, so shards must be split and moved while serving traffic.',
      'Asking “who sat where?” across halls is easy for people. A query over many shards is **slow and can partly fail**.',
      'Transactions across shards need extra coordination.',
    ],
  },

  whatIsIt: [
    '**Partitioning** (sharding) splits one dataset across many machines.',
    'Each row lives on **one shard**, chosen by its **partition key**.',
    'Each shard handles only its own slice of data and traffic.',
    'Replication is different: it keeps **copies**; partitioning **divides**.',
  ],

  whyNeed: {
    before: ['One machine holds all data.', 'Buying a bigger machine works only up to a limit.'],
    atScale: ['Data no longer fits, or **writes** exceed what one leader can do.', 'Indexes outgrow memory.'],
    benefits: ['**Write and storage capacity** grow with more shards.', 'A failure affects only part of the data.'],
  },

  steps: [
    { title: 'Choose a partition key', detail: 'Pick a value most queries include, such as user_id, and send it with the query.' },
    { title: 'Route the request', detail: 'The router applies the range or hash function to the key and looks up which machine holds that shard.' },
    { title: 'Run on one shard', detail: 'A query with the key touches a single shard.' },
    { title: 'Scatter when the key is missing', detail: 'A query without the key must ask every shard and merge the results.' },
    { title: 'Rebalance as you grow', detail: 'Move some partitions to a new machine, here from Shard 2 to Shard 3.' },
  ],
  architecture: {
    caption: 'A keyed query goes to one shard; a query without the key goes to all three. Shard 3 is new and is taking over data from Shard 2. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('app', 90, 280, 'server', 'Application', { sub: 'query by user_id', size: 'sm' }),
      n('router', 390, 280, 'network', 'Router', { sub: 'hash(user_id)', size: 'sm', tone: 'primary' }),
      n('map', 390, 480, 'file', 'Shard map', { sub: 'who holds what', size: 'sm' }),
      n('p1', 720, 80, 'database', 'Shard 1', { sub: 'some users', size: 'sm', tone: 'accent' }),
      n('p2', 720, 280, 'database', 'Shard 2', { sub: 'some users', size: 'sm', tone: 'accent' }),
      n('p3', 720, 480, 'database', 'Shard 3 (new)', { sub: 'filling up', size: 'sm', tone: 'warn' }),
    ],
    edges: [
      e('app', 'router', '1 · query', { step: 1, flow: true }),
      e('router', 'p1', '2 · route', { step: 2, flow: true, tone: 'accent' }),
      e('router', 'map', '2 · look up', { step: 2, dashed: true }),
      e('p1', 'router', '3 · result', { step: 3, dashed: true, tone: 'accent', bend: 80 }),
      e('router', 'p1', undefined, { step: 4, dashed: true, bend: 80 }),
      e('router', 'p2', '4 · scatter', { step: 4, dashed: true }),
      e('router', 'p3', undefined, { step: 4, dashed: true }),
      e('p2', 'p3', '5 · rebalance', { step: 5, flow: true, tone: 'warn' }),
    ],
  },

  components: [
    { name: 'Partition key', role: 'The field that decides where a row goes.' },
    { name: 'Partition function', role: 'Range or hash mapping from key to partition.' },
    { name: 'Router', role: 'Sends each query to the right shard.' },
    { name: 'Shard map', role: 'Records which machine holds which partition.' },
    { name: 'Rebalancer', role: 'Moves partitions when machines are added.' },
  ],

  advantages: ['Scales writes and storage.', 'Smaller indexes per machine.', 'Limits the blast radius of a failure.'],
  tradeoffPoints: [
    'Cross-shard queries and joins are **expensive**.',
    'Cross-shard transactions need extra coordination.',
    'A bad key creates **hot shards** and is costly to change.',
    'More machines to operate and back up.',
  ],
  whenToUse: ['One database can no longer take the writes or hold the data.', 'Most queries naturally include one key, such as a tenant or user.'],
  whenNot: ['Indexes, caching or read replicas would still solve the problem.', 'Queries constantly span the whole dataset.'],

  comparison: {
    columns: ['Strategy', 'Range queries', 'Balance', 'Watch out for'],
    rows: [
      ['Range', 'Efficient', 'Depends on the keys', 'Sequential keys create a hot shard'],
      ['Hash', 'Must ask every shard', 'Even for many keys', 'Loses ordering'],
      ['Directory (lookup table)', 'Depends on the mapping', 'Fully controllable', 'The directory must be highly available'],
    ],
  },

  // Told in stages by guided.scenario.
  example: { title: 'A chat product with many companies' },

  takeaways: [
    'Partitioning divides data; replication copies it. Real systems use both.',
    'The partition key is the most important decision.',
    'Range keeps order; hash spreads load.',
    'Hot keys need salting, caching or their own shard.',
  ],

  related: [
    { slug: 'consistent-hashing', why: 'Moves little data when shards change.' },
    { slug: 'replication-lag', why: 'Each shard is usually replicated.' },
    { slug: 'two-phase-commit', why: 'Transactions that span shards.' },
  ],

  tryThis: [
    'Keep **range** partitioning with the celebrity on and find the busiest shard.',
    'Switch to **hash** and see what it fixes and what it does not.',
    'Split the hot key into more buckets until the challenge is met.',
  ],
  guided: partitioningGuided,
  comparisonTitle: 'Comparing partitioning strategies',

  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['Range queries stay efficient.', 'Right: “now” is always in the newest range.', 'No data is lost.', 'All current writes pile onto one shard.'] },
    { kind: 'Multiple choice', feedback: ['Hashing improves balance.', 'Right: neighbouring keys are scattered.', 'Durability is unaffected.', 'Replication works with either.'] },
    { kind: 'Scenario', feedback: ['A single key still lands on one partition.', 'Right: writes spread, and reads sum the parts.', 'Range partitioning does not split a single key.', 'Replicas copy the writes; they do not divide them.'] },
  ],
};
