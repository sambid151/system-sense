import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const autoscalingLesson: RichLesson = {
  everyday: {
    scenario: [
      'On a sale day a shop **opens more billing counters** as the queues grow.',
      'A new cashier needs a few minutes to **set up** before serving anyone.',
      'Open counters too late and customers walk out.',
      'Leave them all open on a quiet day and you pay people to stand around.',
    ],
    mapping: [
      ['The length of the queue', 'Metric', 1],
      ['The shop manager', 'Autoscaler', 2],
      ['Opening a counter', 'Scale out', 3],
      ['A cashier setting up', 'Boot time', 4],
      ['An idle counter', 'Scale in', 5],
    ],
    why: 'It shows the balance between waiting and cost, with a delay between deciding and helping.',
    differs: [
      'A manager can see a bus arriving. An autoscaler usually reacts **after** the load has risen.',
      'A spike can be faster than any new server can start.',
      'Counters are independent. Extra servers may all lean on **one database** that does not scale with them.',
    ],
  },

  whatIsIt: [
    '**Autoscaling** adds and removes instances automatically as demand changes.',
    'It follows a **metric**, such as CPU, requests per instance or queue depth.',
    'A **minimum** and **maximum** keep it within safe and affordable bounds.',
    'New instances help only after they have **booted and passed health checks**.',
  ],

  whyNeed: {
    before: ['A fixed number of servers, sized for the busiest hour.', 'Most of them idle most of the day.'],
    atScale: ['Demand can change many times over between night and day.', 'Nobody wants to be woken to add servers.'],
    benefits: ['Cost **follows demand**.', 'Growth is handled without a person.', 'Failed instances are **replaced**.'],
  },

  steps: [
    { title: 'Measure', detail: 'Requests flow to the running servers, which report their load.' },
    { title: 'Compare with the target', detail: 'The autoscaler works out how many instances would bring each one near the target.' },
    { title: 'Launch', detail: 'It starts new instances from a template, up to the maximum. They cannot help yet.' },
    { title: 'Join after a health check', detail: 'Once ready, an instance is added to the load balancer and takes traffic.' },
    { title: 'Scale in', detail: 'When load falls, stop sending new requests to an instance, let current ones finish, then remove it. A cooldown stops it flapping.' },
  ],

  architecture: {
    caption: 'A control loop: measure, decide, change, and measure again. Pick a step number to highlight it.',
    height: 520,
    nodes: [
      n('users', 90, 420, 'users', 'Users', { sub: 'demand varies', size: 'sm' }),
      n('lb', 340, 420, 'scale', 'Load balancer', { sub: 'ready only', tone: 'primary', size: 'sm' }),
      n('run', 640, 420, 'server', 'Running', { sub: 'serving now', tone: 'accent', size: 'sm' }),
      n('met', 900, 250, 'gauge', 'Metrics', { sub: 'load each', size: 'sm' }),
      n('as', 640, 90, 'activity', 'Autoscaler', { sub: 'target 60%', tone: 'primary', size: 'sm' }),
      n('boot', 340, 180, 'timer', 'Booting', { sub: 'not ready yet', tone: 'warn', size: 'sm' }),
    ],
    edges: [
      e('users', 'lb', undefined, { step: 1, flow: true }),
      e('lb', 'run', undefined, { step: 1, flow: true, tone: 'accent' }),
      e('run', 'met', '1 · measure', { step: 1, flow: true }),
      e('met', 'as', '2 · compare', { step: 2, flow: true, tone: 'primary' }),
      e('as', 'boot', '3 · launch', { step: 3, flow: true, tone: 'warn' }),
      e('boot', 'lb', '4 · join', { step: 4, dashed: true, tone: 'accent' }),
      e('as', 'run', '5 · drain', { step: 5, dashed: true, tone: 'danger' }),
    ],
  },

  components: [
    { name: 'Scaling policy', role: 'The metric, the target and the limits.' },
    { name: 'Instance template', role: 'Exactly what to start.' },
    { name: 'Health check', role: 'Admits only ready instances.' },
    { name: 'Cooldown', role: 'A pause so changes can take effect before the next one.' },
    { name: 'Connection draining', role: 'Lets current requests finish before removal.' },
  ],

  advantages: ['You pay for roughly what you use.', 'Handles daily and seasonal swings.', 'Replaces instances that fail.'],
  tradeoffPoints: [
    'Boot time means capacity **lags** a sudden spike.',
    'Poor settings cause **flapping**: adding and removing over and over.',
    'Downstream systems, especially databases, may **not** scale with it.',
    'A runaway bug or attack can scale you to the maximum and cost real money.',
  ],
  whenToUse: ['Stateless services with changing load.', 'Queue workers, scaled on backlog.', 'Predictable daily peaks, combined with a schedule.'],
  whenNot: ['Load that is steady all day.', 'Services holding state that cannot be moved.', 'Spikes far faster than instances can start: keep spare capacity instead.'],

  comparison: {
    columns: ['Trigger', 'Strength', 'Weakness'],
    rows: [
      ['Target metric', 'Simple and adaptive', 'Reacts after load rises'],
      ['Schedule', 'Ready before known peaks', 'Misses surprises'],
      ['Predictive', 'Acts early', 'Needs good history'],
    ],
  },

  example: { title: 'A ticket sale' },

  takeaways: [
    'Scaling is a control loop with a delay.',
    'Keep headroom to cover that delay.',
    'Set a minimum, a maximum and a cooldown.',
    'Schedule for peaks you know about.',
    'Check what the extra servers will put load on.',
  ],

  related: [
    { slug: 'vertical-vs-horizontal', why: 'What is being scaled.' },
    { slug: 'stateless-services', why: 'Why instances are disposable.' },
    { slug: 'load-shedding', why: 'Surviving while new ones boot.' },
    { slug: 'load-balancing', why: 'Where new instances join.' },
  ],

  tryThis: ['Run the defaults and read **dropped requests**.', 'Lower the **target** to keep headroom.', 'Raise the **minimum** and watch cost.'],
  comparisonTitle: 'Scaling triggers',

  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'Each instance serves 100 requests per second. Traffic jumps from 200 to 600, four instances are running and new ones take 3 minutes. What happens?',
      options: ['About 200 requests a second go unserved until the new ones are ready', 'Nothing, the autoscaler reacts instantly', 'The four instances each serve 150', 'The load balancer creates capacity'],
      answer: 0,
      explanation: 'Four instances can serve 400 a second. The rest must wait, be shed or fail until the new instances join.',
      feedback: ['Right: the gap lasts as long as the boot time.', 'Deciding is quick; starting is not.', 'Each tops out at 100.', 'A balancer only spreads what exists.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'A normal day', happens: '**200 requests a second**, and each instance serves up to 100. The target is 60% busy.', response: 'Keep a minimum of **four**, about 50% busy, so one can fail without trouble.' },
      { stage: 'A sale at 10:00', happens: 'Traffic is expected to reach 1,000 a second within a minute.', response: 'A **schedule** raises the minimum to 15 at 09:50, about 67% busy at peak, so capacity is ready first.' },
      { stage: 'A surprise spike', happens: 'A post goes viral: 200 jumps to 600, and new instances take 3 minutes.', response: 'Four can serve 400, so about **200 a second** must be shed or queued until the others join. Scaling alone cannot cover this.' },
      { stage: 'The rush ends', happens: 'Load falls back.', response: 'Remove instances gradually, draining each, with a longer wait for scaling in than for scaling out.' },
      { stage: 'The database complains', happens: '15 instances each open 20 connections: **300 in total**, more than it allows.', response: 'Use a connection pooler, or set the maximum by what the database can bear.' },
    ],
    moreTables: [
      {
        title: 'Which metric to scale on',
        columns: ['Metric', 'Good for', 'Watch out for'],
        rows: [
          ['CPU', 'Compute-heavy services', 'Misleading when the work is mostly waiting'],
          ['Requests per instance', 'Web and API servers', 'Requests of very different cost'],
          ['Queue depth or age', 'Background workers', 'Scale on how long work waits, not only how much'],
          ['Latency', 'What users actually feel', 'Can rise because a dependency is slow'],
        ],
      },
    ],
    simNote: 'It works in one-minute steps and removes instances at once, with no cooldown, draining or health checks. No database sits behind it.',
  },
};
