import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const pubSubLesson: RichLesson = {
  everyday: {
    scenario: [
      'A newspaper is written and printed **once**.',
      'A distribution office delivers **a copy to every subscriber**.',
      'The editor does not know who reads it, and need not.',
      'A new household subscribes, and nothing changes at the printing press.',
    ],
    mapping: [
      ['The publisher', 'Producer', 1],
      ['The distribution office', 'Topic / broker', 2],
      ['One reader', 'Email service', 3],
      ['Another reader', 'Analytics service', 4],
      ['A new subscription', 'New subscriber', 5],
    ],
    why: 'The sender announces once, and whoever cares receives it, without either knowing the other.',
    differs: [
      'A newspaper missed is gone. A **durable subscription** keeps events until the subscriber reads them.',
      'The same event can be **delivered twice**, so subscribers must cope.',
      'Changing the layout of a paper is harmless. Changing an event’s fields can **break** every subscriber.',
    ],
  },

  whatIsIt: [
    '**Publish/subscribe** sends each event to **every** subscription of a topic.',
    'The publisher sends once and does not know who is listening.',
    'Each subscriber has its **own** position or buffer, so a slow one does not hold up others.',
    'A **work queue** is different: each message goes to just one worker.',
  ],

  whyNeed: {
    before: ['The order service calls email, then analytics, then the warehouse.', 'It is as slow as all of them added together, and fails if any one fails.'],
    atScale: ['Every new interested team means changing and redeploying the producer.', 'One event may matter to many services.'],
    benefits: ['Producer and consumers are **decoupled**.', 'New consumers are added **without touching** the producer.', 'A consumer that is down **catches up** later.'],
  },

  steps: [
    { title: 'Publish an event', detail: 'The order service sends “OrderPlaced” once, to a topic.' },
    { title: 'The broker stores and confirms', detail: 'The event is kept, and the producer gets its reply and moves on.' },
    { title: 'Each subscription gets a copy', detail: 'Email and analytics receive the same event independently.' },
    { title: 'Each acknowledges at its own pace', detail: 'An acknowledgement moves only that subscription forward.' },
    { title: 'Add a subscriber', detail: 'A loyalty service subscribes. The order service does not change.' },
  ],

  architecture: {
    caption: 'One publish, several independent copies. Pick a step number to highlight it.',
    height: 600,
    nodes: [
      n('orders', 90, 300, 'server', 'Order service', { sub: 'publishes', size: 'sm' }),
      n('topic', 390, 300, 'layers', 'Topic', { sub: 'OrderPlaced', tone: 'primary', size: 'sm' }),
      n('email', 720, 90, 'mail', 'Email', { sub: 'subscriber', tone: 'accent', size: 'sm' }),
      n('stats', 720, 300, 'gauge', 'Analytics', { sub: 'subscriber', tone: 'accent', size: 'sm' }),
      n('loyalty', 720, 510, 'users', 'Loyalty', { sub: 'added later', tone: 'warn', size: 'sm' }),
    ],
    edges: [
      e('orders', 'topic', '1 · publish', { step: 1, flow: true }),
      e('topic', 'orders', '2 · stored', { step: 2, dashed: true, tone: 'primary', bend: 110 }),
      e('topic', 'email', '3 · copy', { step: 3, flow: true, tone: 'accent' }),
      e('topic', 'stats', undefined, { step: 3, flow: true, tone: 'accent' }),
      e('email', 'topic', '4 · ack', { step: 4, dashed: true, tone: 'accent', bend: 90 }),
      e('stats', 'topic', undefined, { step: 4, dashed: true, tone: 'accent', bend: 60 }),
      e('topic', 'loyalty', '5 · new sub', { step: 5, flow: true, tone: 'warn' }),
    ],
  },

  components: [
    { name: 'Topic', role: 'A named channel events are published to.' },
    { name: 'Subscription', role: 'One consumer’s own feed of that topic.' },
    { name: 'Broker', role: 'Stores events and delivers them.' },
    { name: 'Acknowledgement', role: 'Marks an event as handled by one subscriber.' },
    { name: 'Event schema', role: 'The agreed shape of the message.' },
  ],

  advantages: ['Services stay independent.', 'Fan-out is built in.', 'Spikes are absorbed by each subscription’s backlog.'],
  tradeoffPoints: [
    'It is harder to see **who reacts** to an event.',
    'The producer gets **no result** from consumers.',
    'A schema change can affect **many** services.',
    'Every subscriber adds storage and delivery work.',
    'Duplicates and ordering still need thought.',
  ],
  whenToUse: ['Several services care about the same event.', 'You expect new consumers later.', 'The producer should not wait for them.'],
  whenNot: ['You need an answer now: call the service.', 'Exactly one worker should do each task: use a work queue.', 'There is one producer and one consumer and it will stay that way.'],

  comparison: {
    columns: ['Shape', 'Who receives a message', 'Use'],
    rows: [
      ['Work queue', 'One worker', 'Sharing out tasks'],
      ['Publish / subscribe', 'Every subscriber', 'Announcing events'],
      ['Request / reply', 'One service, which answers', 'Queries'],
    ],
  },

  example: { title: 'An order is placed' },

  takeaways: [
    'One publish, many receivers.',
    'The producer does not know the consumers.',
    'Each subscriber keeps its own progress.',
    'Treat events as a contract.',
    'Make subscribers safe to run twice.',
  ],

  related: [
    { slug: 'queues-as-buffers', why: 'One worker per message.' },
    { slug: 'partitioned-logs', why: 'Replayable publish/subscribe.' },
    { slug: 'idempotency-and-outbox', why: 'Publishing reliably.' },
    { slug: 'delivery-guarantees', why: 'Why repeats happen.' },
  ],

  tryThis: [],
  comparisonTitle: 'Messaging shapes',

  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'A new subscriber joins a topic that does not retain old events. What does it receive?',
      options: ['Only events published after it subscribed', 'Every event ever published', 'A copy of another subscriber’s backlog', 'Nothing, ever'],
      answer: 0,
      explanation: 'History is available only if the broker keeps it, as a partitioned log does. Otherwise a new subscription starts from now.',
      feedback: ['Right: plan a backfill if it needs the past.', 'That requires the events to be retained.', 'Subscriptions are independent.', 'It receives new events normally.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Direct calls', happens: 'Placing an order calls email (200 ms), the warehouse (300 ms) and analytics (100 ms) in turn.', response: 'The shopper waits **600 ms**, and one broken service breaks checkout.' },
      { stage: 'Publish instead', happens: 'The order service publishes one “OrderPlaced” event.', response: 'It replies in a few milliseconds. Each service subscribes and does its part.' },
      { stage: 'Analytics is down for an hour', happens: 'At 50 orders a second, **180,000** events wait in its subscription.', response: 'Orders are unaffected. With a durable subscription it catches up afterwards.' },
      { stage: 'A loyalty scheme launches', happens: 'A new team wants order events.', response: 'They subscribe. No change to the order service, though past orders need a separate backfill.' },
      { stage: 'The event must change', happens: 'Orders now have several addresses.', response: '**Add** a field rather than renaming one, so existing subscribers keep working.' },
    ],
    moreTables: [
      {
        title: 'Does the broker keep events for you?',
        columns: ['Kind', 'If a subscriber is offline', 'Fits'],
        rows: [
          ['Fire and forget', 'It misses them', 'Live notifications where only now matters'],
          ['Durable subscription', 'Its backlog waits', 'Work that must happen'],
          ['Retained log', 'It reads on from its old position, and can replay', 'Event streams and rebuilding data'],
        ],
      },
    ],
  },
};
