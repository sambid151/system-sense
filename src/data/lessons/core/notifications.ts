import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const notificationsLesson: RichLesson = {
  everyday: {
    scenario: [
      'A teacher hands the school office **one notice**.',
      'The office checks how each parent **prefers** to hear.',
      'Runners take it out by **email or text**.',
      'A failed delivery is **tried again**, and nobody gets it twice.',
    ],
    mapping: [
      ['Teacher', 'Calling service', 1],
      ['School office', 'Notification API', 2],
      ['Parents’ preferences', 'Preference store', 3],
      ['Runners', 'Channel workers', 4],
      ['Delivery companies', 'Email, SMS and push providers', 5],
    ],
    why: 'One request fans out to channels that differ in speed, cost and failure.',
    differs: [
      'Providers set **rate limits**, so messages cannot all leave at once.',
      'A provider accepting a message does **not** prove it arrived.',
      'People can opt out, and **laws** cover what you may send and when.',
    ],
  },

  whatIsIt: [
    'A **notification system** turns events into push, email and SMS messages.',
    'It applies each user’s **preferences** and quiet hours.',
    'It **queues** the work, **retries** failures and avoids duplicates.',
    'Callers hand over an event and do not wait for delivery.',
  ],

  whyNeed: {
    before: ['Every service sends its own emails in its own way.'],
    atScale: ['Millions of messages, provider limits and outages, and users who hate being messaged twice.'],
    benefits: ['**One place** for preferences, templates and retries.', 'Callers stay fast.', 'A slow channel does not hold up the others.'],
  },

  steps: [
    { title: 'Accept the event', detail: 'With an idempotency key, so a retried request is recognised.' },
    { title: 'Check preferences', detail: 'Which channels, quiet hours, opted out or not.' },
    { title: 'Queue per channel', detail: 'So slow SMS does not block email.' },
    { title: 'Reply accepted', detail: 'Delivery happens later.' },
    { title: 'Workers send', detail: 'Within provider limits, retrying with backoff and setting aside messages that keep failing.' },
  ],

  architecture: {
    caption: 'The API records the request and queues one job per channel. Workers call the providers. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('svc', 90, 280, 'server', 'Services', { sub: 'send events', size: 'sm' }),
      n('api', 370, 280, 'bell', 'Notify API', { sub: 'validates', tone: 'primary', size: 'sm' }),
      n('pref', 370, 90, 'database', 'Preferences', { sub: 'opt-outs', tone: 'accent', size: 'sm' }),
      n('qe', 640, 190, 'queue', 'Email queue', { sub: 'jobs', size: 'sm' }),
      n('qs', 640, 400, 'queue', 'SMS queue', { sub: 'jobs', size: 'sm' }),
      n('pe', 900, 190, 'mail', 'Email provider', { sub: 'via workers', tone: 'warn', size: 'sm' }),
      n('ps', 900, 400, 'phone', 'SMS provider', { sub: 'via workers', tone: 'warn', size: 'sm' }),
    ],
    edges: [
      e('svc', 'api', '1 · event', { step: 1, flow: true, bend: 45 }),
      e('api', 'pref', '2 · prefs', { step: 2, flow: true, tone: 'accent' }),
      e('api', 'qe', '3 · queue', { step: 3, flow: true, tone: 'primary' }),
      e('api', 'qs', undefined, { step: 3, flow: true, tone: 'primary' }),
      e('api', 'svc', '4 · 202', { step: 4, dashed: true, tone: 'primary', bend: 45 }),
      e('qe', 'pe', '5 · send', { step: 5, flow: true, tone: 'warn' }),
      e('qs', 'ps', '5 · send', { step: 5, flow: true, tone: 'warn' }),
    ],
  },

  components: [
    { name: 'Preference store', role: 'Channels, quiet hours and opt-outs.' },
    { name: 'Template service', role: 'Builds the message text.' },
    { name: 'Per-channel queues', role: 'Buffer and isolate each channel.' },
    { name: 'Delivery log', role: 'Records status and blocks duplicates.' },
    { name: 'Dead-letter queue', role: 'Holds messages that keep failing.' },
  ],

  advantages: ['Callers are decoupled from providers.', 'Consistent user preferences.', 'Failures are retried safely.'],
  tradeoffPoints: ['Delivery is **eventual**, not instant.', 'Duplicates are still possible if a provider reply is lost.', 'Providers cost money and limit speed.'],
  whenToUse: ['Products that notify users from several services.', 'Large campaigns alongside urgent messages.'],
  whenNot: ['One rare email from one service: just send it.', 'Live two-way conversation: use a chat system.'],

  comparison: {
    columns: ['Channel', 'Strength', 'Weakness'],
    rows: [
      ['Push', 'Fast and cheap', 'Needs the app and permission'],
      ['Email', 'Rich content', 'Slow to be read, spam filters'],
      ['SMS', 'Reaches any phone', 'Costly and short'],
    ],
  },

  example: { title: 'Order shipped' },

  takeaways: [
    'Accept fast, deliver later.',
    'A queue and workers for each channel.',
    'Keep urgent and bulk messages apart.',
    'Deduplicate with a key and a delivery log.',
    'Respect preferences.',
  ],

  related: [
    { slug: 'queues-as-buffers', why: 'Absorbing bursts.' },
    { slug: 'dead-letter-queues', why: 'Failed sends.' },
    { slug: 'idempotency-and-outbox', why: 'No duplicates.' },
    { slug: 'rate-limiting', why: 'Staying within provider limits.' },
  ],

  tryThis: [],
  comparisonTitle: 'Channels',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'The SMS provider is down for an hour. What should happen to login codes queued for it?',
      options: ['Send them all when it returns, however late', 'Drop expired codes and offer another channel', 'Retry continuously with no delay', 'Block all email until SMS works'],
      answer: 1,
      explanation: 'A login code is useless after it expires, so give messages a lifetime and a fallback.',
      feedback: ['Users would receive useless codes.', 'Right: time-limit the message and fall back.', 'That hammers a provider that is already down.', 'One channel must not stop the others.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Order shipped', happens: 'The order service posts one event.', response: 'The API accepts it at once and queues push and email.' },
      { stage: 'Quiet hours', happens: 'It is 2 a.m. for this user.', response: 'The non-urgent message is held until morning.' },
      { stage: 'Provider slows', happens: 'The email provider starts answering **429**.', response: 'Workers slow down and retry with backoff. Push is unaffected.' },
      { stage: 'A retry upstream', happens: 'The order service sends the same event again.', response: 'The key is already in the log, so nothing new is sent.' },
      { stage: 'A big campaign', happens: 'Marketing sends to 10 million people.', response: 'It goes to a separate low-priority queue, so password resets stay fast.' },
    ],
    moreTables: [
      {
        title: 'Rough estimate',
        columns: ['Quantity', 'Assumption', 'Result'],
        rows: [
          ['Normal load', '10 million users × 3 a day', 'About 350 a second'],
          ['One campaign', '10 million messages at 10,000/s', 'About 17 minutes'],
          ['Delivery log', '300 bytes × 30 million a day', 'About 9 GB a day'],
        ],
      },
    ],
  },
};
