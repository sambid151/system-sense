import type { ConceptBase } from '../../types';

export const observabilityConcepts: ConceptBase[] = [
  {
    slug: 'percentiles',
    moduleSlug: 'observability',
    title: 'Percentiles and tail latency',
    level: 'Beginner',
    minutes: 12,
    summary: 'Averages hide the slow requests users remember. Measure p50, p95 and p99, and remember that fan-out makes the tail everyone’s problem.',
    analogy: {
      title: 'A group dinner order',
      story:
        'Ten friends order at a restaurant, and the table is served only when every plate is ready. Most dishes take ten minutes, but now and then the kitchen forgets one and it takes forty. The average dish time still looks like eleven minutes, yet with ten dishes the table often waits forty. Asking a second cook to start any dish that is running late fixes the waits without speeding up the kitchen.',
      mapping: [
        ['Each dish', 'One backend call'],
        ['Table served when the last plate arrives', 'Page waits for its slowest dependency'],
        ['Ten dishes per table', 'Fan-out of 10'],
        ['The occasional forgotten dish', 'Tail latency (p99)'],
        ['A second cook starting a late dish', 'Hedged requests'],
      ],
      breaksDown:
        'A second cook doubles the kitchen’s work for that dish. Hedged requests are cheap only because they are sent for a small share of calls, after a delay.',
    },
    keyPoints: [
      'Report p50, p95 and p99, never only the average.',
      'Fan-out makes rare slow calls common at the page level.',
      'Hedged requests trade a little extra load for a much shorter tail.',
      'You cannot average percentiles across servers; aggregate histograms instead.',
    ],
    tradeoffs: [
      { option: 'Hedged requests', pros: 'Big p99 improvements.', cons: 'A few percent extra load; only safe for idempotent reads.' },
      { option: 'Tight timeouts with fallbacks', pros: 'Bounded latency.', cons: 'Degraded or partial results.' },
      { option: 'Reducing fan-out', pros: 'Fewer chances to be slow.', cons: 'May need data duplication or precomputation.' },
    ],
    realWorld: ['Google’s “The Tail at Scale” paper introduced hedged and tied requests.', 'Prometheus histograms and HdrHistogram record latency distributions.'],
    simId: 'percentiles',
    quiz: [
      {
        question: 'Each of 10 backend calls is slow 1% of the time. Roughly what share of pages hit at least one slow call?',
        options: ['1%', 'About 10%', 'About 50%', '0.1%'],
        answer: 1,
        explanation: '1 − 0.99¹⁰ ≈ 9.6%. The page is about ten times more likely to be slow than any single call.',
      },
      {
        question: 'Server A reports p99 = 100 ms and server B reports p99 = 300 ms. What is the combined p99?',
        options: ['200 ms', '300 ms', 'It cannot be computed from these two numbers alone', '100 ms'],
        answer: 2,
        explanation: 'Percentiles cannot be averaged. You need the underlying histograms (and traffic share) to compute the combined value.',
      },
      {
        question: 'When should a hedged request be sent?',
        options: ['Always, at the same time as the first request', 'After the first request has taken longer than a typical response, for example its p95', 'Only after a timeout error', 'Never for reads'],
        answer: 1,
        explanation: 'Waiting until about the p95 means only around 5% of calls get a copy, so extra load stays small.',
      },
    ],
  },
  {
    slug: 'distributed-tracing',
    moduleSlug: 'observability',
    title: 'Distributed tracing',
    level: 'Intermediate',
    minutes: 10,
    summary: 'Follow one request through every service it touches, so you can see where its time actually went.',
    analogy: {
      title: 'Tracking a parcel through a courier network',
      story:
        'Your parcel took six days instead of two. The tracking page shows each scan: picked up, sorting hub, regional hub, van, delivered. Every hop has a timestamp, so you can see it sat at the regional hub for four days. Without the tracking number, every hub would say “we were quick”.',
      mapping: [
        ['Tracking number', 'Trace ID passed along with the request'],
        ['Each scan at a hub', 'A span (named, timed unit of work)'],
        ['“Received from” on each scan', 'Parent span ID'],
        ['Four days stuck at one hub', 'The span with the most self-time'],
        ['Tracking page timeline', 'Trace waterfall view'],
      ],
      breaksDown:
        'A parcel only goes one place at a time. A request can fan out to many services at once, so a trace is a tree, and the slow branch is the one the parent was waiting on.',
    },
    keyPoints: [
      'Propagate one trace ID through every hop, including queues.',
      'Look for the deepest span with high self-time on the critical path.',
      'Parallel children overlap; sequential children add up.',
      'Tail-based sampling keeps the interesting (slow, failed) traces.',
    ],
    tradeoffs: [
      { option: 'Head sampling', pros: 'Cheap and simple.', cons: 'May miss the rare slow request.' },
      { option: 'Tail sampling', pros: 'Keeps slow and error traces.', cons: 'Buffers every span until the decision; more infrastructure.' },
      { option: 'Auto-instrumentation', pros: 'Coverage with little code.', cons: 'Generic spans; business steps may still need manual spans.' },
    ],
    realWorld: ['OpenTelemetry is the standard for producing traces.', 'Jaeger, Zipkin, Grafana Tempo and Honeycomb store and visualise them.'],
    simId: 'tracing',
    quiz: [
      {
        question: 'The gateway span takes 600 ms. Its child “orders” takes 580 ms, whose child “db query” takes 560 ms. Where is the problem?',
        options: ['Gateway', 'Orders service', 'The database query', 'The network'],
        answer: 2,
        explanation: 'Each parent is long only because its child is. The database query has the self-time, so it is the root cause.',
      },
      {
        question: 'How do services know they belong to the same trace?',
        options: ['They share a database', 'A trace ID is passed along in request headers', 'By matching timestamps', 'They use the same port'],
        answer: 1,
        explanation: 'Context propagation (for example the W3C traceparent header) carries the trace ID and parent span ID on every call.',
      },
      {
        question: 'You only care about slow and failed requests. Which sampling fits?',
        options: ['Head sampling at 1%', 'Tail-based sampling', 'No sampling', 'Sampling by user ID'],
        answer: 1,
        explanation: 'Tail sampling decides after the request completes, so it can keep exactly the slow and failed traces.',
      },
    ],
  },
  {
    slug: 'slos-and-alerting',
    moduleSlug: 'observability',
    title: 'SLOs, error budgets and alerting',
    level: 'Intermediate',
    minutes: 14,
    summary: 'Set a reliability target, treat the allowed failures as a budget, and page people only when the budget is burning fast.',
    analogy: {
      title: 'A monthly mobile data plan',
      story:
        'You have 30 GB of data a month. Using 1 GB on a single day is no reason to worry. Burning 5 GB in an hour means something is wrong right now, such as an app stuck downloading. Using slightly too much every day for two weeks is also a problem, just a slower one. A good phone warns you about both, but not about the one heavy evening.',
      mapping: [
        ['30 GB monthly plan', 'Error budget (e.g. 0.1% of requests may fail)'],
        ['Data used per hour', 'Burn rate (error rate ÷ budget rate)'],
        ['5 GB in an hour', 'Fast burn: page someone now'],
        ['A bit too much every day', 'Slow burn: also page, or open a ticket'],
        ['One heavy evening', 'Short blip: no page'],
      ],
      breaksDown:
        'Data plans reset on a fixed date. SLOs usually use a rolling window (such as the last 30 days), so budget recovers gradually.',
    },
    keyPoints: [
      'SLI = what you measure; SLO = target; error budget = 1 − SLO.',
      'Page on burn rate, not raw error rate.',
      'Pair long windows (significance) with short windows (fast reset).',
      'Use the remaining budget to decide between shipping features and reliability work.',
    ],
    tradeoffs: [
      { option: 'Static threshold', pros: 'Easy to explain.', cons: 'Pages on blips and misses slow leaks.' },
      { option: 'Single fast burn alert', pros: 'Catches outages quickly.', cons: 'Misses gradual degradation.' },
      { option: 'Multi-window multi-burn', pros: 'Catches both, with few false pages.', cons: 'More rules to set up and explain.' },
    ],
    realWorld: ['The Google SRE Workbook describes multi-window, multi-burn-rate alerting.', 'Tools like Sloth and Pyrra generate these alerts for Prometheus.'],
    simId: 'slo-burn',
    quiz: [
      {
        question: 'An SLO is 99.9%. What error rate gives a burn rate of 10?',
        options: ['0.1%', '1%', '10%', '0.01%'],
        answer: 1,
        explanation: 'Burn rate = error rate ÷ budget rate = 1% ÷ 0.1% = 10.',
      },
      {
        question: 'Why pair a 1-hour window with a 5-minute window in the same alert?',
        options: ['To double the number of alerts', 'The hour shows the burn is significant; the 5 minutes makes the alert stop soon after recovery', 'To save storage', 'To make dashboards look busier'],
        answer: 1,
        explanation: 'The long window avoids paging on blips; the short window means the alert clears quickly once the problem is fixed.',
      },
      {
        question: 'A service sits at 0.8% errors for 12 hours against a 99.9% SLO. Should anyone be told?',
        options: ['No, it is below 1%', 'Yes, it is burning budget at 8× and will exhaust it in under four days', 'Only if CPU is high', 'Only at the end of the month'],
        answer: 1,
        explanation: 'An 8× burn would empty a 30-day budget in about 3.75 days. A slow-burn alert should catch it.',
      },
    ],
  },
];
