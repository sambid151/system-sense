import type { ConceptNotes } from '../../types';
import { e, n } from './dsl';

// Positions of five seats around a circle, shared by both hash-ring pictures.
const RING = [
  [470, 70],
  [699, 225],
  [615, 470],
  [325, 470],
  [241, 225],
] as const;
const ringEdges = (ids: string[]) => ids.map((id, i) => e(id, ids[(i + 1) % ids.length], undefined, { tone: 'muted', bend: -70 }));

export const scalingNotes: Record<string, ConceptNotes> = {
  'load-balancing': {
    explanation: [
      {
        heading: 'What a load balancer does',
        points: [
          'Sits in front of a pool of **identical servers** and picks one for every request.',
          'Runs **health checks** and stops sending traffic to servers that fail them, so a crash becomes a reroute, not an error.',
          'Lets you add or remove servers without clients noticing anything.',
        ],
      },
      {
        heading: 'Choosing a server',
        points: [
          '**Random** and **round robin** ignore how busy servers are, so queues pile up on some while others sit idle.',
          '**Least connections** sends each request to the server with the fewest requests in flight.',
          '**Power of two choices** checks two random servers and picks the less busy one: most of the benefit, almost no coordination.',
          'Queues form because work arrives **unevenly**, not only because capacity is short.',
        ],
      },
      {
        heading: 'Layer 4 vs layer 7',
        points: [
          '**Layer 4** balances TCP connections: very fast, but blind to URLs and headers.',
          '**Layer 7** understands HTTP: it can route by path or header, terminate TLS and retry failed requests.',
          '**Sticky sessions** pin a user to one server. Handy for in-memory sessions, but load gets uneven and failover gets harder.',
          'Run at least **two load balancers**, or the balancer itself becomes the single point of failure.',
        ],
      },
    ],
    analogyScene: {
      caption: 'The floor manager sends each new shopper to the shortest line, so no cashier sits idle while another lane overflows.',
      nodes: [
        n('shoppers', 130, 260, '🛍️', 'Shoppers', { sub: 'arrive unevenly', chips: ['🛍️', '🛍️', '🛍️'] }),
        n('manager', 430, 260, '🧑‍💼', 'Floor manager', { sub: 'checks which line is shortest', tone: 'primary' }),
        n('lane1', 800, 95, '💳', 'Lane 1', { sub: 'cashier busy', chips: ['🛍️', '🛍️', '🛍️'], tone: 'warn' }),
        n('lane2', 800, 260, '💳', 'Lane 2', { sub: 'two waiting', chips: ['🛍️', '🛍️'] }),
        n('lane3', 800, 425, '💳', 'Lane 3', { sub: 'almost empty', chips: ['🛍️'], tone: 'accent' }),
      ],
      edges: [
        e('shoppers', 'manager', undefined, { flow: true }),
        e('manager', 'lane3', 'shortest line', { flow: true, tone: 'accent' }),
        e('manager', 'lane1', undefined, { dashed: true, tone: 'muted' }),
        e('manager', 'lane2', undefined, { dashed: true, tone: 'muted' }),
      ],
    },
    conceptScene: {
      caption: 'The load balancer routes each request to the server with the fewest requests in flight, and skips servers that fail health checks.',
      nodes: [
        n('clients', 130, 260, 'users', 'Clients', { sub: 'requests arrive in bursts', chips: ['req', 'req', 'req'] }),
        n('lb', 430, 260, 'scale', 'Load balancer', { sub: 'least connections + health checks', tone: 'primary' }),
        n('s1', 800, 95, 'server', 'Server 1', { sub: '3 in flight', chips: ['req', 'req', 'req'], tone: 'warn' }),
        n('s2', 800, 260, 'server', 'Server 2', { sub: '2 in flight', chips: ['req', 'req'] }),
        n('s3', 800, 425, 'server', 'Server 3', { sub: '1 in flight', chips: ['req'], tone: 'accent' }),
      ],
      edges: [
        e('clients', 'lb', undefined, { flow: true }),
        e('lb', 's3', 'fewest connections', { flow: true, tone: 'accent' }),
        e('lb', 's1', undefined, { dashed: true, tone: 'muted' }),
        e('lb', 's2', undefined, { dashed: true, tone: 'muted' }),
      ],
    },
  },

  caching: {
    explanation: [
      {
        heading: 'Why a small cache works',
        points: [
          'A cache answers **repeat reads** without redoing the expensive work.',
          '**Hit ratio** = hits ÷ requests. 90% hits means the database sees 10× fewer reads.',
          'Popularity is **skewed** (a few keys get most requests), so a small cache of hot keys absorbs most traffic.',
        ],
      },
      {
        heading: 'Who gets evicted when it is full',
        points: [
          '**LRU** removes the entry unused for the longest time. A simple, good default.',
          '**LFU** removes the least-used entry. It survives one-off scans but is slow to forget old favourites.',
          '**FIFO** removes the oldest insert, whether or not it is still used.',
          'Modern caches mix these ideas (W-TinyLFU in Caffeine, approximate LRU/LFU in Redis).',
        ],
      },
      {
        heading: 'Keeping data fresh',
        points: [
          '**Cache-aside**: the app checks the cache, falls back to the DB on a miss, then fills the cache.',
          '**Write-through** writes cache and DB together; **write-back** writes the cache now and the DB later.',
          'Decide how stale data may be: use a **TTL**, invalidate on writes, or both.',
          'Prevent a **stampede**: when a hot key expires, let one request refill it while the others wait.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Books on the desk are instant. Anything else means a long walk, and a full desk means one book has to go back.',
      nodes: [
        n('student', 130, 250, '🧑‍🎓', 'Student', { sub: 'needs a book' }),
        n('desk', 480, 250, '📚', 'Desk (5 books)', { sub: 'grab it in seconds', chips: ['📕', '📗', '📘', '📙', '📓'], tone: 'accent' }),
        n('library', 850, 120, '🏛️', 'Library stacks', { sub: '10-minute walk', tone: 'warn' }),
        n('return', 850, 400, '📤', 'Make room', { sub: 'return the book untouched longest', tone: 'muted' }),
      ],
      edges: [
        e('student', 'desk', 'on the desk = hit', { flow: true, tone: 'accent' }),
        e('desk', 'library', 'not there = miss', { dashed: true, tone: 'warn', bend: -40 }),
        e('library', 'desk', 'bring it back', { bend: -40 }),
        e('desk', 'return', 'desk is full', { dashed: true, tone: 'muted' }),
      ],
    },
    conceptScene: {
      caption: 'Hits come straight from memory. Misses go to the database and fill the cache; a full cache evicts one key.',
      nodes: [
        n('app', 130, 250, 'server', 'App server', { sub: 'GET user:42' }),
        n('cache', 480, 250, 'zap', 'Cache (Redis)', { sub: 'about 1 ms', chips: ['user:42', 'user:7', 'item:9', 'cart:3', 'user:1'], tone: 'accent' }),
        n('db', 850, 120, 'database', 'Database', { sub: 'about 20 ms per query', tone: 'warn' }),
        n('evict', 850, 400, 'trash', 'Eviction', { sub: 'LRU drops the least recently used key', tone: 'muted' }),
      ],
      edges: [
        e('app', 'cache', 'hit', { flow: true, tone: 'accent' }),
        e('cache', 'db', 'miss', { dashed: true, tone: 'warn', bend: -40 }),
        e('db', 'cache', 'fill cache', { bend: -40 }),
        e('cache', 'evict', 'cache full', { dashed: true, tone: 'muted' }),
      ],
    },
  },

  'consistent-hashing': {
    explanation: [
      {
        heading: 'The problem with hash % N',
        points: [
          'With **hash(key) % N**, changing N changes the answer for almost every key.',
          'Growing a cache cluster from 4 to 5 nodes moves about **80% of keys**, so the cache suddenly misses everywhere.',
        ],
      },
      {
        heading: 'The hash ring',
        points: [
          'Place **nodes and keys on the same circle** of hash values.',
          'A key belongs to the **first node clockwise** from it.',
          'A new node takes keys **only from its neighbour**, so roughly **1/(N+1)** of keys move.',
          'Replicas are usually the next K distinct nodes clockwise.',
        ],
      },
      {
        heading: 'Virtual nodes and alternatives',
        points: [
          'One point per node leaves **uneven slices**; some nodes own far more keys than others.',
          '**Virtual nodes** place each server at 100+ points, so its share averages out. Bigger machines can get more points.',
          'Balanced key counts do not mean balanced traffic: a **hot key** still lands on one node.',
          'Alternatives with the same goal: **rendezvous hashing** and **jump consistent hashing**.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Each guest serves the dishes between their seat and the next one clockwise. A new guest only takes over one neighbour’s slice.',
      nodes: [
        n('table', 470, 290, '🍽️', 'Round table', { sub: 'dishes are placed all around' }),
        n('g1', RING[0][0], RING[0][1], '🧑', 'Asha', { size: 'sm', chips: ['🍛', '🥗'] }),
        n('g2', RING[1][0], RING[1][1], '🧔', 'Ben', { size: 'sm', chips: ['🍲', '🍜'] }),
        n('g3', RING[2][0], RING[2][1], '👩', 'Chen', { size: 'sm', chips: ['🍣', '🥟', '🍤'], tone: 'warn' }),
        n('g4', RING[3][0], RING[3][1], '🧑‍🦱', 'Dev', { size: 'sm', chips: ['🌮', '🍕'] }),
        n('g5', RING[4][0], RING[4][1], '👱', 'Ema', { size: 'sm', chips: ['🥘', '🍝'] }),
        n('new', 900, 330, '🙋', 'New guest', { sub: 'pulls up a chair', tone: 'accent' }),
      ],
      height: 580,
      edges: [...ringEdges(['g1', 'g2', 'g3', 'g4', 'g5']), e('new', 'g3', 'only this slice', { tone: 'accent', dashed: true, flow: true })],
    },
    conceptScene: {
      caption: 'Keys and nodes share one ring. Adding Node F only moves keys from its clockwise neighbour; every other key stays put.',
      nodes: [
        n('ring', 470, 290, 'hash', 'Hash ring', { sub: '0 … 2³², keys go clockwise' }),
        n('a', RING[0][0], RING[0][1], 'server', 'Node A', { size: 'sm', chips: ['k12', 'k40'] }),
        n('b', RING[1][0], RING[1][1], 'server', 'Node B', { size: 'sm', chips: ['k3', 'k77'] }),
        n('c', RING[2][0], RING[2][1], 'server', 'Node C', { size: 'sm', chips: ['k8', 'k21', 'k55'], tone: 'warn' }),
        n('d', RING[3][0], RING[3][1], 'server', 'Node D', { size: 'sm', chips: ['k9', 'k64'] }),
        n('e', RING[4][0], RING[4][1], 'server', 'Node E', { size: 'sm', chips: ['k30', 'k91'] }),
        n('f', 900, 330, 'server', 'Node F (new)', { sub: 'about 1/6 of keys move', tone: 'accent' }),
      ],
      height: 580,
      edges: [...ringEdges(['a', 'b', 'c', 'd', 'e']), e('f', 'c', 'only these move', { tone: 'accent', dashed: true, flow: true })],
    },
  },
};
