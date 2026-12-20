import type { RichLesson } from '../../types';
import { e, n } from '../notes/dsl';
import { consistentHashingGuided } from './guided/scaling';

export const consistentHashingLesson: RichLesson = {
  everyday: {
    scenario: [
      'Guests sit around a **round table** with dishes placed all around the rim.',
      'Each guest serves the dishes from their seat **clockwise up to the next guest**.',
      'A friend joins: they take over **one slice** from one neighbour, and nobody else changes.',
      'Numbering dishes “mod the number of guests” instead would reshuffle **almost every dish**.',
    ],
    mapping: [
      ['The round table', 'Hash ring', 1],
      ['Dishes around the rim', 'Keys', 2],
      ['Seated guests', 'Nodes (servers)', 3],
      ['A new guest', 'A node being added', 4],
      ['One guest holding several chairs', 'Virtual nodes', 5],
    ],
    why: 'It shows why placing both workers and work on one circle keeps changes local.',
    differs: [
      'Dishes are equally easy to serve. Real keys have very **different traffic**, so one node can still be overloaded.',
      'Moving a dish is instant. Moving keys means **copying data** while requests keep arriving.',
      'Guests can see each other. Nodes need a shared, agreed **membership list**.',
    ],
  },

  whatIsIt: [
    '**Consistent hashing** is a way to decide which server owns each key.',
    'Servers and keys are both hashed onto a **circle**.',
    'A key belongs to the **first server clockwise** from it.',
    'Adding or removing a server moves only a **small share** of keys.',
  ],

  whyNeed: {
    before: ['**hash(key) % N** is simple and even.', 'But the answer changes for most keys when N changes.'],
    atScale: ['A cache cluster resize suddenly **misses almost everywhere**.', 'A database reshard moves most of the data.'],
    benefits: ['About **1/N** of keys move when a node joins.', 'Nodes can be added or removed one at a time.', 'Bigger machines can be given more points.'],
  },

  steps: [
    { title: 'Place the servers on the ring', detail: 'Each server is hashed to many points (virtual nodes).' },
    { title: 'Hash the key', detail: 'The key lands somewhere on the same circle.' },
    { title: 'Walk clockwise', detail: 'The first server point found owns the key, here Node A, and the request goes straight to it.' },
    { title: 'Copy to replicas', detail: 'Systems that replicate copy the data to the next distinct servers clockwise, here Node B.' },
    { title: 'Add a server', detail: 'Node D joins and takes only the keys that now reach it first, here some of Node B’s. The rest stay put.' },
  ],
  architecture: {
    caption: 'The ring map is a lookup table held by the client or router, not a server that requests pass through. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('client', 90, 280, 'users', 'Client', { sub: 'routes each key', size: 'sm' }),
      n('ring', 400, 280, 'hash', 'Ring map', { sub: 'server points', size: 'sm', tone: 'primary' }),
      n('a', 720, 80, 'server', 'Node A', { sub: 'owns this key', size: 'sm', tone: 'accent' }),
      n('b', 720, 280, 'server', 'Node B', { sub: 'next clockwise', size: 'sm', tone: 'accent' }),
      n('d', 720, 480, 'server', 'Node D (new)', { sub: 'takes some keys', size: 'sm', tone: 'warn' }),
    ],
    edges: [
      e('ring', 'a', '1 · place', { step: 1, dashed: true }),
      e('ring', 'b', undefined, { step: 1, dashed: true }),
      e('client', 'ring', '2 · hash(key)', { step: 2, flow: true }),
      e('client', 'a', '3 · send to A', { step: 3, flow: true, tone: 'accent', bend: -60 }),
      e('a', 'b', '4 · replicate', { step: 4, dashed: true, tone: 'accent' }),
      e('ring', 'd', '5 · join', { step: 5, dashed: true, tone: 'warn' }),
      e('b', 'd', '5 · move keys', { step: 5, flow: true, tone: 'warn' }),
    ],
  },

  components: [
    { name: 'Hash function', role: 'Spreads servers and keys evenly around the circle.' },
    { name: 'Ring', role: 'A sorted list of server points that is searched for each key.' },
    { name: 'Virtual nodes', role: 'Many points per server to even out the load.' },
    { name: 'Membership', role: 'The agreed list of servers, shared by all clients or routers.' },
    { name: 'Rebalancer', role: 'Copies the moved keys to their new owner.' },
  ],

  advantages: ['Little data moves on a resize.', 'Works well for caches and sharded stores.', 'Weighting is easy with virtual nodes.'],
  tradeoffPoints: [
    'With few points per server the split is **uneven**.',
    'More virtual nodes means more metadata.',
    'It balances **key count**, not traffic: hot keys remain.',
    'All clients must agree on membership or they disagree about owners.',
  ],
  whenToUse: ['A cache or storage cluster whose size changes.', 'Requests for the same key should reach the same server.'],
  whenNot: ['Stateless servers, where any can take any request: plain load balancing is simpler.', 'You need ordered range queries: use range partitioning.'],

  comparison: {
    columns: ['Method', 'Keys moved on resize', 'Cost', 'Weakness'],
    rows: [
      ['hash % N', 'Most of them', 'Trivial', 'Resizing is disruptive'],
      ['Ring + virtual nodes', 'About 1/N', 'Binary search', 'Metadata to share'],
      ['Rendezvous hashing', 'About 1/N', 'Scores every node', 'Slower with many nodes'],
      ['Jump hash', 'About 1/N', 'Very cheap', 'Nodes can only be added or removed at the end'],
    ],
  },

  // Told in stages by guided.scenario.
  example: { title: 'A growing cache cluster' },

  takeaways: [
    'Put keys and servers on one circle; the next server clockwise owns the key.',
    'A resize moves only about 1/N of keys.',
    'Virtual nodes make the split even.',
    'Hot keys need separate handling.',
  ],

  related: [
    { slug: 'partitioning', why: 'The wider topic of splitting data.' },
    { slug: 'caching', why: 'The classic use of a hash ring.' },
    { slug: 'quorums', why: 'Replicas on the ring are read and written by quorum.' },
  ],

  tryThis: [
    'With **hash % N**, add a node and read **Keys moved**.',
    'Switch to the **hash ring** with 1 virtual node and check the balance.',
    'Raise virtual nodes, then add a node again.',
  ],
  guided: consistentHashingGuided,
  comparisonTitle: 'Comparing placement methods',

  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['That is what a hash ring would move.', 'More than half move.', 'Right: only keys with the same result for %4 and %5 stay, about 1 in 5.', 'Changing N changes the result for most keys.'] },
    { kind: 'Multiple choice', feedback: ['Lookups get slightly slower, not faster.', 'Right: many small slices average out.', 'Replication is a separate matter.', 'Keys are not duplicated by virtual nodes.'] },
    { kind: 'Scenario', feedback: ['More virtual nodes would not cause one node to melt.', 'Right: one key cannot be split by the ring.', 'The keys are already balanced.', 'Clocks do not affect ownership.'] },
  ],
};
