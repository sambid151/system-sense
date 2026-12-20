import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const cdnLesson: RichLesson = {
  everyday: {
    scenario: [
      'A newspaper is printed in **one place**.',
      'Stands in every neighbourhood hold **copies**.',
      'Readers buy from the **nearest** stand, not from the press.',
      'A special edition makes every stand **swap** its copies at once.',
    ],
    mapping: [
      ['Reader', 'User', 1],
      ['Nearby stand', 'CDN edge location', 2],
      ['Copies on the shelf', 'Cached response', 3],
      ['Printing press', 'Origin server', 4],
      ['“Swap editions”', 'Purge', 5],
    ],
    why: 'Keeping copies close serves people quickly and spares the source.',
    differs: [
      'A stand holds one paper. Web pages often differ **per user** and cannot be shared.',
      'A purge takes a little time to reach **every** edge.',
      'Browsers keep their own copies too, and a CDN purge **cannot** clear them.',
    ],
  },

  whatIsIt: [
    'A **CDN** (content delivery network) caches content on servers in many places.',
    'Each place is an **edge location**, close to some group of users.',
    'The **origin** is your own server, which holds the real content.',
    '**TTL** and **purge** control how fresh the copies are.',
  ],

  whyNeed: {
    before: ['Every user fetches every file from one server, however far away it is.'],
    atScale: ['Long distances add delay to each request, and a traffic spike lands entirely on one place.'],
    benefits: ['**Faster** pages, because the copy is near.', '**Less load** on the origin.', '**Absorbs spikes** and many attacks.'],
  },

  steps: [
    { title: 'Request a file', detail: 'DNS or anycast routing sends the user to a nearby edge location.' },
    { title: 'Check the edge cache', detail: 'The edge builds a cache key, usually from the address and chosen headers, and looks for a fresh copy.' },
    { title: 'Fetch from origin on a miss', detail: 'The edge asks the origin and keeps the reply for as long as its cache headers allow.' },
    { title: 'Reply to the user', detail: 'A hit is answered from the edge without the origin being involved.' },
    { title: 'Purge when content changes', detail: 'The publisher tells the edges to drop the old copy.' },
  ],

  architecture: {
    caption: 'The edge answers from its cache, asks the origin only on a miss, and drops copies when purged. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('usr', 100, 280, 'users', 'Users', { sub: 'in Mumbai', size: 'sm' }),
      n('edge', 430, 280, 'globe', 'CDN edge', { sub: 'nearby', tone: 'primary', size: 'sm' }),
      n('cache', 430, 90, 'zap', 'Edge cache', { sub: 'copies + TTL', tone: 'accent', size: 'sm' }),
      n('org', 850, 280, 'server', 'Origin', { sub: 'the source', tone: 'warn', size: 'sm' }),
      n('pub', 850, 90, 'refresh', 'Publisher', { sub: 'changes content', size: 'sm' }),
    ],
    edges: [
      e('usr', 'edge', '1 · get', { step: 1, flow: true, bend: 45 }),
      e('edge', 'cache', '2 · look up', { step: 2, flow: true, tone: 'accent' }),
      e('edge', 'org', '3 · on miss', { step: 3, flow: true, tone: 'warn' }),
      e('edge', 'usr', '4 · reply', { step: 4, dashed: true, tone: 'primary', bend: 45 }),
      e('pub', 'cache', '5 · purge', { step: 5, dashed: true, tone: 'danger' }),
    ],
  },

  components: [
    { name: 'Edge location', role: 'A group of cache servers near users.' },
    { name: 'Origin', role: 'Holds the real content.' },
    { name: 'Cache key', role: 'Decides which requests share one copy.' },
    { name: 'Cache-Control', role: 'The header that sets how long a copy stays fresh.' },
    { name: 'Purge', role: 'Removes copies before they expire.' },
  ],

  advantages: ['Much lower latency for distant users.', 'Protects the origin from load.', 'Handles spikes and many attacks.'],
  tradeoffPoints: ['Users can see **stale** content.', 'Cache keys and purges need care.', 'Personalised pages benefit much less.'],
  whenToUse: ['Images, video, scripts and style sheets.', 'Public pages that are the same for many people.', 'Users spread over large distances.'],
  whenNot: ['Never cache private responses as if they were public.', 'An internal tool used in one office gains little.', 'Data that must be exact on every read.'],

  comparison: {
    columns: ['Method', 'Freshness', 'Hit ratio', 'Needs'],
    rows: [
      ['Short TTL', 'Within the TTL', 'Lower', 'Nothing extra'],
      ['Long TTL + purge', 'Near immediate', 'High', 'A purge hook'],
      ['Versioned file name', 'Immediate', 'Very high', 'A build step'],
    ],
  },

  example: { title: 'A news site during a big story' },

  takeaways: [
    'Cache near users; keep the origin for misses.',
    'Choose how freshness works: TTL, purge or versioned names.',
    'The cache key decides both safety and hit ratio.',
    'Browser copies are outside a CDN purge.',
  ],

  related: [
    { slug: 'caching', why: 'The same ideas, closer to the app.' },
    { slug: 'cache-invalidation', why: 'Why stale copies are hard.' },
    { slug: 'dns-steering', why: 'How users reach an edge.' },
    { slug: 'head-of-line-blocking', why: 'The protocols edges speak.' },
  ],

  tryThis: ['Keep a short TTL and watch the origin load.', 'Use a long TTL without purge and watch stale pages.', 'Turn purge on.'],
  comparisonTitle: 'Keeping content fresh',

  quizNotes: [
    { kind: 'Multiple choice', feedback: ['A cart is private and changes often.', 'Right: a new version gets a new name.', 'The page itself changes while its address does not.', 'A private reply must not be shared.'] },
    { kind: 'Scenario', feedback: ['That throws away the hit ratio.', 'Right: the page stays cached and is replaced when it changes.', 'That loses every benefit of the CDN.', 'That would make the hit ratio worse.'] },
    { kind: 'Predict the outcome', feedback: ['Unique keys lower the hit ratio.', 'Right: every user gets a separate entry.', 'It has a large effect.', 'The key does not change encryption.'] },
  ],

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'A reply contains one user’s account balance. What should it tell the CDN?',
      options: ['Cache it for a day under its address', 'Do not store it in a shared cache', 'Purge it once a week', 'Compress it so it caches better'],
      answer: 1,
      explanation: 'Private data must not sit in a shared cache, or another user may receive it.',
      feedback: ['Another user could be served this balance.', 'Right: mark it private or no-store.', 'It would still be shared until then.', 'Compression has nothing to do with privacy.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'A normal morning', happens: 'Readers across India load article pages and photos.', response: 'The nearest edge answers most requests from its cache.' },
      { stage: 'A big story', happens: 'Traffic jumps **twenty times** in minutes.', response: 'Edges absorb it. The origin sees only the first miss at each location.' },
      { stage: 'A correction', happens: 'The article has a wrong figure and is fixed.', response: 'The publisher purges that one address, and edges fetch the new page.' },
      { stage: 'A stale reader', happens: 'One reader still sees the old figure.', response: 'Their **browser** kept a copy. HTML should be cached only briefly in browsers.' },
      { stage: 'A new design', happens: 'Scripts and styles change in a release.', response: 'Each build gets new file names, so old and new copies never clash.' },
    ],
    moreTables: [
      {
        title: 'What to cache, and for how long',
        columns: ['Content', 'At the edge', 'Why'],
        rows: [
          ['File with a version in its name', 'A year', 'The name changes when the content does'],
          ['Article page', 'Long, with purge', 'Changes rarely but must update fast'],
          ['Logged-in account page', 'Not shared', 'Private to one person'],
        ],
      },
    ],
    simNote: 'Real CDNs have hundreds of locations and often a middle cache layer in front of the origin. This lab models a few edges and one published page.',
  },
};
