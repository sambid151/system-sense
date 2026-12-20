import type { RichLesson } from '../../types';
import { e, n } from '../notes/dsl';

export const loadBalancingLesson: RichLesson = {
  everyday: {
    scenario: [
      'A busy supermarket has **four checkout counters** and shoppers keep arriving.',
      'Left alone, shoppers bunch up at one counter while another cashier sits idle.',
      'A **floor manager** stands at the front and sends each shopper to an open counter with a short line.',
      'When a counter **closes**, the manager simply stops sending people there.',
    ],
    mapping: [
      ['Shoppers with carts', 'Incoming requests', 1],
      ['Checkout counters', 'Backend servers', 2],
      ['Floor manager', 'Load balancer', 3],
      ['A long, slow-moving line', 'High server load', 4],
      ['A “closed” counter', 'Unhealthy server', 5],
    ],
    why: 'Both problems are the same shape: work arrives unevenly, several workers can each do it, and someone has to decide who gets the next item.',
    differs: [
      'The manager sees every line at a glance. A real load balancer’s view of each server is **slightly out of date**.',
      'There are often **several** load balancers choosing at once, so they can all pile onto the same “emptiest” server.',
      'Shoppers walk away if the line is long. A request **times out**, and the client may retry, adding load.',
    ],
  },

  whatIsIt: [
    'A **load balancer** is a component in front of several identical servers.',
    'Every request reaches the load balancer first, and it **picks one server** to handle it.',
    'It solves the problem of one server being overwhelmed while others do nothing.',
    'To the client there is just **one address**; the servers behind it can change freely.',
  ],

  whyNeed: {
    before: [
      'One server has a **fixed limit**. A bigger machine (vertical scaling) helps only up to the largest machine you can buy.',
      'One server is a **single point of failure**: if it stops, the whole service stops.',
    ],
    atScale: [
      'Adding servers (**horizontal scaling**) is useless unless traffic is actually shared between them.',
      'Servers crash, slow down and get redeployed, and something must notice and route around them.',
    ],
    benefits: [
      '**More capacity** by adding servers.',
      '**Higher availability**: one failure is absorbed by the rest.',
      '**Zero-downtime deploys**: take servers out, update them, put them back.',
    ],
  },

  steps: [
    { title: 'Health checks run in the background', detail: 'The balancer probes every server every few seconds. A server that fails several checks in a row is taken out of rotation; once it passes again it is put back. Server 3 is out right now.' },
    { title: 'A client sends a request', detail: 'It connects to the load balancer’s address (usually found through DNS), not to any particular server.' },
    { title: 'The balancer picks a healthy server and forwards', detail: 'It applies an algorithm: round robin, random, least connections, power of two choices, or a hash of a key. Here it picks Server 1.' },
    { title: 'The server does the work', detail: 'It reads the user’s session or cart from a shared store, not from its own memory, so any server could have taken this request.' },
    { title: 'The response returns to the client', detail: 'Usually back through the load balancer. If the server failed and the request is safe to repeat, the balancer may retry it on another server.' },
  ],

  architecture: {
    caption: 'One request is followed here and happens to go to Server 1; the next may go to Server 2. Server 3 is failing its health checks, so it gets no requests. Pick a step number to highlight it.',
    height: 600,
    nodes: [
      n('client', 90, 260, 'users', 'Clients', { sub: 'one address', size: 'sm' }),
      n('lb', 380, 260, 'scale', 'Load balancer', { sub: 'active', tone: 'primary', size: 'sm' }),
      n('standby', 380, 520, 'scale', 'Standby balancer', { sub: 'takes over', tone: 'muted', size: 'sm' }),
      n('s1', 690, 80, 'server', 'Server 1', { sub: 'healthy', tone: 'accent', size: 'sm' }),
      n('s2', 690, 260, 'server', 'Server 2', { sub: 'healthy', tone: 'accent', size: 'sm' }),
      n('s3', 690, 440, 'server', 'Server 3', { sub: 'failing checks', tone: 'danger', size: 'sm' }),
      n('store', 910, 260, 'database', 'Session store', { sub: 'logins, carts', size: 'sm' }),
    ],
    edges: [
      e('lb', 's1', undefined, { step: 1, dashed: true, tone: 'accent', bend: -40 }),
      e('lb', 's2', '1 · check ✓', { step: 1, dashed: true, tone: 'accent' }),
      e('lb', 's3', '1 · check ✗', { step: 1, dashed: true, tone: 'danger' }),
      e('client', 'lb', '2 · request', { step: 2, flow: true }),
      e('lb', 's1', '3 · forward', { step: 3, flow: true, tone: 'primary' }),
      e('s1', 'store', '4 · session', { step: 4, flow: true, tone: 'accent' }),
      e('s1', 'lb', undefined, { step: 5, dashed: true, tone: 'primary', bend: -40 }),
      e('lb', 'client', '5 · response', { step: 5, dashed: true, tone: 'primary', bend: 90 }),
      e('lb', 'standby', 'heartbeat', { dashed: true, tone: 'muted' }),
    ],
  },

  components: [
    { name: 'Listener / virtual IP', role: 'The single address and port that clients connect to.' },
    { name: 'Routing algorithm', role: 'Chooses a server for each new connection or request.' },
    { name: 'Server pool', role: 'The set of identical backends the balancer may use.' },
    { name: 'Health checker', role: 'Probes servers and removes or restores them.' },
    { name: 'Standby balancer', role: 'A second balancer that takes over if the first fails.' },
    { name: 'Shared session store', role: 'Keeps login and cart data outside the servers so any server can serve any user.' },
  ],

  advantages: [
    'Spreads work so **capacity grows** as you add servers.',
    'Hides server failures from users once health checks notice them.',
    'Allows rolling deploys and maintenance without downtime.',
    'A layer 7 balancer can also terminate TLS, route by URL and add headers.',
  ],

  tradeoffPoints: [
    'The balancer can itself be a **single point of failure**, so run at least two.',
    'It adds **one network hop** and something else to monitor and pay for.',
    'Detection is **not instant**: requests sent to a crashed server fail until a health check notices.',
    'Servers must be stateless, or you need **sticky sessions**, which make load uneven.',
    'A shared database behind the servers is **not** helped: it can become the next bottleneck.',
  ],

  whenToUse: [
    'You run **two or more** instances of a service.',
    'You need the service to survive a server failing.',
    'You want to deploy without taking the site down.',
  ],

  whenNot: [
    'A single small internal tool where brief downtime is fine.',
    'Stateful systems such as a primary database: you route by role (writes to primary) instead of spreading freely.',
    'Splitting **data** across machines: that needs partitioning or consistent hashing, not plain balancing.',
  ],

  comparison: {
    columns: ['Algorithm', 'How it picks', 'Good when', 'Weakness'],
    rows: [
      ['Round robin', 'Next server in turn', 'Servers and requests are similar', 'Ignores how busy a server is'],
      ['Random', 'Any server', 'Simple, no shared state', 'Short-term clumping'],
      ['Least connections', 'Fewest requests in flight', 'Uneven servers or request times', 'Drawn to a server that fails fast'],
      ['Power of two choices', 'Better of two random picks', 'Many balancers, little coordination', 'Still needs some load data'],
      ['Consistent hashing', 'Hash of a key', 'Each user or key should hit the same server', 'Hot keys overload one server'],
    ],
  },

  // Told in stages by guided.scenario below.
  example: { title: 'An online sale' },

  takeaways: [
    'A load balancer gives clients one address and spreads requests over many healthy servers.',
    'Least connections or two random choices cope far better with uneven servers than round robin.',
    'Health checks turn crashes into reroutes, but only after a short detection delay.',
    'Keep servers stateless, and make the balancer itself redundant.',
    'Balancing cannot create capacity: if demand exceeds the total, add servers or reduce load.',
    'Layer 4 balances connections; layer 7 reads each request, so it can route by path and retry.',
  ],

  tryThis: [
    'Run with **round robin**, then **click Server 2** to crash it. Count the failures before the health check reacts.',
    'Turn **health checks off** and crash a server while using **least connections**. Why does it get worse?',
    'Turn on **Server 1 is slow** and compare round robin with least connections.',
  ],
  comparisonTitle: 'Comparing algorithms',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'Each server handles 150 requests per second and the peak is 900 per second. What is the smallest number of servers that still carries the peak if one of them fails?',
      options: ['6', '7', '9', '12'],
      answer: 1,
      explanation: '900 ÷ 150 = 6 servers carry the peak, and one more means six are left after a failure. This is called N+1. In practice you add more so servers are not running flat out.',
      feedback: [
        'Six carry the peak only while all of them work. Lose one and 750 per second of capacity faces 900.',
        'Right: six to carry the load and one to lose.',
        'Nine is a comfortable choice with headroom, but the question asks for the smallest number.',
        'Twelve survives many failures, but it is far more than one failure needs.',
      ],
    },
  ],

  guided: {
    scenario: [
      { stage: 'A normal day', happens: 'About **200 requests per second** arrive. Each app server can handle about 150.', response: 'Run **three** servers, at about 67 each. Two would be enough for the load, but if one failed the other would face 200 and fall over.' },
      { stage: 'The sale opens', happens: 'Traffic climbs to **900 requests per second**.', response: 'Six servers would run flat out, so scale to **nine** (100 each, about two thirds busy). New servers join only after passing health checks, and booting takes minutes, so add them before a sale you know about.' },
      { stage: 'One new server is broken', happens: 'A bad config makes it return errors.', response: 'Health checks remove it and the other eight take about 113 each. The check must exercise real work: a server that answers the check but fails real requests stays in, so watch error rates per server too.' },
      { stage: 'The load balancer itself dies', happens: 'Nothing reaches any server, however healthy they are.', response: 'The standby misses the heartbeat and **takes over the address**. Connections in progress can drop and are retried. Managed cloud balancers handle this for you.' },
      { stage: 'The database becomes the limit', happens: 'All nine servers read and write one database.', response: 'More app servers would only add pressure. Add a cache and read replicas: load balancing does not scale data.' },
    ],
    moreTables: [
      {
        title: 'Layer 4 or layer 7?',
        columns: ['Question', 'Layer 4 (transport)', 'Layer 7 (application)'],
        rows: [
          ['What it reads', 'IP addresses and ports', 'The HTTP request: path, headers, cookies'],
          ['What it balances', 'Connections', 'Individual requests'],
          ['Extra abilities', 'Works for any TCP or UDP protocol', 'Route /api and /images apart, end TLS, retry, sticky cookies'],
          ['Cost', 'Very little work per packet', 'More CPU, and it must understand the protocol'],
          ['Watch out for', 'A long-lived HTTP/2 or gRPC connection stays on one server', 'It can read traffic, so it has to be trusted with TLS keys'],
        ],
      },
    ],
    simNote: 'It notices a crash after 1 second, where real health checks need several failed probes and often take longer. It has a single balancer with no standby, and no consistent hashing option.',
  },

  related: [
    { slug: 'consistent-hashing', why: 'Route the same key to the same server.' },
    { slug: 'failure-detection', why: 'How health checks decide a server is dead.' },
    { slug: 'retries-and-circuit-breakers', why: 'What happens when a forwarded request fails.' },
    { slug: 'caching', why: 'Take pressure off the database behind the servers.' },
  ],
};
