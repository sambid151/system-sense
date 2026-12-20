import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const tracingLesson: RichLesson = {
  everyday: {
    scenario: [
      'A parcel arrives **four days late**.',
      'Every hub **scanned** its tracking number.',
      'Lined up, the scans show exactly **where it sat**.',
      'Without the shared number, each hub would say “we were quick”.',
    ],
    mapping: [
      ['A parcel', 'A request', 1],
      ['The tracking number', 'Trace ID', 2],
      ['A scan at each hub', 'Span', 3],
      ['A long wait at one hub', 'Slow span', 4],
      ['The tracking page', 'Trace waterfall', 5],
    ],
    why: 'One shared identifier turns separate records into one story.',
    differs: [
      'A parcel visits hubs one after another. A request can **branch** to many services at once.',
      'Recording every request is costly, so traces are usually **sampled**.',
      'Machines’ clocks differ slightly, which can skew the timeline.',
    ],
  },

  whatIsIt: [
    'A **trace** is the record of one request as it moves through services.',
    'It is made of **spans**: timed pieces of work.',
    'Each span has the trace ID, its own ID and its **parent’s** ID, so they form a tree.',
    'The ID travels between services in request headers: **context propagation**.',
  ],

  whyNeed: {
    before: ['Each service writes its own logs.', 'Nothing links them for one request.'],
    atScale: ['One click can touch dozens of services.', '“It is slow” gives no clue where.'],
    benefits: ['Shows **which hop** is slow or failing.', 'Reveals which services call which.', 'Exposes repeated or sequential calls.'],
  },

  steps: [
    { title: 'Start a trace', detail: 'The first service creates a trace ID as the request arrives.' },
    { title: 'Pass the ID on', detail: 'Every call to another service carries it in headers.' },
    { title: 'Record child spans', detail: 'Database queries and other work get their own timed spans.' },
    { title: 'Send spans to a collector', detail: 'In the background, so requests are not slowed.' },
    { title: 'View the waterfall', detail: 'The spans are assembled into a timeline that shows where the time went.' },
  ],

  architecture: {
    caption: 'Every service adds spans carrying the same trace ID. Pick a step number to highlight it.',
    height: 620,
    nodes: [
      n('cl', 90, 250, 'user', 'Client', { sub: 'checkout', size: 'sm' }),
      n('gw', 340, 250, 'network', 'Gateway', { sub: 'creates ID', tone: 'primary', size: 'sm' }),
      n('or', 600, 110, 'server', 'Orders', { sub: 'adds a span', tone: 'accent', size: 'sm' }),
      n('pr', 600, 390, 'server', 'Pricing', { sub: 'adds a span', tone: 'accent', size: 'sm' }),
      n('db', 880, 110, 'database', 'Database', { sub: 'slow query', tone: 'warn', size: 'sm' }),
      n('col', 880, 390, 'layers', 'Collector', { sub: 'builds tree', size: 'sm' }),
      n('eng', 600, 550, 'search', 'Engineer', { sub: 'reads it', size: 'sm' }),
    ],
    edges: [
      e('cl', 'gw', '1 · get', { step: 1, flow: true }),
      e('gw', 'or', '2 · + ID', { step: 2, flow: true, tone: 'primary' }),
      e('gw', 'pr', undefined, { step: 2, flow: true, tone: 'primary' }),
      e('or', 'db', '3 · query', { step: 3, flow: true, tone: 'warn' }),
      e('pr', 'col', '4 · spans', { step: 4, dashed: true, tone: 'accent' }),
      e('or', 'col', undefined, { step: 4, dashed: true, tone: 'accent' }),
      e('col', 'eng', '5 · view', { step: 5, flow: true, tone: 'primary' }),
    ],
  },

  components: [
    { name: 'Trace ID', role: 'Shared by every span of one request.' },
    { name: 'Span', role: 'One timed operation with a parent.' },
    { name: 'Context propagation', role: 'Passing the IDs between services.' },
    { name: 'Collector', role: 'Receives spans and stores them.' },
    { name: 'Sampler', role: 'Chooses which traces to keep.' },
  ],

  advantages: ['Pinpoints where latency comes from.', 'Explains failures across services.', 'Shows real dependencies.'],
  tradeoffPoints: [
    'Every service must be **instrumented**.',
    'One service that drops the ID **breaks** the tree.',
    'Storing everything is expensive.',
    'Sampling can miss the very request you wanted.',
  ],
  whenToUse: ['Requests cross several services.', 'You need to explain slow requests.', 'You are mapping an unfamiliar system.'],
  whenNot: ['A single small application, where logs suffice.', 'Counting overall rates: use metrics.', 'As a record that must be complete, such as an audit log.'],

  comparison: {
    columns: ['Signal', 'Answers', 'Shape', 'Cost'],
    rows: [
      ['Logs', 'What happened', 'Events', 'High volume'],
      ['Metrics', 'How much, how often', 'Numbers over time', 'Low'],
      ['Traces', 'Where the time went', 'Trees of spans', 'Usually sampled'],
    ],
  },

  example: { title: 'A slow checkout' },

  takeaways: [
    'Pass the trace ID everywhere.',
    'Look for **self-time**: a span is often long only because it waits.',
    'A staircase of spans means calls made one by one.',
    'Sample sensibly, keeping errors and slow requests.',
    'Traces complement logs and metrics.',
  ],

  related: [
    { slug: 'percentiles', why: 'Knowing which requests are slow.' },
    { slug: 'logging-and-metrics', why: 'The other two signals.' },
    { slug: 'slos-and-alerting', why: 'When to care.' },
    { slug: 'btrees', why: 'Why a query can be slow.' },
  ],

  tryThis: ['**Click** the span that is doing the slow work.', 'Notice parents are long only because children are.', 'Get **three** traces right in a row.'],
  comparisonTitle: 'Logs, metrics and traces',

  quizNotes: [
    { kind: 'Scenario', feedback: ['It only waits.', 'It only waits too.', 'Right: it has the self-time.', 'Nothing points there.'] },
    { kind: 'Multiple choice', feedback: ['Sharing a database is not needed.', 'Right: context propagation.', 'Timestamps are unreliable for this.', 'Ports are unrelated.'] },
    { kind: 'Multiple choice', feedback: ['It would drop most slow ones.', 'Right: decide after the outcome is known.', 'That keeps everything.', 'Users are not the filter.'] },
  ],
  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'A trace shows 50 short database queries, each starting when the previous one ends. What is the likely fix?',
      options: ['Fetch them in one query or run them in parallel', 'Buy a faster network card', 'Add more gateway servers', 'Increase the trace sampling rate'],
      answer: 0,
      explanation: 'Each query is quick, but their waits add up. This pattern is often called the N+1 problem.',
      feedback: ['Right: remove the round trips.', 'Each trip is already short; there are too many.', 'The gateway is only waiting.', 'Sampling changes what you see, not the speed.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Checkout is slow', happens: 'Users report **2 second** checkouts, and every team’s logs look fine.', response: 'Add tracing, so one ID links all their work.' },
      { stage: 'Read the waterfall', happens: 'Orders takes 600 ms, of which **560 ms** is one query.', response: 'The gateway and Orders are only waiting. Fix the query with an index.' },
      { stage: 'A staircase appears', happens: '**50 small queries** run one after another.', response: 'Fetch them together. No single query was slow.' },
      { stage: 'A gap in the tree', happens: 'One older service does not pass the ID on.', response: 'Its work appears as unexplained time. Fix propagation there first.' },
      { stage: 'The bill arrives', happens: '1,000 requests a second with 20 spans each is **20,000 spans a second**.', response: 'Keep all errors and slow requests, plus about 1% of the rest, decided after each request finishes.' },
    ],
    moreTables: [
      {
        title: 'When to decide what to keep',
        columns: ['Sampling', 'Decides', 'Strength', 'Weakness'],
        rows: [
          ['Head', 'At the start of a request', 'Cheap and simple', 'Cannot know it will fail or be slow'],
          ['Tail', 'After it has finished', 'Keeps the interesting ones', 'Must hold all spans until then'],
        ],
      },
    ],
    simNote: 'Each trace has exactly one slow database query. Real traces can have several causes, missing spans and clock differences.',
  },
};
