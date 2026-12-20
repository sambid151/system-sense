import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const urlShortenerLesson: RichLesson = {
  everyday: {
    scenario: [
      'At a concert cloakroom you hand over a **bulky coat**.',
      'You get back a small **numbered token**.',
      'Numbers are given **in order**, so two people never share one.',
      'The token finds your coat **at once**.',
    ],
    mapping: [
      ['Bulky coat', 'Long URL', 1],
      ['Attendant', 'API server', 2],
      ['Numbered token', 'Short code', 3],
      ['Numbered hook', 'Stored mapping', 4],
      ['Coat handed back', 'Redirect', 5],
    ],
    why: 'A small unique key stands for something long and finds it quickly.',
    differs: [
      'Tokens given in order can be **guessed**. That matters if links are private.',
      'A token is used once. A popular link is visited **millions** of times, so it is cached.',
      'Several servers hand out numbers at once, so each takes its own **range**.',
    ],
  },

  whatIsIt: [
    'A **URL shortener** maps a short code to a long address.',
    'Visiting the short link **redirects** the browser to the long one.',
    '**Base62** (0-9, a-z, A-Z) writes a number in few characters.',
    'It is read far more often than it is written.',
  ],

  whyNeed: {
    before: ['Long addresses are awkward to share, print or type.'],
    atScale: ['Billions of links and thousands of redirects a second, with no two codes alike.'],
    benefits: ['Short links that are easy to share.', 'Click statistics.', 'The destination can be disabled if it is abused.'],
  },

  steps: [
    { title: 'Create or visit', detail: 'A long URL to shorten, or a short code to follow.' },
    { title: 'Take an ID', detail: 'For a new link, use the next number from this server’s reserved range and write it in base62.' },
    { title: 'Look up the code', detail: 'For a visit, check the cache first, then the store.' },
    { title: 'Redirect', detail: 'Answer 302 with the long address.' },
    { title: 'Count the click later', detail: 'Put an event on a queue so the redirect stays fast.' },
  ],

  architecture: {
    caption: 'New links take a number from a reserved range. Visits are answered from the cache, then the store. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('usr', 90, 280, 'users', 'User', { sub: 'creates, clicks', size: 'sm' }),
      n('api', 380, 280, 'server', 'API server', { sub: 'many copies', tone: 'primary', size: 'sm' }),
      n('ids', 380, 90, 'hash', 'ID ranges', { sub: '1–1M, 1M–2M', tone: 'accent', size: 'sm' }),
      n('cache', 700, 90, 'zap', 'Cache', { sub: 'hot codes', tone: 'warn', size: 'sm' }),
      n('db', 700, 280, 'database', 'Key store', { sub: 'code → URL', size: 'sm' }),
      n('q', 380, 470, 'queue', 'Click queue', { sub: 'counted later', size: 'sm' }),
    ],
    edges: [
      e('usr', 'api', '1 · request', { step: 1, flow: true, bend: 45 }),
      e('api', 'ids', '2 · next ID', { step: 2, flow: true, tone: 'accent' }),
      e('api', 'db', '2 · save', { step: 2, dashed: true, tone: 'accent', bend: 60 }),
      e('api', 'cache', '3 · look up', { step: 3, flow: true, tone: 'warn' }),
      e('api', 'db', '3 · on miss', { step: 3, flow: true, tone: 'warn' }),
      e('api', 'usr', '4 · 302', { step: 4, dashed: true, tone: 'primary', bend: 45 }),
      e('api', 'q', '5 · click', { step: 5, flow: true }),
    ],
  },

  components: [
    { name: 'ID allocator', role: 'Hands each server a block of numbers.' },
    { name: 'Base62 encoder', role: 'Turns a number into a short code.' },
    { name: 'Key-value store', role: 'The durable code → URL mapping.' },
    { name: 'Cache', role: 'Answers popular codes from memory.' },
    { name: 'Click queue', role: 'Keeps analytics off the redirect path.' },
  ],

  advantages: ['Reads scale easily with caching.', 'A counter never collides.', 'A simple key lookup is all a visit needs.'],
  tradeoffPoints: ['Sequential codes are guessable.', 'The range allocator is one more thing to run.', 'Short links can hide harmful destinations, so abuse checks are needed.'],
  whenToUse: ['Sharing and campaign links.', 'Links whose use you want to measure.'],
  whenNot: ['Links that must stay secret without any sign-in.', 'Where users must see the real destination before clicking.'],

  comparison: {
    columns: ['Method', 'Collisions', 'Guessable', 'Cost'],
    rows: [
      ['Counter + base62', 'None', 'Yes', 'Range allocation'],
      ['Random code + check', 'Retried', 'No', 'A lookup per new link'],
      ['Hash of the URL', 'Possible if cut short', 'Partly', 'Collision handling'],
    ],
  },

  example: { title: 'A campaign link goes viral' },

  takeaways: [
    'Estimate first: reads dominate.',
    'Choose the ID scheme on purpose.',
    'Cache hot codes.',
    'Keep analytics off the redirect path.',
    'Use 302 if you need to see every visit.',
  ],

  related: [
    { slug: 'caching', why: 'The read path.' },
    { slug: 'consistent-hashing', why: 'Spreading the store.' },
    { slug: 'rate-limiting', why: 'Stopping abuse.' },
    { slug: 'queues-as-buffers', why: 'Counting clicks later.' },
  ],

  tryThis: ['Try random codes.', 'Add a database check.', 'Switch to a counter.'],
  comparisonTitle: 'Ways to make codes',

  quizNotes: [
    { kind: 'Multiple choice', feedback: ['That is far too few.', 'Right: 62 to the power 7.', 'Too few.', 'Too few.'] },
    { kind: 'Multiple choice', feedback: ['Right: clashes become likely long before the space is full.', 'It is as random as its source.', 'No database demands it.', 'They can be stored.'] },
    { kind: 'Scenario', feedback: ['Browsers cache a 301 and skip your server.', 'Right: every visit reaches you.', 'That is not a redirect.', 'That is not a redirect.'] },
  ],

  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'A server takes IDs 1 to 1,000,000, uses 200 of them and crashes. What should happen to the rest?',
      options: ['Search for them and reuse each one', 'Abandon them; the new server takes a fresh range', 'Stop all servers until they are recovered', 'Restart numbering from 1'],
      answer: 1,
      explanation: 'With trillions of codes available, losing part of a range costs almost nothing. Reusing numbers risks duplicates.',
      feedback: ['Extra work and risk for very little.', 'Right: gaps are harmless, duplicates are not.', 'The other servers have their own ranges.', 'That would repeat codes already issued.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Create', happens: 'A marketer pastes a long campaign address.', response: 'The server takes the next ID, encodes it and saves the pair.' },
      { stage: 'First clicks', happens: 'A few people visit.', response: 'The cache misses once, reads the store and keeps the answer.' },
      { stage: 'It goes viral', happens: 'Thousands of clicks a second on one code.', response: 'Nearly all are answered from the cache.' },
      { stage: 'Count them', happens: 'The team wants numbers.', response: 'Click events are read from the queue and added up later.' },
      { stage: 'Abuse report', happens: 'A link points to a scam page.', response: 'It is disabled in the store and removed from the cache.' },
    ],
    moreTables: [
      {
        title: 'Rough estimate',
        columns: ['Quantity', 'Assumption', 'Result'],
        rows: [
          ['New links', '100 million a month', 'About 40 a second'],
          ['Redirects', '100 reads per write', 'About 4,000 a second'],
          ['Storage', '500 bytes a link, 5 years', 'About 3 TB'],
          ['Code length', 'Base62, 7 characters', '3.5 trillion codes'],
        ],
      },
    ],
    simNote: 'The lab compares ways of making codes. It does not model the cache, several servers or abuse checks.',
  },
};
