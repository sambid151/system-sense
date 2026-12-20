import type { ConceptBase } from '../../types';

export const edgeConcepts: ConceptBase[] = [
  {
    slug: 'cdns',
    moduleSlug: 'edge',
    title: 'CDNs and edge caching',
    level: 'Beginner',
    minutes: 10,
    summary: 'Serve content from servers close to users, and choose how long copies live and how they are refreshed.',
    analogy: {
      title: 'Newspaper stands across the city',
      story:
        'A newspaper prints in one place, but nobody travels to the printing press to buy a copy. Bundles go out to stands in every neighbourhood. Readers get their paper in a minute, and the press only deals with a few hundred stands instead of a million readers. When a big story breaks, the publisher sends a special edition and tells every stand to take the old one off the shelf straight away.',
      mapping: [
        ['Printing press', 'Origin server'],
        ['Neighbourhood stands', 'CDN edge locations (points of presence)'],
        ['How long a bundle stays on the shelf', 'Cache TTL'],
        ['“Take the old edition off now”', 'Purge / invalidation'],
        ['Stand runs out and orders more', 'Cache miss to origin'],
      ],
      breaksDown:
        'Every stand sells the same newspaper. Web pages often differ by user, language or cookie, and those parts either cannot be cached or need careful cache keys.',
    },
    keyPoints: [
      'Edges cut latency and shield the origin.',
      'Hit ratio depends on TTL, request rate per edge and the cache key.',
      'Versioned asset URLs make long TTLs safe.',
      'Purge-on-publish gives long TTLs and fresh content together.',
      'stale-while-revalidate hides origin latency from users.',
    ],
    tradeoffs: [
      { option: 'Short TTL', pros: 'Content refreshes quickly by itself.', cons: 'Low hit ratio, more origin traffic.' },
      { option: 'Long TTL + purge', pros: 'High hit ratio and fresh content.', cons: 'Requires purge integration; purges take a few seconds to spread.' },
      { option: 'Versioned URLs', pros: 'Cache forever, no purges needed.', cons: 'Only works for assets you reference by URL from somewhere else.' },
    ],
    realWorld: ['Cloudflare, Akamai, Fastly and CloudFront are major CDNs.', 'Build tools add content hashes to asset filenames so they can be cached for a year.'],
    simId: 'cdn',
    quiz: [
      {
        question: 'Which is safe to cache for a year at the CDN?',
        options: ['/api/cart', '/assets/app.3f9c2.js', '/index.html', '/account'],
        answer: 1,
        explanation: 'The hash in the filename changes whenever the content changes, so an old copy is never served for new content.',
      },
      {
        question: 'An article is updated but readers keep seeing the old one for an hour. What is the fix that keeps the hit ratio high?',
        options: ['Set TTL to 0', 'Purge the article from the CDN when it is published', 'Turn the CDN off', 'Add cookies to the cache key'],
        answer: 1,
        explanation: 'Purging on publish keeps long TTLs for a high hit ratio, while removing the stale copy the moment it changes.',
      },
      {
        question: 'Including the full Cookie header in the cache key usually…',
        options: ['Raises the hit ratio', 'Makes almost every request a miss, because each user has different cookies', 'Has no effect', 'Speeds up purges'],
        answer: 1,
        explanation: 'Each unique key gets its own cache entry. Per-user cookies mean per-user entries, so users never share a copy.',
      },
    ],
  },
  {
    slug: 'dns-steering',
    moduleSlug: 'edge',
    title: 'DNS and traffic steering',
    level: 'Intermediate',
    minutes: 10,
    summary: 'DNS turns names into addresses and can steer users between regions, but cached answers make every change take up to one TTL to reach everyone.',
    analogy: {
      title: 'A printed phone directory',
      story:
        'Your favourite restaurant moves across town. They update the directory office straight away, but everyone already has last month’s printed copy and keeps calling the old number until they get the new edition. Monthly editions are cheap for the directory office; daily editions would reach people faster, but cost far more to print and deliver.',
      mapping: [
        ['Directory office', 'Authoritative DNS server'],
        ['Printed copies at home', 'Resolver and browser DNS caches'],
        ['How often editions are printed', 'TTL'],
        ['Calling the old number', 'Clients hitting the failed region'],
        ['Cost of daily editions', 'Higher DNS query load with low TTLs'],
      ],
      breaksDown:
        'Everyone gets the new edition at once. DNS caches expire at different times, so users move over gradually during one TTL, and some resolvers ignore low TTLs entirely.',
    },
    keyPoints: [
      'Failover ≈ detection time + TTL.',
      'Low TTLs speed up changes and raise query volume.',
      'Requiring several failed checks avoids failing over on one blip.',
      'Some clients ignore TTLs, so keep the old region answering or redirecting briefly if you can.',
      'Anycast steers at the routing layer and avoids DNS cache delays.',
    ],
    tradeoffs: [
      { option: 'Low TTL (30–60 s)', pros: 'Fast failover and traffic shifts.', cons: 'More DNS queries and cost; slight extra latency on misses.' },
      { option: 'High TTL (1 h+)', pros: 'Cheap and cache-friendly.', cons: 'Slow to react to failures.' },
      { option: 'Anycast', pros: 'Seconds-level failover; nearest site by routing.', cons: 'Needs your own network or a provider that offers it.' },
    ],
    realWorld: ['Route 53, Cloudflare DNS and NS1 offer health-checked failover and geo routing.', 'Public resolvers such as 1.1.1.1 and 8.8.8.8 are served over anycast.'],
    simId: 'dns-failover',
    quiz: [
      {
        question: 'Health checks run every 10 s and need 3 failures. The TTL is 300 s. Roughly how long until nearly all users have moved?',
        options: ['10 s', '30 s', 'About 5.5 minutes', 'About 1 hour'],
        answer: 2,
        explanation: 'Detection takes about 30 s, then caches take up to 300 s to expire: about 330 s in total.',
      },
      {
        question: 'Why not set every TTL to 1 second?',
        options: ['It is not allowed', 'Query load on DNS rises sharply and some resolvers ignore such low values anyway', 'It slows failover', 'It breaks HTTPS'],
        answer: 1,
        explanation: 'Every client would re-query constantly, raising cost and latency, and some resolvers apply a minimum TTL regardless.',
      },
      {
        question: 'Which method can move users off a failed site without waiting for DNS caches?',
        options: ['Raising the TTL', 'Anycast routing', 'Using CNAME records', 'DNSSEC'],
        answer: 1,
        explanation: 'With anycast, the failed site withdraws its route, and the internet delivers packets to the next nearest site.',
      },
    ],
  },
  {
    slug: 'head-of-line-blocking',
    moduleSlug: 'edge',
    title: 'Connections and head-of-line blocking',
    level: 'Advanced',
    minutes: 12,
    summary: 'When work shares one ordered channel, one slow or lost item delays everything behind it. HTTP/2 fixed this at the HTTP layer, and HTTP/3 fixed it at the transport layer.',
    analogy: {
      title: 'A single-lane road versus a multi-lane highway',
      story:
        'On a single-lane road, one truck with a flat tyre stops every car behind it, even cars going somewhere else. Opening a few parallel roads helps, but you can only build so many. Letting cars share a wide road is efficient, but if the whole road closes whenever one car stops, you are back to the same problem. What you want is a road where each car has its own lane, so one breakdown only affects that lane.',
      mapping: [
        ['Single-lane road', 'One HTTP/1.1 connection, one request at a time'],
        ['A few parallel roads', 'HTTP/1.1 connection pool (about 6 per host)'],
        ['Shared road that closes for one breakdown', 'HTTP/2 over TCP: one lost packet stalls all streams'],
        ['Independent lanes', 'HTTP/3 over QUIC: per-stream delivery'],
        ['The truck with a flat tyre', 'A lost packet or a slow response'],
      ],
      breaksDown:
        'Roads do not need setting up before each trip. New connections need TCP and TLS handshakes, which is why reusing connections matters so much.',
    },
    keyPoints: [
      'Head-of-line blocking happens whenever independent work shares one ordered channel.',
      'HTTP/1.1: one request at a time per connection; pools help, up to a limit.',
      'HTTP/2: multiplexed, but TCP packet loss stalls every stream.',
      'HTTP/3/QUIC: loss on one stream does not stall the others.',
      'Reuse connections: handshakes are expensive, especially across oceans.',
    ],
    tradeoffs: [
      { option: 'HTTP/1.1 pool', pros: 'Simple; one stall affects one connection.', cons: 'Limited parallelism; more handshakes.' },
      { option: 'HTTP/2', pros: 'One connection, many streams, header compression.', cons: 'TCP-level head-of-line blocking on lossy links.' },
      { option: 'HTTP/3', pros: 'Independent streams, faster setup, connection migration.', cons: 'UDP can be blocked or throttled by some networks; more CPU.' },
    ],
    realWorld: ['Most browsers and CDNs support HTTP/3.', 'Database and HTTP client connection pools exist to avoid repeated handshakes.'],
    simId: 'connections-hol',
    quiz: [
      {
        question: 'Why can HTTP/2 be slower than HTTP/1.1 on a lossy mobile network?',
        options: ['HTTP/2 sends more data', 'One lost TCP packet stalls every multiplexed stream on the single connection', 'HTTP/2 disables compression', 'HTTP/2 needs more DNS lookups'],
        answer: 1,
        explanation: 'TCP must deliver bytes in order, so a single loss blocks all streams. HTTP/1.1’s separate connections stall independently.',
      },
      {
        question: 'What does QUIC change to avoid transport-level head-of-line blocking?',
        options: ['It uses bigger packets', 'It delivers each stream independently over UDP', 'It disables encryption', 'It opens six connections'],
        answer: 1,
        explanation: 'QUIC tracks ordering per stream, so loss on one stream only delays that stream.',
      },
      {
        question: 'Why do services keep connection pools to their databases?',
        options: ['To store queries', 'To avoid paying TCP/TLS setup and authentication on every query', 'To encrypt data at rest', 'To shard data'],
        answer: 1,
        explanation: 'Opening a connection costs round trips and CPU. Reusing warm connections keeps latency low.',
      },
    ],
  },
];
