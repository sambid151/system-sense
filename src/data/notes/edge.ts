import type { ConceptNotes } from '../../types';
import { e, n } from './dsl';

const LANES = [
  { x: 20, y: 25, w: 960, h: 230, label: 'One shared lane: one breakdown stops everyone behind it', tone: 'danger' as const },
  { x: 20, y: 285, w: 960, h: 250, label: 'Separate lanes: a breakdown only stops its own lane', tone: 'accent' as const },
];

export const edgeNotes: Record<string, ConceptNotes> = {
  cdns: {
    explanation: [
      {
        heading: 'What a CDN does',
        points: [
          'Caches responses on **edge servers** around the world; users connect to a nearby one.',
          'Cuts **round-trip time**, and the origin only sees **cache misses**.',
          'Also terminates TLS near users, absorbs spikes and DDoS attacks, and can run small amounts of code at the edge.',
        ],
      },
      {
        heading: 'Controlling the cache',
        points: [
          '**Cache-Control** headers set the TTL (max-age, s-maxage).',
          '**stale-while-revalidate** serves a slightly old copy while fetching a fresh one in the background.',
          'The **cache key** decides which requests share a copy; per-user cookies in the key ruin the hit ratio.',
        ],
      },
      {
        heading: 'Fresh and fast at the same time',
        points: [
          '**Versioned URLs** (app.3f9c2.js) with a one-year TTL: a new version is simply a new URL.',
          '**Long TTL + purge on publish**: deploys or the CMS tell the CDN to drop the old copy.',
          'Short TTLs alone trade freshness for a **lower hit ratio** and more origin load.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Readers buy from the stand around the corner. When a big story breaks, every stand swaps in the special edition at once.',
      height: 560,
      nodes: [
        n('press', 140, 270, '🏭', 'Printing press', { sub: 'prints everything once', tone: 'primary' }),
        n('s1', 500, 85, '🗞️', 'Stand: Andheri', { chips: ['today’s edition'] }),
        n('s2', 500, 270, '🗞️', 'Stand: Koramangala', { chips: ['today’s edition'] }),
        n('s3', 500, 455, '🗞️', 'Stand: Salt Lake', { chips: ['today’s edition'] }),
        n('readers', 860, 270, '🧍', 'Readers', { sub: 'buy from the nearest stand', tone: 'accent' }),
      ],
      edges: [
        e('press', 's1', 'bundles'),
        e('press', 's2', 'swap edition', { dashed: true, tone: 'warn' }),
        e('press', 's3'),
        e('s1', 'readers', undefined, { flow: true, tone: 'accent' }),
        e('s2', 'readers', 'a minute away', { flow: true, tone: 'accent' }),
        e('s3', 'readers', undefined, { flow: true, tone: 'accent' }),
      ],
    },
    conceptScene: {
      caption: 'Edges serve cached copies close to users. The origin is asked only on a miss, and a purge on publish removes stale copies immediately.',
      height: 560,
      nodes: [
        n('origin', 140, 270, 'server', 'Origin server', { sub: 'Bengaluru', tone: 'primary' }),
        n('e1', 500, 85, 'globe', 'Edge: Mumbai', { chips: ['cached, TTL 1 h'] }),
        n('e2', 500, 270, 'globe', 'Edge: Frankfurt', { chips: ['cached, TTL 1 h'] }),
        n('e3', 500, 455, 'globe', 'Edge: Virginia', { chips: ['cached, TTL 1 h'] }),
        n('users', 860, 270, 'users', 'Users', { sub: 'served from the nearest edge', tone: 'accent' }),
      ],
      edges: [
        e('origin', 'e1', 'on a miss'),
        e('origin', 'e2', 'purge on publish', { dashed: true, tone: 'warn' }),
        e('origin', 'e3'),
        e('e1', 'users', undefined, { flow: true, tone: 'accent' }),
        e('e2', 'users', '~20 ms', { flow: true, tone: 'accent' }),
        e('e3', 'users', undefined, { flow: true, tone: 'accent' }),
      ],
    },
  },

  'dns-steering': {
    explanation: [
      {
        heading: 'Names to addresses',
        points: [
          '**Recursive resolvers** look up names and **cache** the answer for the record’s **TTL**.',
          'Managed DNS can answer differently per user: **geo** (nearest region), **latency-based**, **weighted** (5% to a new version) and **failover**.',
        ],
      },
      {
        heading: 'How long failover takes',
        points: [
          '**Failover ≈ detection time + TTL**. Detection = check interval × failures required.',
          'Example: checks every 10 s, 3 failures, TTL 300 s → about **330 s** until everyone has moved.',
          'Lower TTLs move users faster but cause **more DNS queries**; some resolvers ignore very low TTLs.',
          'Require **several failed checks** so one blip does not trigger a failover.',
        ],
      },
      {
        heading: 'Anycast',
        points: [
          'The **same IP** is announced from many locations; routing delivers users to the nearest healthy one.',
          'A failed site **withdraws its route**, so failover takes seconds without waiting for DNS caches.',
          'CDNs and public resolvers (1.1.1.1, 8.8.8.8) rely on it.',
        ],
      },
    ],
    analogyScene: {
      caption: 'The directory office already lists the new address, but your printed copy still has the old one until the next edition arrives.',
      height: 560,
      nodes: [
        n('diner', 130, 280, '🧍', 'Hungry diner', { sub: 'looks up the restaurant' }),
        n('copy', 470, 110, '📖', 'Printed directory', { sub: 'last month’s copy at home', chips: ['old number'], tone: 'warn' }),
        n('office', 470, 440, '🏢', 'Directory office', { sub: 'already updated', tone: 'primary' }),
        n('old', 840, 110, '🍜', 'Old location', { sub: 'closed', tone: 'danger' }),
        n('new', 840, 440, '🍜', 'New location', { sub: 'open', tone: 'accent' }),
      ],
      edges: [
        e('diner', 'copy', 'look up', { flow: true }),
        e('copy', 'old', 'old number', { tone: 'danger' }),
        e('office', 'copy', 'next edition (TTL)', { dashed: true }),
        e('office', 'new', 'new number', { tone: 'accent', flow: true }),
      ],
    },
    conceptScene: {
      caption: 'Region A is down and DNS already points at Region B, but resolvers keep the cached answer until its TTL expires.',
      height: 560,
      nodes: [
        n('user', 130, 280, 'user', 'User', { sub: 'opens app.example.com' }),
        n('resolver', 470, 110, 'search', 'Resolver cache', { sub: 'answer cached for 300 s', chips: ['A → 10.0.1.5'], tone: 'warn' }),
        n('auth', 470, 440, 'globe', 'Authoritative DNS', { sub: 'health-checked failover', tone: 'primary' }),
        n('a', 840, 110, 'server', 'Region A', { sub: 'down', tone: 'danger' }),
        n('b', 840, 440, 'server', 'Region B', { sub: 'healthy', tone: 'accent' }),
      ],
      edges: [
        e('user', 'resolver', 'lookup', { flow: true }),
        e('resolver', 'a', 'cached answer', { tone: 'danger' }),
        e('auth', 'resolver', 'after TTL expires', { dashed: true }),
        e('auth', 'b', 'points here now', { tone: 'accent', flow: true }),
      ],
    },
  },

  'head-of-line-blocking': {
    explanation: [
      {
        heading: 'HTTP/1.1',
        points: [
          '**One request at a time** per connection: a slow response blocks everything queued behind it.',
          'Browsers open about **6 connections per host** as a workaround: more handshakes, still limited.',
        ],
      },
      {
        heading: 'HTTP/2',
        points: [
          '**Multiplexes** many streams over **one TCP connection**, so a slow response no longer blocks others.',
          'But TCP delivers bytes **strictly in order**: one lost packet stalls **every** stream until it is resent.',
          'On lossy mobile networks this can make HTTP/2 slower than several HTTP/1.1 connections.',
        ],
      },
      {
        heading: 'HTTP/3 (QUIC)',
        points: [
          'Runs over **UDP**, and QUIC delivers **each stream independently**: a loss only delays its own stream.',
          'Combines transport and TLS handshakes, and survives a phone switching from Wi-Fi to mobile data.',
          'Whatever the protocol, **reuse connections**: handshakes are expensive, especially across oceans.',
        ],
      },
    ],
    analogyScene: {
      caption: 'On a shared single lane, one broken-down truck stops every car behind it. With separate lanes, the other cars carry on.',
      height: 560,
      zones: LANES,
      nodes: [
        n('c1', 120, 150, '🚗', 'Car', { size: 'sm', sub: 'stuck', tone: 'warn' }),
        n('c2', 340, 150, '🚙', 'Car', { size: 'sm', sub: 'stuck', tone: 'warn' }),
        n('t1', 590, 150, '🚚', 'Truck', { size: 'sm', sub: 'flat tyre', tone: 'danger' }),
        n('d1', 880, 150, '🏁', 'Destination', { size: 'sm' }),
        n('c3', 120, 410, '🚗', 'Car', { size: 'sm', sub: 'own lane', tone: 'accent' }),
        n('t2', 340, 410, '🚚', 'Truck', { size: 'sm', sub: 'flat tyre', tone: 'danger' }),
        n('c4', 590, 410, '🚙', 'Car', { size: 'sm', sub: 'own lane', tone: 'accent' }),
        n('d2', 880, 410, '🏁', 'Destination', { size: 'sm', tone: 'accent' }),
      ],
      edges: [
        e('c1', 'c2'),
        e('c2', 't1'),
        e('t1', 'd1', 'blocked', { dashed: true, tone: 'danger' }),
        e('c3', 'd2', 'keeps moving', { flow: true, tone: 'accent', bend: 200 }),
        e('c4', 'd2', undefined, { flow: true, tone: 'accent' }),
      ],
    },
    conceptScene: {
      caption: 'Over TCP, the lost packet holds back style.css and app.js too. Over QUIC, only the stream that lost the packet waits.',
      height: 560,
      zones: [
        { ...LANES[0], label: 'HTTP/2 over one TCP connection: a lost packet stalls every stream' },
        { ...LANES[1], label: 'HTTP/3 over QUIC: each stream is delivered on its own' },
      ],
      nodes: [
        n('s1', 120, 150, 'file', 'style.css', { size: 'sm', sub: 'waiting', tone: 'warn' }),
        n('s2', 340, 150, 'file', 'app.js', { size: 'sm', sub: 'waiting', tone: 'warn' }),
        n('l1', 590, 150, 'alert', 'Lost packet', { size: 'sm', sub: 'resent after 300 ms', tone: 'danger' }),
        n('b1', 880, 150, 'monitor', 'Browser', { size: 'sm' }),
        n('s3', 120, 410, 'file', 'style.css', { size: 'sm', sub: 'delivered', tone: 'accent' }),
        n('l2', 340, 410, 'alert', 'Lost packet', { size: 'sm', sub: 'only analytics.js waits', tone: 'danger' }),
        n('s4', 590, 410, 'file', 'app.js', { size: 'sm', sub: 'delivered', tone: 'accent' }),
        n('b2', 880, 410, 'monitor', 'Browser', { size: 'sm', tone: 'accent' }),
      ],
      edges: [
        e('s1', 's2'),
        e('s2', 'l1'),
        e('l1', 'b1', 'all stalled', { dashed: true, tone: 'danger' }),
        e('s3', 'b2', 'keeps moving', { flow: true, tone: 'accent', bend: 200 }),
        e('s4', 'b2', undefined, { flow: true, tone: 'accent' }),
      ],
    },
  },
};
