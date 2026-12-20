import type { ConceptNotes } from '../../types';
import { e, n } from './dsl';

export const observabilityNotes: Record<string, ConceptNotes> = {
  percentiles: {
    explanation: [
      {
        heading: 'Why averages lie',
        points: [
          'The average mixes fast and slow requests into a number **nobody actually experiences**.',
          '**p50** (median) is the typical request; **p99** means 99% of requests are faster than this.',
          'The users who see the slow tail are often your **heaviest users**, because they make the most requests.',
        ],
      },
      {
        heading: 'Fan-out makes the tail common',
        points: [
          'A page is only as fast as its **slowest** backend call.',
          '20 calls, each slow 2% of the time: 1 − 0.98²⁰ ≈ **33% of pages are slow**.',
          'The backend’s rare tail becomes the page’s **typical** experience.',
        ],
      },
      {
        heading: 'Shrinking the tail',
        points: [
          '**Hedged requests**: if a call has not answered by about its p95, send a copy to another replica and use the first reply.',
          'Cut fan-out, and add **timeouts with fallbacks**.',
          'Record **histograms**, not averages. Percentiles cannot be averaged across servers.',
        ],
      },
    ],
    analogyScene: {
      caption: 'The table eats only when the last plate arrives. One forgotten dish delays everyone; a second cook restarts any dish running late.',
      height: 560,
      nodes: [
        n('table', 140, 270, '🍽️', 'Table of 10', { sub: 'served when the last plate is ready' }),
        n('d1', 500, 80, '🍛', 'Dish 1', { size: 'sm', sub: '10 min' }),
        n('d2', 500, 220, '🥗', 'Dish 2', { size: 'sm', sub: '9 min' }),
        n('d3', 500, 360, '🐢', 'Dish 3', { size: 'sm', sub: 'forgotten: 40 min', tone: 'danger' }),
        n('d4', 500, 495, '🍜', 'Dish 4', { size: 'sm', sub: '11 min' }),
        n('cook2', 850, 360, '👩‍🍳', 'Second cook', { sub: 'restarts any dish running late', tone: 'accent' }),
      ],
      edges: [
        e('d1', 'table', undefined, { flow: true }),
        e('d2', 'table', undefined, { flow: true }),
        e('d3', 'table', 'everyone waits', { tone: 'danger', dashed: true }),
        e('d4', 'table', undefined, { flow: true }),
        e('cook2', 'd3', 'backup copy', { tone: 'accent', flow: true }),
      ],
    },
    conceptScene: {
      caption: 'The page waits for every backend. One slow replica sets the page latency, unless a hedged copy to another replica answers first.',
      height: 560,
      nodes: [
        n('page', 140, 270, 'globe', 'Page request', { sub: 'waits for the slowest call' }),
        n('b1', 500, 80, 'server', 'Backend 1', { size: 'sm', sub: '35 ms' }),
        n('b2', 500, 220, 'server', 'Backend 2', { size: 'sm', sub: '28 ms' }),
        n('b3', 500, 360, 'server', 'Backend 3', { size: 'sm', sub: 'slow: 1,200 ms', tone: 'danger' }),
        n('b4', 500, 495, 'server', 'Backend 4', { size: 'sm', sub: '41 ms' }),
        n('hedge', 850, 360, 'refresh', 'Hedged request', { sub: 'copy to a replica after 50 ms', tone: 'accent' }),
      ],
      edges: [
        e('b1', 'page', undefined, { flow: true }),
        e('b2', 'page', undefined, { flow: true }),
        e('b3', 'page', 'sets the p99', { tone: 'danger', dashed: true }),
        e('b4', 'page', undefined, { flow: true }),
        e('hedge', 'b3', 'first reply wins', { tone: 'accent', flow: true }),
      ],
    },
  },

  'distributed-tracing': {
    explanation: [
      {
        heading: 'Traces and spans',
        points: [
          'A **trace** is a tree of **spans**: each records a service, an operation, start and end times, and its parent.',
          'A **trace ID** travels with the request in headers (W3C traceparent), so every service adds to the same trace.',
          'Propagate it through **queues** and background jobs too.',
        ],
      },
      {
        heading: 'Finding the slow part',
        points: [
          'Follow the **critical path**: the chain of spans the request actually waited on.',
          'A parent is long whenever a child it waits for is long, so look for the **deepest span with high self-time**.',
          'Parallel children **overlap**; sequential children **add up**.',
        ],
      },
      {
        heading: 'Sampling and linking',
        points: [
          '**Head sampling** keeps a fixed fraction: cheap, but may miss the rare slow request.',
          '**Tail sampling** decides after the request ends, so it can keep the slow and failed ones.',
          'Put the same trace ID in **logs and metrics** so you can jump between them.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Every scan carries the same tracking number, so the four-day stop at the regional hub is obvious at a glance.',
      height: 330,
      nodes: [
        n('pick', 110, 200, '📦', 'Picked up', { size: 'sm', sub: '1 h', chips: ['#TRK123'] }),
        n('sort', 310, 200, '🏭', 'Sorting hub', { size: 'sm', sub: '4 h', chips: ['#TRK123'] }),
        n('regional', 510, 200, '🏬', 'Regional hub', { size: 'sm', sub: 'slowest: 4 days', chips: ['#TRK123'], tone: 'danger' }),
        n('van', 710, 200, '🚚', 'Van', { size: 'sm', sub: '1 h', chips: ['#TRK123'] }),
        n('home', 900, 200, '🏠', 'Delivered', { size: 'sm', sub: 'day 6', chips: ['#TRK123'], tone: 'accent' }),
      ],
      edges: [e('pick', 'sort', undefined, { flow: true }), e('sort', 'regional', undefined, { flow: true }), e('regional', 'van', undefined, { tone: 'danger' }), e('van', 'home', undefined, { flow: true })],
    },
    conceptScene: {
      caption: 'Each span carries trace 4bf9. The gateway and orders spans are long only because the database query under them is slow.',
      height: 330,
      nodes: [
        n('gw', 110, 200, 'network', 'Gateway', { size: 'sm', sub: '600 ms', chips: ['4bf9'] }),
        n('orders', 310, 200, 'server', 'Orders', { size: 'sm', sub: '580 ms', chips: ['4bf9'] }),
        n('db', 510, 200, 'database', 'DB query', { size: 'sm', sub: 'root cause: 560 ms', chips: ['4bf9'], tone: 'danger' }),
        n('auth', 710, 200, 'lock', 'Auth', { size: 'sm', sub: '12 ms, in parallel', chips: ['4bf9'] }),
        n('resp', 900, 200, 'check', 'Response', { size: 'sm', sub: 'total 600 ms', chips: ['4bf9'], tone: 'accent' }),
      ],
      edges: [e('gw', 'orders', undefined, { flow: true }), e('orders', 'db', undefined, { flow: true }), e('db', 'auth', undefined, { tone: 'danger' }), e('auth', 'resp', undefined, { flow: true })],
    },
  },

  'slos-and-alerting': {
    explanation: [
      {
        heading: 'SLI, SLO, error budget',
        points: [
          '**SLI**: what users experience, e.g. “share of requests that succeed in under 300 ms”.',
          '**SLO**: the target, e.g. **99.9% over 30 days**.',
          '**Error budget** = 1 − SLO = 0.1%: failure you can afford. Spend it on launches; when it runs out, fix reliability.',
        ],
      },
      {
        heading: 'Burn rate',
        points: [
          '**Burn rate** = error rate ÷ budget rate. 1 means you use exactly the budget over the window.',
          'At burn rate **14.4**, a 30-day budget is gone in about **2 days**.',
          'Static thresholds (“errors > 1%”) page for harmless blips and **miss slow leaks**.',
        ],
      },
      {
        heading: 'Multi-window, multi-burn-rate alerts',
        points: [
          '**Fast burn**: > 14.4× over 1 h **and** 5 min → page for big incidents.',
          '**Slow burn**: > 6× over 6 h **and** 30 min → page (or ticket) for leaks.',
          'The **short window** makes the alert stop soon after the problem is fixed.',
        ],
      },
    ],
    analogyScene: {
      caption: 'A good phone warns about a stuck download and steady overuse, but not about one heavy evening.',
      height: 560,
      nodes: [
        n('plan', 140, 270, '📱', '30 GB plan', { sub: 'the monthly budget', tone: 'primary' }),
        n('evening', 500, 90, '🌙', 'One heavy evening', { sub: '1 GB: no warning', tone: 'muted' }),
        n('stuck', 500, 270, '⬇️', 'Stuck download', { sub: '5 GB in an hour', tone: 'danger' }),
        n('daily', 500, 450, '📈', 'A bit too much daily', { sub: 'steady overuse', tone: 'warn' }),
        n('alertNow', 860, 270, '🚨', 'Warn now', { sub: 'big or steady drain', tone: 'accent' }),
      ],
      edges: [
        e('plan', 'evening', undefined, { dashed: true, tone: 'muted' }),
        e('plan', 'stuck', undefined, { flow: true, tone: 'danger' }),
        e('plan', 'daily', undefined, { flow: true, tone: 'warn' }),
        e('stuck', 'alertNow', 'fast burn', { tone: 'danger' }),
        e('daily', 'alertNow', 'slow burn', { tone: 'warn' }),
      ],
    },
    conceptScene: {
      caption: 'Both burn-rate rules page someone; the five-minute blip burns too little budget to trigger either.',
      height: 560,
      nodes: [
        n('slo', 140, 270, 'gauge', 'SLO 99.9%', { sub: 'budget: 0.1% ≈ 43 min/month', tone: 'primary' }),
        n('blip', 500, 90, 'activity', '5-min blip', { sub: '2% errors: no page', tone: 'muted' }),
        n('incident', 500, 270, 'alert', 'Major incident', { sub: '10% errors = burn 100×', tone: 'danger' }),
        n('leak', 500, 450, 'activity', 'Slow leak', { sub: '0.8% errors = burn 8×', tone: 'warn' }),
        n('page', 860, 270, 'bell', 'Page on-call', { sub: 'fast or slow burn rule', tone: 'accent' }),
      ],
      edges: [
        e('slo', 'blip', undefined, { dashed: true, tone: 'muted' }),
        e('slo', 'incident', undefined, { flow: true, tone: 'danger' }),
        e('slo', 'leak', undefined, { flow: true, tone: 'warn' }),
        e('incident', 'page', '14.4× over 1 h', { tone: 'danger' }),
        e('leak', 'page', '6× over 6 h', { tone: 'warn' }),
      ],
    },
  },
};
