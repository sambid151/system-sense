import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const percentilesLesson: RichLesson = {
  everyday: {
    scenario: [
      'Ten friends order, and are served **only when every plate is ready**.',
      'Most dishes take ten minutes.',
      'Now and then one is forgotten and takes forty, so the **whole table** waits.',
      'A second cook who starts a late dish again cuts the wait.',
    ],
    mapping: [
      ['The table’s order', 'A page request', 1],
      ['Ten dishes', 'Calls to ten backends', 2],
      ['A typical dish', 'Median (p50)', 3],
      ['The forgotten dish', 'Tail latency (p99)', 4],
      ['A second cook', 'Hedged request', 5],
    ],
    why: 'The table waits for its slowest item, just as a page waits for its slowest call.',
    differs: [
      'A second cook **doubles the work** for that dish, so only a few calls should be hedged.',
      'Cooking twice is harmless. A request must be **safe to run twice**.',
      'Slow kitchens are often slow for a **shared** reason, so the second attempt may be slow too.',
    ],
  },

  whatIsIt: [
    'A **percentile** says how fast a given share of requests were.',
    '**p50** (the median) is the time half of requests beat.',
    '**p99** is the time 99% of requests beat: the slowest 1% are worse.',
    'The **tail** is that slow end, which averages hide.',
  ],

  whyNeed: {
    before: ['Teams watch the **average** latency.', 'A few very slow requests barely move it.'],
    atScale: ['A page that calls many services meets a slow one **often**.', 'Your heaviest users make the most requests, so they meet the tail most.'],
    benefits: ['Shows what users actually **feel**.', 'Gives a clear target to improve.', 'Reveals problems an average hides.'],
  },

  steps: [
    { title: 'A page is requested', detail: 'One user action reaches an aggregating service.' },
    { title: 'Fan out', detail: 'It calls several backends in parallel.' },
    { title: 'One is slow', detail: 'The page cannot finish until the slowest needed call returns.' },
    { title: 'Hedge it', detail: 'After a delay, about the usual p95, send a copy to another replica and take whichever answers first.' },
    { title: 'Record the latency', detail: 'Count it in a histogram, which percentiles are later read from.' },
    { title: 'Reply', detail: 'The page is returned to the user.' },
  ],

  architecture: {
    caption: 'One page fans out to three services; the third is having a slow moment. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('user', 90, 280, 'user', 'User', { sub: 'loads a page', size: 'sm' }),
      n('agg', 350, 280, 'server', 'Aggregator', { sub: 'fans out', tone: 'primary', size: 'sm' }),
      n('hist', 350, 80, 'gauge', 'Histogram', { sub: 'p50 p95 p99', size: 'sm' }),
      n('a', 640, 90, 'server', 'Service A', { sub: 'fast', tone: 'accent', size: 'sm' }),
      n('b', 640, 250, 'server', 'Service B', { sub: 'fast', tone: 'accent', size: 'sm' }),
      n('c', 640, 460, 'server', 'Service C', { sub: 'slow today', tone: 'danger', size: 'sm' }),
      n('c2', 900, 460, 'server', 'C replica', { sub: 'backup', size: 'sm' }),
    ],
    edges: [
      e('user', 'agg', '1 · get', { step: 1, flow: true }),
      e('agg', 'a', undefined, { step: 2, flow: true, tone: 'accent' }),
      e('agg', 'b', '2 · call', { step: 2, flow: true, tone: 'accent' }),
      e('agg', 'c', undefined, { step: 2, flow: true }),
      e('c', 'agg', '3 · slow', { step: 3, dashed: true, tone: 'danger', bend: -80 }),
      e('agg', 'c2', '4 · hedge', { step: 4, flow: true, tone: 'warn' }),
      e('agg', 'hist', '5 · record', { step: 5, dashed: true, tone: 'primary' }),
      e('agg', 'user', '6 · reply', { step: 6, dashed: true, tone: 'primary', bend: -120 }),
    ],
  },

  components: [
    { name: 'Histogram', role: 'Counts requests in latency buckets.' },
    { name: 'Percentile', role: 'Read from the histogram.' },
    { name: 'Timeout', role: 'Caps how long to wait.' },
    { name: 'Hedge', role: 'A backup request after a delay.' },
    { name: 'Fallback', role: 'A partial answer when something is slow.' },
  ],

  advantages: ['An honest view of performance.', 'Shows where to optimise.', 'Works as a basis for service objectives.'],
  tradeoffPoints: [
    'Percentiles **cannot be averaged** across servers or minutes.',
    'Histograms need sensibly chosen buckets.',
    'A p99 from a handful of requests means little.',
    'Hedging adds load, and can make an overload worse.',
  ],
  whenToUse: ['User-facing latency.', 'Services that fan out to many others.', 'Setting and checking latency targets.'],
  whenNot: ['Very low traffic: look at individual requests.', 'Hedging writes that are not safe to repeat.', 'Hedging when the backends are already overloaded.'],

  comparison: {
    columns: ['Measure', 'Tells you', 'Hides', 'Use for'],
    rows: [
      ['Average', 'Total time shared out', 'The tail', 'Capacity trends'],
      ['p50', 'A typical request', 'The slow half', 'Everyday feel'],
      ['p99', 'Where the worst 1% begins', 'How bad the very worst are', 'Targets'],
      ['Maximum', 'The single worst', 'How often it happens', 'Debugging'],
    ],
  },

  example: { title: 'A slow product page' },

  takeaways: [
    'Report percentiles, not just averages.',
    'Fan-out turns rare slowness into common slowness.',
    'Never average percentiles.',
    'Hedge sparingly, and only safe requests.',
    'Fix causes before adding backups.',
  ],

  related: [
    { slug: 'distributed-tracing', why: 'Finding which call was slow.' },
    { slug: 'slos-and-alerting', why: 'Turning numbers into targets.' },
    { slug: 'load-balancing', why: 'Uneven queues create tails.' },
    { slug: 'retries-and-circuit-breakers', why: 'What to do when it never answers.' },
  ],

  tryThis: ['Raise the **fan-out** with 2% slow calls.', 'Compare **p99** with the average.', 'Turn on **hedged requests**.'],
  comparisonTitle: 'Which number to read',

  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['That is one call, not ten.', 'Right: about 9.6%.', 'Too high.', 'Too low.'] },
    { kind: 'Multiple choice', feedback: ['Averaging is wrong.', 'You cannot take the max either.', 'Right: the histograms are needed.', 'Not the minimum.'] },
    { kind: 'Scenario', feedback: ['That doubles all load.', 'Right: only the slow few get a copy.', 'Too late to help.', 'Reads are the safest case.'] },
  ],
  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'A page calls 20 services, and each is slow 1% of the time, independently. About what share of pages hit a slow call?',
      options: ['18%', '1%', '20%', '0.05%'],
      answer: 0,
      explanation: 'The chance that all 20 are fast is 0.99 to the power 20, about 0.82, so about 18% are not.',
      feedback: ['Right: rare per call, common per page.', 'That is one call.', 'Close, but the chances do not simply add.', 'That divides instead of combining.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'The dashboard looks fine', happens: 'A product page has an **average** of 80 ms, yet users complain.', response: 'Look at percentiles. The **p99** is over a second.' },
      { stage: 'Count the calls', happens: 'The page calls **20 services**, each slow 1% of the time.', response: 'About **18% of pages** meet at least one slow call.' },
      { stage: 'Hedge the worst two', happens: 'Two services cause most of the tail.', response: 'Send a second request if the first passes its p95. That adds only about **5% more calls** to them.' },
      { stage: 'Do not wait for extras', happens: 'Recommendations are slow today.', response: 'Give them a short time limit and show the page **without** them.' },
      { stage: 'Combine many servers', happens: 'Someone averages the p99 of 30 servers.', response: 'That number means nothing. **Merge the histograms**, then read the percentile.' },
    ],
    moreTables: [
      {
        title: 'Ways to shorten the tail',
        columns: ['Technique', 'Helps by', 'Costs'],
        rows: [
          ['Timeout with fallback', 'Not waiting for the slowest', 'A partial answer'],
          ['Hedged request', 'Racing a second copy', 'Extra load'],
          ['Less fan-out', 'Fewer chances to be slow', 'Redesign'],
          ['Caching', 'Skipping the call', 'Staleness'],
        ],
      },
    ],
    simNote: 'It hedges after a fixed 50 ms, which here copies about one call in four. A real system would wait until about its p95, and the extra load is not modelled.',
  },
};
