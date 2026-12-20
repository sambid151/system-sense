import type { ConceptNotes } from '../../types';
import { e, n } from './dsl';

export const walkthroughNotes: Record<string, ConceptNotes> = {
  'url-shortener': {
    explanation: [
      {
        heading: 'Requirements and estimates',
        points: [
          'Create short links, **redirect fast** (p99 in tens of ms), maybe custom aliases, expiry and click stats.',
          'Extremely **read-heavy**: often 100 redirects per new link.',
          '100M links a year × ~500 bytes ≈ **50 GB**: storage is easy. The design is about **IDs** and the **read path**.',
        ],
      },
      {
        heading: 'Generating short IDs',
        points: [
          '**Hash the URL** and take a prefix: collisions need checking.',
          '**Random base62**: the birthday paradox makes collisions likely after about √N codes, so every insert needs a check.',
          '**Counter → base62**: collision-free and short (7 chars ≈ 3.5 trillion). Hand each server a **range** so there is no per-request coordination.',
          'Counters are **guessable**; add randomness if links must not be enumerable.',
        ],
      },
      {
        heading: 'The read path',
        points: [
          '**CDN / edge → Redis → key-value store** keyed by code.',
          '**301** is cached by browsers (less load, weaker analytics); **302** sends every click through you.',
          'Record clicks **asynchronously** via a queue so analytics never slows a redirect.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Each coat gets the next token number; tokens map straight to a hook. A second attendant uses a different block of numbers without asking.',
      height: 560,
      nodes: [
        n('guest', 140, 120, '🧥', 'Guest with coat', { sub: 'a bulky long thing' }),
        n('att', 490, 120, '🧑‍💼', 'Attendant', { sub: 'hands out the next number', chips: ['#1041', '#1042'], tone: 'primary' }),
        n('hooks', 850, 120, '🪝', 'Numbered hooks', { sub: 'coat on hook #1042' }),
        n('back', 140, 410, '🎫', 'Guest returns', { sub: 'shows token #1042' }),
        n('found', 490, 410, '⚡', 'Coat in seconds', { sub: 'token = hook number', tone: 'accent' }),
        n('att2', 850, 410, '🧑‍🤝‍🧑', 'Second attendant', { sub: 'uses 501–1000, no need to ask', tone: 'muted' }),
      ],
      edges: [
        e('guest', 'att', 'hand over', { flow: true }),
        e('att', 'hooks', 'hang up'),
        e('back', 'found', 'token', { flow: true, tone: 'accent' }),
        e('found', 'hooks', 'look up', { dashed: true }),
      ],
    },
    conceptScene: {
      caption: 'Writes turn a counter into a short base62 code and store it. Redirects are served from cache; only misses reach the store.',
      height: 560,
      nodes: [
        n('client', 140, 120, 'user', 'POST /shorten', { sub: 'long URL' }),
        n('api', 490, 120, 'server', 'API server', { sub: 'counter 1042 → base62 “gS”', chips: ['range 1–1M'], tone: 'primary' }),
        n('kv', 850, 120, 'database', 'Key-value store', { chips: ['gS → https://…'] }),
        n('visit', 140, 410, 'globe', 'GET /gS', { sub: 'someone clicks the link' }),
        n('cache', 490, 410, 'zap', 'Edge / Redis cache', { sub: '302 redirect in ms', tone: 'accent' }),
        n('api2', 850, 410, 'server', 'API server 2', { sub: 'own range 1M–2M', tone: 'muted' }),
      ],
      edges: [
        e('client', 'api', undefined, { flow: true }),
        e('api', 'kv', 'save'),
        e('visit', 'cache', 'lookup', { flow: true, tone: 'accent' }),
        e('cache', 'kv', 'miss', { dashed: true }),
      ],
    },
  },

  'news-feed': {
    explanation: [
      {
        heading: 'Fan-out on write (push)',
        points: [
          'When someone posts, insert the post ID into **every follower’s timeline** (often a Redis list).',
          'Opening the feed is **one fast read**.',
          'Cost: a post by an account with 10M followers means **10M inserts**, arriving as a spike.',
        ],
      },
      {
        heading: 'Fan-out on read (pull)',
        points: [
          'Store each post **once**; when a user opens the feed, fetch recent posts from everyone they follow and **merge**.',
          'Writes are cheap, but reads are **slow and expensive** for users who follow hundreds of accounts.',
        ],
      },
      {
        heading: 'The hybrid',
        points: [
          '**Push** for normal accounts, **pull** for accounts above a follower threshold, merged at read time.',
          'Store **post IDs** in timelines; fetch and cache post bodies separately.',
          'Keep precomputed timelines only for **recently active** users; add ranking and cursor pagination on top.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Friends’ newsletters are photocopied into your letterbox. The celebrity posts once on a public board, and you glance at it while reading.',
      height: 560,
      nodes: [
        n('society', 140, 120, '📰', 'Friend’s newsletter', { sub: '200 readers' }),
        n('copier', 490, 120, '🖨️', 'Photocopy + deliver', { sub: 'one copy per letterbox' }),
        n('box', 850, 120, '📬', 'Your letterbox', { chips: ['news 1', 'news 2'], tone: 'accent' }),
        n('celeb', 140, 410, '⭐', 'Celebrity', { sub: '10 million fans' }),
        n('board', 490, 410, '📌', 'Public notice board', { sub: 'posted once', tone: 'primary' }),
        n('you', 850, 410, '🧑', 'You', { sub: 'letterbox + a glance at the board', tone: 'accent' }),
      ],
      edges: [
        e('society', 'copier', undefined, { flow: true }),
        e('copier', 'box', 'push', { flow: true, tone: 'accent' }),
        e('celeb', 'board', 'post once'),
        e('board', 'you', 'pull when reading', { dashed: true, tone: 'primary' }),
        e('box', 'you', undefined, { tone: 'accent' }),
      ],
    },
    conceptScene: {
      caption: 'Normal posts are pushed into timelines by fan-out workers. Celebrity posts are stored once and merged into the feed when it is opened.',
      height: 560,
      nodes: [
        n('normal', 140, 120, 'user', 'Normal user posts', { sub: '200 followers' }),
        n('fanout', 490, 120, 'cpu', 'Fan-out workers', { sub: '200 timeline inserts' }),
        n('timeline', 850, 120, 'zap', 'Your timeline (Redis)', { chips: ['p91', 'p88', 'p87'], tone: 'accent' }),
        n('celeb', 140, 410, 'user', 'Celebrity posts', { sub: '10M followers' }),
        n('posts', 490, 410, 'database', 'Posts store', { sub: 'stored once', tone: 'primary' }),
        n('feed', 850, 410, 'server', 'Feed service', { sub: 'merge timeline + celebrity posts', tone: 'accent' }),
      ],
      edges: [
        e('normal', 'fanout', undefined, { flow: true }),
        e('fanout', 'timeline', 'push', { flow: true, tone: 'accent' }),
        e('celeb', 'posts', 'write once'),
        e('posts', 'feed', 'pull at read time', { dashed: true, tone: 'primary' }),
        e('timeline', 'feed', undefined, { tone: 'accent' }),
      ],
    },
  },

  'chat-system': {
    explanation: [
      {
        heading: 'The delivery path',
        points: [
          'Clients keep a **persistent connection** (usually a WebSocket) to a gateway.',
          'A **presence service** tracks which gateway each online user is connected to.',
          'The chat service **stores the message first**, assigns a **sequence number** per conversation, then routes it or holds it.',
        ],
      },
      {
        heading: 'Reliability in layers',
        points: [
          'The sender **retries until the server acks**; the server only acks **after saving**.',
          'Recipients ack delivery (one tick, two ticks).',
          'Offline users get a **push notification** and **sync from their last sequence number** on reconnect.',
          'Sequence numbers let clients **reorder and drop duplicates**: each message shows once, in order.',
        ],
      },
      {
        heading: 'Scaling',
        points: [
          '**Partition by conversation ID** so each conversation’s order stays on one partition.',
          'Store history in a wide-column or key-value store; large groups behave like a feed.',
          'Keep gateways stateless apart from their connections so they can be drained and scaled.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Letters are numbered; while B is travelling the post office holds them in a PO box, and B reads #5, #6, #7 in order on return.',
      height: 560,
      nodes: [
        n('a', 140, 120, '✍️', 'Pen friend A', { sub: 'numbers every letter', chips: ['#5', '#6', '#7'] }),
        n('po', 490, 120, '🏤', 'Post office', { sub: 'keeps a copy of everything', tone: 'primary' }),
        n('b', 850, 120, '🧳', 'Pen friend B', { sub: 'travelling', tone: 'muted' }),
        n('box', 490, 410, '📫', 'PO box', { sub: 'holds letters until B is back', chips: ['#5', '#6', '#7'], tone: 'accent' }),
        n('home', 850, 410, '🏠', 'B returns', { sub: 'reads in order, skips repeats', tone: 'accent' }),
      ],
      edges: [
        e('a', 'po', 'post', { flow: true }),
        e('po', 'b', 'away', { dashed: true, tone: 'muted' }),
        e('po', 'box', 'hold'),
        e('box', 'home', 'collect', { flow: true, tone: 'accent' }),
        e('home', 'po', '“got up to #7”', { dashed: true }),
      ],
    },
    conceptScene: {
      caption: 'The chat service saves each message with a sequence number. Bob was offline, so he syncs from his last seq and sees 5, 6, 7 once each.',
      height: 560,
      nodes: [
        n('alice', 140, 120, 'phone', 'Alice', { sub: 'retries until acked', chips: ['seq 5', '6', '7'] }),
        n('chat', 490, 120, 'server', 'Chat service', { sub: 'save first, then assign seq', tone: 'primary' }),
        n('bob', 850, 120, 'phone', 'Bob', { sub: 'offline', tone: 'muted' }),
        n('store', 490, 410, 'database', 'Message store', { sub: 'partitioned by conversation', chips: ['5', '6', '7'], tone: 'accent' }),
        n('bob2', 850, 410, 'phone', 'Bob reconnects', { sub: 'syncs after seq 4', tone: 'accent' }),
      ],
      edges: [
        e('alice', 'chat', 'WebSocket', { flow: true }),
        e('chat', 'bob', 'push notification', { dashed: true, tone: 'muted' }),
        e('chat', 'store', 'save'),
        e('store', 'bob2', 'sync', { flow: true, tone: 'accent' }),
        e('bob2', 'chat', 'delivered ✓✓', { dashed: true }),
      ],
    },
  },
};
