import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const loggingLesson: RichLesson = {
  everyday: {
    scenario: [
      'A car’s **dashboard** shows speed and fuel at a glance.',
      'A **warning light** tells you something needs attention.',
      'The **service diary** records every repair in detail.',
      'The light tells you to look; the diary helps you find out why.',
    ],
    mapping: [
      ['The car', 'Your service', 1],
      ['Sensors', 'Collector', 2],
      ['Dashboard gauges', 'Metrics', 3],
      ['Service diary', 'Logs', 4],
      ['Warning light', 'Alert', 5],
    ],
    why: 'A few numbers are quick to watch; detailed records explain what the numbers cannot.',
    differs: [
      'A car has a handful of gauges. A system can have **millions** of metric series.',
      'A diary is filled in by hand. Services write **thousands of lines a second**.',
      'A diary is private. Logs can leak **passwords and personal data** if careless.',
    ],
  },

  whatIsIt: [
    'A **log** is a timestamped record of one event.',
    'A **metric** is a number measured over time, such as requests per second.',
    '**Structured logs** use named fields, so they can be searched and filtered.',
    '**Monitoring** watches these and alerts when something is wrong.',
  ],

  whyNeed: {
    before: ['You log in to a server and read a file after a complaint.', 'You learn of problems from users.'],
    atScale: ['Many servers and short-lived containers make reading files impossible.', 'Nobody can watch millions of lines.'],
    benefits: ['**Notice** problems early with metrics.', '**Explain** them with logs.', 'Keep history for comparison.'],
  },

  steps: [
    { title: 'Emit', detail: 'The code counts requests and writes structured logs with a request ID.' },
    { title: 'Store numbers as metrics', detail: 'Small, cheap to keep and quick to graph.' },
    { title: 'Store events as logs', detail: 'Searchable by their fields.' },
    { title: 'Evaluate alert rules', detail: 'When a symptom crosses a limit, for example the error rate.' },
    { title: 'Page a person', detail: 'With a link to the dashboard.' },
    { title: 'Investigate', detail: 'Find the failing requests and search the logs by their ID.' },
  ],

  architecture: {
    caption: 'Metrics raise the alarm; logs explain it. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('svc', 90, 280, 'server', 'Services', { sub: 'emit data', size: 'sm' }),
      n('col', 350, 280, 'activity', 'Collector', { sub: 'ships it', tone: 'primary', size: 'sm' }),
      n('met', 630, 90, 'gauge', 'Metrics store', { sub: 'time series', tone: 'accent', size: 'sm' }),
      n('log', 630, 470, 'file', 'Log store', { sub: 'searchable', tone: 'accent', size: 'sm' }),
      n('al', 890, 90, 'bell', 'Alert rules', { sub: 'on symptoms', tone: 'warn', size: 'sm' }),
      n('eng', 890, 280, 'user', 'Engineer', { sub: 'on call', size: 'sm' }),
    ],
    edges: [
      e('svc', 'col', '1 · emit', { step: 1, flow: true }),
      e('col', 'met', '2 · numbers', { step: 2, flow: true, tone: 'accent' }),
      e('col', 'log', '3 · events', { step: 3, flow: true, tone: 'accent' }),
      e('met', 'al', '4 · check', { step: 4, flow: true, tone: 'warn' }),
      e('al', 'eng', '5 · page', { step: 5, flow: true, tone: 'danger' }),
      e('eng', 'log', '6 · search', { step: 6, dashed: true, tone: 'primary' }),
    ],
  },

  components: [
    { name: 'Counter, gauge, histogram', role: 'The common kinds of metric.' },
    { name: 'Structured log', role: 'An event with named fields.' },
    { name: 'Request ID', role: 'Links the lines belonging to one request.' },
    { name: 'Retention', role: 'How long data is kept.' },
    { name: 'Alert rule', role: 'The condition that pages someone.' },
  ],

  advantages: ['Metrics are cheap and fast to query.', 'Logs give full detail.', 'Together they shorten investigations.'],
  tradeoffPoints: [
    'Log volume costs real money.',
    'Too many metric **labels** explode storage.',
    'Noisy alerts get ignored.',
    'Sensitive data can leak into logs.',
  ],
  whenToUse: ['Every production service.', 'Metrics for trends and alerts.', 'Logs for the details of individual events.'],
  whenNot: ['Never log passwords, tokens or card numbers.', 'Do not put unbounded values, such as user IDs, in metric labels.', 'Do not log every line of a hot loop.'],

  comparison: {
    columns: ['Signal', 'Strength', 'Weakness'],
    rows: [
      ['Metrics', 'Trends and alerts', 'Little detail'],
      ['Logs', 'Full context', 'Expensive at volume'],
      ['Traces', 'The path of a request', 'Usually sampled'],
    ],
  },

  example: { title: 'Errors after a release' },

  takeaways: [
    'Metrics to notice, logs to explain.',
    'Alert on symptoms users feel.',
    'Log with structure and request IDs.',
    'Keep metric labels bounded.',
    'Never log secrets.',
  ],

  related: [
    { slug: 'distributed-tracing', why: 'The third signal.' },
    { slug: 'slos-and-alerting', why: 'What to alert on.' },
    { slug: 'percentiles', why: 'Reading latency honestly.' },
    { slug: 'write-ahead-log', why: 'A different kind of log.' },
  ],

  tryThis: [],
  comparisonTitle: 'Three signals',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'Which alert is most worth waking someone for?',
      options: ['The share of failed checkouts has risen sharply', 'One server’s CPU reached 80%', 'A single error line appeared in a log', 'Disk usage rose by 1%'],
      answer: 0,
      explanation: 'Alert on what users feel. Causes such as CPU are for dashboards and investigation.',
      feedback: ['Right: a symptom users notice.', 'High CPU may be perfectly fine.', 'Single errors happen all the time.', 'Not urgent by itself.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'A quiet day', happens: 'Dashboards show request rate, errors, latency and how full things are.', response: 'Nothing to do. This picture of “normal” is what makes changes obvious.' },
      { stage: 'Errors jump', happens: 'Failed requests rise from 0.1% to **5%** after a release.', response: 'The alert pages the person on call.' },
      { stage: 'Find the cause', happens: 'The metric says **that** it fails, not why.', response: 'Search the logs for failed request IDs and find a missing-value error.' },
      { stage: 'Fix it', happens: 'The error began with the release.', response: 'Roll back, then watch the error rate fall.' },
      { stage: 'The bill', happens: '1,000 requests a second with 2 KB of logs each is about **170 GB a day**.', response: 'Keep errors, sample routine lines and shorten retention.' },
    ],
    moreTables: [
      {
        title: 'Four signals worth watching for any service',
        columns: ['Signal', 'Question', 'Example'],
        rows: [
          ['Latency', 'How long do requests take?', 'p99 response time'],
          ['Traffic', 'How much is being asked?', 'Requests per second'],
          ['Errors', 'How many fail?', 'Share of 5xx responses'],
          ['Saturation', 'How full is it?', 'Queue depth, memory use'],
        ],
      },
    ],
  },
};
