import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const bulkheadLesson: RichLesson = {
  everyday: {
    scenario: [
      'A ship’s hull is divided into **watertight compartments**.',
      'A leak floods **one** of them.',
      'The walls stop the water spreading to the rest.',
      'The ship stays afloat, with one section out of use.',
    ],
    mapping: [
      ['A leak', 'Slow or failing dependency', 1],
      ['The ship', 'Your service', 2],
      ['Compartment A', 'Checkout’s own pool', 3],
      ['Compartment B', 'Reports’ own pool', 4],
      ['Still afloat', 'Other features keep working', 5],
    ],
    why: 'Separating spaces limits how far damage can spread.',
    differs: [
      'A ship’s walls are fixed. Pool sizes are settings that need **measuring** and revisiting.',
      'Water only floods what it reaches. A slow call holds **threads and connections** that others need.',
      'An empty compartment costs nothing much. An **idle pool** is capacity you cannot lend out.',
    ],
  },

  whatIsIt: [
    'A **bulkhead** gives each dependency or feature its own **limited share** of resources.',
    'The resources may be threads, connections, memory or whole instances.',
    'When one share is used up, only that part waits or is refused.',
    'It limits damage; it does not repair the failing part.',
  ],

  whyNeed: {
    before: ['All requests share one pool of threads.', 'One slow dependency holds them one by one.'],
    atScale: ['A minor feature can take down checkout.', 'Services with many dependencies have many ways to stall.'],
    benefits: ['Failures stay **contained**.', 'Important work has **reserved** capacity.', 'The broken part is easy to identify.'],
  },

  steps: [
    { title: 'Requests arrive', detail: 'Checkout and reporting requests reach the same service.' },
    { title: 'Checkout uses its own pool', detail: 'It takes a thread from its reserved share and calls the payments database.' },
    { title: 'Reports use theirs', detail: 'They have a smaller limit of their own.' },
    { title: 'The report database stalls', detail: 'Report threads are held until that pool is full. Further reports are refused.' },
    { title: 'Checkout still replies', detail: 'Its threads were never available to reports.' },
  ],

  architecture: {
    caption: 'Two pools inside one service. The report database is the slow one. Pick a step number to highlight it.',
    height: 600,
    nodes: [
      n('req', 90, 300, 'users', 'Requests', { sub: 'mixed', size: 'sm' }),
      n('svc', 350, 300, 'server', 'Service', { sub: 'routes by type', tone: 'primary', size: 'sm' }),
      n('cp', 640, 130, 'layers', 'Checkout pool', { sub: '16 threads', tone: 'accent', size: 'sm' }),
      n('rp', 640, 470, 'layers', 'Reports pool', { sub: '4 threads', tone: 'warn', size: 'sm' }),
      n('pay', 900, 130, 'database', 'Payments DB', { sub: 'healthy', tone: 'accent', size: 'sm' }),
      n('rep', 900, 470, 'database', 'Report DB', { sub: 'very slow', tone: 'danger', size: 'sm' }),
    ],
    edges: [
      e('req', 'svc', '1 · mixed', { step: 1, flow: true }),
      e('svc', 'cp', '2 · checkout', { step: 2, flow: true, tone: 'accent' }),
      e('cp', 'pay', undefined, { step: 2, flow: true, tone: 'accent' }),
      e('svc', 'rp', '3 · report', { step: 3, flow: true, tone: 'warn' }),
      e('rp', 'rep', undefined, { step: 3, flow: true, tone: 'warn' }),
      e('rep', 'rp', '4 · stuck', { step: 4, dashed: true, tone: 'danger', bend: 110 }),
      e('svc', 'req', '5 · reply', { step: 5, dashed: true, tone: 'primary', bend: 120 }),
    ],
  },

  components: [
    { name: 'Pool limit', role: 'The most that may run at once for one purpose.' },
    { name: 'Queue limit', role: 'The most that may wait before being refused.' },
    { name: 'Timeout', role: 'Frees a thread that has waited too long.' },
    { name: 'Fallback', role: 'What to show when a pool is full.' },
    { name: 'Metrics per pool', role: 'Show which part is saturated.' },
  ],

  advantages: ['A slow dependency cannot take everything.', 'Critical work keeps its capacity.', 'Capacity per feature is predictable.'],
  tradeoffPoints: [
    'Spare room in one pool **cannot help** another.',
    'Sizes need measurement and upkeep.',
    'More configuration to understand.',
    'Separate instances isolate best and cost most.',
  ],
  whenToUse: ['One service calls several dependencies.', 'Some requests matter far more than others.', 'Several customers share a system and one must not starve the rest.'],
  whenNot: ['A service with a single dependency: a timeout may be enough.', 'Very low traffic where pools would sit empty.', 'As a replacement for timeouts.'],

  comparison: {
    columns: ['Level of isolation', 'Strength', 'Weakness'],
    rows: [
      ['Thread or concurrency limit', 'Cheap', 'Still one process and one memory'],
      ['Connection pool', 'Protects a database', 'Only that resource'],
      ['Separate instances', 'Strongest', 'Costly'],
    ],
  },

  example: { title: 'A slow report database' },

  takeaways: [
    'Do not let one thing take everything.',
    'Give critical work its own share.',
    'Combine with timeouts and circuit breakers.',
    'Size pools from measurements.',
    'Isolation trades some efficiency for safety.',
  ],

  related: [
    { slug: 'retries-and-circuit-breakers', why: 'Stop calling a sick service.' },
    { slug: 'load-shedding', why: 'Refusing work early.' },
    { slug: 'rate-limiting', why: 'Limits per caller.' },
    { slug: 'failover', why: 'When a part dies outright.' },
  ],

  tryThis: ['Share **one pool** while reports are slow.', 'Turn **separate pools** on.', 'Give reports **too many** threads and see what happens.'],
  comparisonTitle: 'Ways to isolate',

  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'Checkout handles 160 requests a second, each taking 50 ms. About how many threads does it need?',
      options: ['8', '1', '160', '3,200'],
      answer: 0,
      explanation: 'Work in progress is the arrival rate times the time each takes: 160 × 0.05 = 8.',
      feedback: ['Right: this is Little’s law.', 'One thread manages 20 a second at 50 ms each.', 'They do not all run for a whole second.', 'That multiplies by the wrong unit.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'A normal day', happens: '20 threads serve checkout (160 a second) and reports (40 a second), each taking 50 ms.', response: 'Checkout needs about 8 threads and reports about 2. Nobody notices the sharing.' },
      { stage: 'The report database slows', happens: 'Each report now takes **10 seconds**.', response: '40 a second would need 400 threads. A shared pool is full in under a second, and checkout stops.' },
      { stage: 'Add a bulkhead', happens: 'Reports are limited to **4** threads.', response: 'Checkout keeps 16, twice what it needs. Extra reports are refused at once.' },
      { stage: 'Show something useful', happens: 'Users ask for a report.', response: 'Return “try again later” or a cached copy instead of a spinner.' },
      { stage: 'Free the threads sooner', happens: 'Four threads are still stuck for 10 seconds each.', response: 'Add a short timeout and a circuit breaker so the service stops waiting on a database that is not answering.' },
    ],
    moreTables: [
      {
        title: 'Four protections and what each limits',
        columns: ['Protection', 'Limits', 'Helps when'],
        rows: [
          ['Timeout', 'How long one call may take', 'A call hangs'],
          ['Bulkhead', 'How many calls run at once', 'One dependency is hogging resources'],
          ['Circuit breaker', 'Whether to call at all', 'A dependency keeps failing'],
          ['Rate limit', 'How often a caller may ask', 'One client sends too much'],
        ],
      },
    ],
    simNote: 'It counts 20 threads only. There are no waiting queues, timeouts or breakers.',
  },
};
