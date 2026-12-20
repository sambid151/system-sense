import type { ConceptBase } from '../../types';

export const scalingConcepts: ConceptBase[] = [
  {
    slug: 'load-balancing',
    moduleSlug: 'scaling',
    title: 'Load balancing',
    level: 'Beginner',
    minutes: 12,
    summary: 'Spread incoming requests across a pool of servers so no single machine becomes the queue everyone waits in.',
    analogy: {
      title: 'Supermarket checkout lanes',
      story:
        'A supermarket has several checkout lanes. If shoppers pick a lane at random, some lanes end up with six trolleys while a cashier two lanes over sits idle. A floor manager who simply points each shopper to the shortest line makes the whole shop feel faster, without hiring a single extra cashier.',
      mapping: [
        ['Shoppers with trolleys', 'Incoming requests'],
        ['Checkout lanes and cashiers', 'Servers'],
        ['Floor manager pointing people to a lane', 'Load balancer'],
        ['“Go to the shortest line”', 'Least-connections routing'],
        ['Glancing at two lanes and picking the shorter', 'Power of two choices'],
      ],
      breaksDown:
        'Shoppers can see every line at a glance. A real load balancer’s view of server load is slightly out of date, and many load balancers may each be making choices at once, which is why “check two at random” often beats “always pick the global minimum”.',
    },
    keyPoints: [
      'Queues form because work arrives unevenly, not only because there is too little capacity.',
      'A little load information (least-connections, two choices) beats none (random, round-robin) by a wide margin.',
      'Health checks turn server crashes into reroutes instead of user-facing errors.',
      'The load balancer itself must be redundant, otherwise it is a single point of failure.',
      'Keep servers stateless (sessions in a shared store) so any server can take any request.',
    ],
    tradeoffs: [
      { option: 'Round robin', pros: 'Simple, no state, fair when requests cost the same.', cons: 'Piles up work when some requests are slow.' },
      { option: 'Least connections', pros: 'Adapts to slow requests and uneven servers.', cons: 'Needs fresh load data; many balancers can stampede the same idle server.' },
      { option: 'Consistent-hash routing', pros: 'Same user or key always hits the same server: good for caches.', cons: 'Hot keys create hot servers.' },
    ],
    realWorld: ['NGINX, HAProxy and Envoy offer least-connections and random-two-choices modes.', 'Cloud load balancers (AWS ALB/NLB, GCP Cloud Load Balancing) run as redundant fleets in several zones.'],
    simId: 'load-balancing',
    quiz: [
      {
        kind: 'Scenario',
        question: 'Eight servers run at 85% load with random routing. One server has a queue of 20 while another is idle. What is the cheapest fix?',
        options: ['Add four more servers', 'Route each request to the less busy of two randomly chosen servers', 'Make every server faster', 'Turn on sticky sessions'],
        answer: 1,
        explanation: 'The problem is uneven assignment, not total capacity. Checking just two servers removes most of the imbalance at almost no cost.',
        feedback: [
          'More servers help capacity, but random routing would still pile work on some and leave others idle.',
          'Right: a little load information fixes the imbalance with no new hardware.',
          'Faster servers cost money and the random assignment would still be uneven.',
          'Sticky sessions pin users to servers, which usually makes the imbalance worse.',
        ],
      },
      {
        kind: 'Predict the outcome',
        question: 'Health checks are off and one of four servers crashes. You use least connections. What happens?',
        options: ['Traffic moves to the three healthy servers at once', 'The dead server keeps receiving many requests, because its queue looks empty', 'Only the crashed server’s queued requests fail', 'The load balancer crashes too'],
        answer: 1,
        explanation: 'A server that fails instantly holds no requests, so it looks like the least busy one and attracts traffic. Health checks remove it.',
        feedback: [
          'Nothing tells the balancer the server is gone, because health checks are off.',
          'Right: it is sometimes called a black hole. Try it in the simulation.',
          'New requests keep being sent there, so the failures continue.',
          'The balancer is a separate component and keeps running.',
        ],
      },
      {
        kind: 'Multiple choice',
        question: 'Why should application servers behind a load balancer be stateless?',
        options: ['So that they use less memory', 'So that any server can handle any request and a failed server loses nothing important', 'Because load balancers cannot route stateful traffic', 'To make TLS faster'],
        answer: 1,
        explanation: 'If session data lives in a shared store, the balancer can send a request anywhere and a crash does not log users out.',
        feedback: [
          'Memory use is not the reason.',
          'Right: it is what lets you add, remove and replace servers freely.',
          'They can, using sticky sessions, but that has costs.',
          'TLS speed is unrelated to where session data lives.',
        ],
      },
      {
        kind: 'Multiple choice',
        question: 'Which routing needs an HTTP-aware (layer 7) load balancer?',
        options: ['Spreading TCP connections evenly', 'Sending /api/* to one pool and /images/* to another', 'Failing over when a server stops answering', 'Round robin'],
        answer: 1,
        explanation: 'Routing by URL path needs the balancer to read the HTTP request. Layer 4 balancers only see IP addresses and ports.',
        feedback: [
          'A layer 4 balancer can do this from connection information alone.',
          'Right: the path is inside the HTTP request.',
          'Layer 4 balancers can health check and fail over too.',
          'Round robin needs no knowledge of the request contents.',
        ],
      },
    ],
  },
  {
    slug: 'caching',
    moduleSlug: 'scaling',
    title: 'Caching and eviction',
    level: 'Beginner',
    minutes: 12,
    summary: 'Keep a small copy of popular data in fast storage, and decide carefully what to throw out when it fills up.',
    analogy: {
      title: 'The desk next to the library stacks',
      story:
        'A student keeps the five books they use most on their desk. Fetching anything else means a ten-minute walk to the stacks. When a sixth book is needed, one has to go back. Returning the book untouched for the longest time usually works. But if they skim twenty reference books once for an essay, that rule clears out the textbooks they open every day.',
      mapping: [
        ['Desk with room for five books', 'Cache with a fixed number of slots'],
        ['Walk to the library stacks', 'Database query (cache miss)'],
        ['Book already on the desk', 'Cache hit'],
        ['Return the book untouched longest', 'LRU (least recently used) eviction'],
        ['Return the book opened least often', 'LFU (least frequently used) eviction'],
        ['Skimming 20 one-off references', 'A table scan polluting the cache'],
      ],
      breaksDown:
        'The library book never changes while it sits on your desk. Cached data can go out of date when the database changes, so real caches also need expiry times or invalidation.',
    },
    keyPoints: [
      'Hit ratio is the number that matters. A 90% hit ratio means the database sees 10× less read traffic.',
      'Skewed (Zipf-like) popularity is why small caches work.',
      'LRU is the default; LFU or scan-resistant policies help when one-off reads would flush hot data.',
      'Invalidation is the hard part: decide how stale data is allowed to be.',
      'Protect the database from a stampede when a hot key expires (request coalescing, early refresh).',
    ],
    tradeoffs: [
      { option: 'LRU', pros: 'Simple, adapts quickly to changing popularity.', cons: 'A single big scan can flush the whole cache.' },
      { option: 'LFU', pros: 'Keeps the long-term favourites through scans.', cons: 'Old favourites linger after they stop being popular.' },
      { option: 'Short TTL', pros: 'Data is never very stale.', cons: 'More misses and more database load.' },
    ],
    realWorld: ['Redis and Memcached are the usual shared caches in front of databases.', 'CPU caches, browser caches and CDNs use the same ideas at different scales.'],
    simId: 'cache-eviction',
    quiz: [
      {
        question: 'Every night a report reads thousands of rows once each, and the next morning the cache hit ratio is terrible. Which change helps most?',
        options: ['Switch from LRU to a frequency-aware policy such as LFU', 'Lower the TTL', 'Use FIFO eviction', 'Add a second database'],
        answer: 0,
        explanation: 'The scan floods LRU with one-off keys. A frequency-aware policy keeps the daily favourites because the scan keys are only used once.',
      },
      {
        question: 'In cache-aside, what happens on a miss?',
        options: ['The request fails', 'The app reads from the database, then stores the result in the cache', 'The cache reads from the database by itself', 'The database pushes the value to the cache'],
        answer: 1,
        explanation: 'In cache-aside the application owns the logic: check the cache, fall back to the database, then fill the cache.',
      },
      {
        question: 'A very hot key expires and 5,000 requests miss at the same moment. What is this called?',
        options: ['Cache stampede', 'Write-back', 'Cache warming', 'Eviction'],
        answer: 0,
        explanation: 'A stampede, or thundering herd: many misses hit the database at once. Let one request refill the key while the others wait, or refresh the key before it expires.',
      },
    ],
  },
  {
    slug: 'consistent-hashing',
    moduleSlug: 'scaling',
    title: 'Consistent hashing',
    level: 'Intermediate',
    minutes: 12,
    summary: 'Assign keys to nodes so that adding or removing a node moves only a small share of the keys.',
    analogy: {
      title: 'Seats around a round dining table',
      story:
        'Guests sit around a round table and each guest serves the dishes between their seat and the next guest’s seat, clockwise. When a new friend pulls up a chair, they take over just the slice of dishes between them and their neighbour. Nobody else changes what they serve. If seats were instead given out by “dish number mod number of guests”, one extra guest would mean nearly every dish changes hands.',
      mapping: [
        ['The round table', 'The hash ring (0 … 2³²)'],
        ['Dishes placed around the table', 'Keys hashed onto the ring'],
        ['Guests in their seats', 'Nodes (servers)'],
        ['A new guest takes only the neighbouring slice', 'Only about 1/N of keys move'],
        ['A guest with several chairs around the table', 'Virtual nodes'],
      ],
      breaksDown:
        'Dishes do not get hungrier over time. Real keys have very different traffic, so even a perfectly balanced key count can still leave one node with the hottest key.',
    },
    keyPoints: [
      'Modulo hashing reshuffles almost everything when N changes; the ring moves about 1/N.',
      'Virtual nodes smooth out the uneven slices that random placement creates.',
      'Replicas are usually the next K distinct nodes clockwise.',
      'Balanced key counts do not guarantee balanced traffic: watch for hot keys.',
    ],
    tradeoffs: [
      { option: 'hash % N', pros: 'Trivial to implement, perfectly even with good hashes.', cons: 'Resizing moves almost every key.' },
      { option: 'Ring with virtual nodes', pros: 'Small, local data movement; weighted capacity.', cons: 'More metadata; lookups need a sorted structure.' },
      { option: 'Rendezvous hashing', pros: 'No ring to store, naturally even.', cons: 'O(N) work per lookup unless optimised.' },
    ],
    realWorld: ['Amazon’s Dynamo paper popularised the ring with virtual nodes.', 'Memcached clients (ketama) use consistent hashing to pick a cache server.'],
    simId: 'consistent-hashing',
    quiz: [
      {
        question: 'A cache cluster grows from 4 to 5 nodes using hash % N. Roughly what share of keys move?',
        options: ['About 20%', 'About 50%', 'About 80%', 'None'],
        answer: 2,
        explanation: 'A key stays only if hash % 4 equals hash % 5, which is true for roughly 1 in 5 keys. About 80% move.',
      },
      {
        question: 'Why do virtual nodes improve balance?',
        options: ['They make hashing faster', 'Each server owns many small random slices whose total evens out', 'They remove the need for replicas', 'They store keys twice'],
        answer: 1,
        explanation: 'One random point per server gives very uneven slices. Many points per server average out to a share close to 1/N.',
      },
      {
        question: 'Keys are perfectly balanced but one node still melts. What is the likely cause?',
        options: ['Too many virtual nodes', 'A hot key receiving a large share of traffic', 'Modulo hashing', 'Clock skew'],
        answer: 1,
        explanation: 'Consistent hashing balances the number of keys, not traffic. One very popular key still lands on one node unless you split or replicate it.',
      },
    ],
  },
];
