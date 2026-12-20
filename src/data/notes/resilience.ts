import type { ConceptNotes } from '../../types';
import { e, n } from './dsl';

export const resilienceNotes: Record<string, ConceptNotes> = {
  'rate-limiting': {
    explanation: [
      {
        heading: 'Counting algorithms',
        points: [
          '**Fixed window**: one counter per second or minute. Cheap, but allows **up to 2× the limit** across a window boundary.',
          '**Sliding log**: store each request’s timestamp and count the last full window. Exact, but memory-heavy.',
          '**Sliding window counter**: weight the previous window’s count. A cheap approximation of the sliding log.',
        ],
      },
      {
        heading: 'Token bucket',
        points: [
          'A bucket holds up to **B tokens** and refills at **r per second**; each request spends one.',
          '**B = allowed burst**, **r = sustained rate**. No token left means reject (or delay).',
          'A **leaky bucket** instead queues requests and lets them out at a fixed rate: smooth, but adds waiting.',
        ],
      },
      {
        heading: 'In a distributed system',
        points: [
          'Limits are usually **per client** (API key, user or IP).',
          'Counters live in a **shared store** such as Redis, updated atomically.',
          'Reply **HTTP 429** with **Retry-After** and rate-limit headers so good clients slow down.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Only commuters holding a token go through. Tokens refill steadily, so a small crowd gets in at once but a big rush has to wait.',
      height: 560,
      nodes: [
        n('crowd', 130, 250, '👥', 'Commuters', { sub: 'a crowd arrives at once', chips: ['🧍', '🧍', '🧍', '🧍'] }),
        n('dispenser', 470, 250, '🎟️', 'Token dispenser', { sub: 'holds 10, refills 10 per second', chips: ['🎟️', '🎟️', '🎟️', '🎟️'], tone: 'primary' }),
        n('platform', 840, 100, '🚉', 'Platform', { sub: 'never overcrowded', tone: 'accent' }),
        n('wait', 840, 400, '⏳', 'Wait outside', { sub: 'no token: try again soon', tone: 'warn' }),
        n('counter', 470, 470, '🧮', 'Shared counter', { sub: 'every gate checks the same one', tone: 'muted' }),
      ],
      edges: [
        e('crowd', 'dispenser', undefined, { flow: true }),
        e('dispenser', 'platform', 'has a token', { flow: true, tone: 'accent' }),
        e('dispenser', 'wait', 'no token', { dashed: true, tone: 'warn' }),
        e('dispenser', 'counter', undefined, { dashed: true, tone: 'muted' }),
      ],
    },
    conceptScene: {
      caption: 'A token bucket per API key: requests with a token reach the servers, the rest get 429 with Retry-After. The count lives in Redis.',
      height: 560,
      nodes: [
        n('clients', 130, 250, 'users', 'Clients', { sub: 'API key abc123', chips: ['req', 'req', 'req', 'req'] }),
        n('limiter', 470, 250, 'gauge', 'Rate limiter', { sub: 'burst 10, refill 10/s', chips: ['●', '●', '●', '●'], tone: 'primary' }),
        n('api', 840, 100, 'server', 'API servers', { sub: 'protected', tone: 'accent' }),
        n('reject', 840, 400, 'alert', '429 Too Many', { sub: 'Retry-After: 1', tone: 'warn' }),
        n('redis', 470, 470, 'database', 'Redis counter', { sub: 'atomic, shared by all nodes', tone: 'muted' }),
      ],
      edges: [
        e('clients', 'limiter', undefined, { flow: true }),
        e('limiter', 'api', 'allowed', { flow: true, tone: 'accent' }),
        e('limiter', 'reject', 'over limit', { dashed: true, tone: 'warn' }),
        e('limiter', 'redis', undefined, { dashed: true, tone: 'muted' }),
      ],
    },
  },

  'load-shedding': {
    explanation: [
      {
        heading: 'Why overload is worse than “slow”',
        points: [
          'With an **unbounded queue**, every request waits behind all earlier ones.',
          'Once waits exceed client timeouts, the server spends its capacity on requests **nobody is waiting for**.',
          'Throughput looks fine, but **goodput** (useful, on-time work) drops towards zero.',
        ],
      },
      {
        heading: 'Ways to shed load',
        points: [
          '**Bound the queue**: about capacity × deadline, e.g. 100 req/s × 1 s = 100.',
          '**Drop expired work** before serving it; propagate deadlines with each request.',
          '**Shed by priority**: background and retry traffic go first, checkout and login last.',
          'Reject **early and cheaply**, so the client can retry elsewhere or show a friendly message.',
        ],
      },
      {
        heading: 'Backpressure',
        points: [
          'A full component tells producers to **slow down**, instead of buffering forever.',
          'Examples: bounded channels, TCP flow control, reactive streams’ request(n).',
        ],
      },
    ],
    analogyScene: {
      caption: 'Triage keeps the doctors working on urgent cases, sends minor ones to a clinic, and asks ambulances to divert when full.',
      height: 560,
      nodes: [
        n('patients', 130, 250, '🚑', 'Patients', { sub: 'twice as many as usual', chips: ['🤕', '🤒', '🤧', '🤕'] }),
        n('triage', 470, 250, '🩺', 'Triage nurse', { sub: 'decides at the door', tone: 'primary' }),
        n('doctors', 840, 100, '👩‍⚕️', 'Doctors', { sub: 'busy with urgent cases', tone: 'accent' }),
        n('clinic', 840, 400, '🏥', 'Nearby clinic', { sub: 'minor cases, sent quickly', tone: 'warn' }),
        n('divert', 470, 470, '↪️', 'Divert ambulances', { sub: '“we are full right now”', tone: 'muted' }),
      ],
      edges: [
        e('patients', 'triage', undefined, { flow: true }),
        e('triage', 'doctors', 'urgent', { flow: true, tone: 'accent' }),
        e('triage', 'clinic', 'minor', { dashed: true, tone: 'warn' }),
        e('triage', 'divert', 'full', { dashed: true, tone: 'muted' }),
      ],
    },
    conceptScene: {
      caption: 'Admission control lets in only work that can finish before its deadline; the rest is rejected fast, and callers are told to slow down.',
      height: 560,
      nodes: [
        n('clients', 130, 250, 'users', 'Clients', { sub: '200% of capacity', chips: ['req', 'req', 'req', 'req'] }),
        n('admit', 470, 250, 'shield', 'Admission control', { sub: 'bounded queue, drop expired', tone: 'primary' }),
        n('workers', 840, 100, 'server', 'Workers', { sub: 'only on-time work', tone: 'accent' }),
        n('reject', 840, 400, 'alert', 'Fast reject', { sub: '503, retry later', tone: 'warn' }),
        n('back', 470, 470, 'refresh', 'Backpressure', { sub: 'tell callers to slow down', tone: 'muted' }),
      ],
      edges: [
        e('clients', 'admit', undefined, { flow: true }),
        e('admit', 'workers', 'admitted', { flow: true, tone: 'accent' }),
        e('admit', 'reject', 'shed', { dashed: true, tone: 'warn' }),
        e('admit', 'back', 'full', { dashed: true, tone: 'muted' }),
      ],
    },
  },

  'retries-and-circuit-breakers': {
    explanation: [
      {
        heading: 'Why retries can make things worse',
        points: [
          'Every retry is **extra load**. Three retries can **quadruple** traffic to a failing service.',
          'If it failed because it was overloaded, retries keep it overloaded **after the cause is fixed**: a retry storm, or metastable failure.',
        ],
      },
      {
        heading: 'Safe retries',
        points: [
          'Put a **timeout** on every call, shorter than the caller’s own timeout.',
          '**Exponential backoff**: wait longer after each failure (0.2 s, 0.4 s, 0.8 s…).',
          '**Jitter**: randomise each wait so clients do not retry in sync.',
          'Cap attempts and use a **retry budget** (e.g. retries ≤ 10% of requests). Retry only **idempotent** calls.',
        ],
      },
      {
        heading: 'Circuit breakers',
        points: [
          '**Closed**: calls flow normally while failures are counted.',
          '**Open**: too many failures, so calls **fail instantly** without touching the dependency; serve a fallback.',
          '**Half-open**: after a cool-down, a few **probe** calls decide whether to close again.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Redialling instantly keeps the line jammed. Waiting longer at random helps, and a “lines busy” message stops dialling altogether.',
      height: 560,
      nodes: [
        n('callers', 130, 270, '☎️', 'Callers', { sub: 'thousands of them', chips: ['📞', '📞', '📞', '📞'] }),
        n('wait', 470, 90, '⏳', 'Wait longer, at random', { sub: '1 min, 2 min, 4 min…', tone: 'accent' }),
        n('helpline', 840, 270, '🎧', 'Helpline', { sub: 'jammed after the outage', tone: 'danger' }),
        n('busy', 470, 450, '📵', '“Lines are busy”', { sub: 'stop dialling for a while', tone: 'primary' }),
      ],
      edges: [
        e('callers', 'helpline', 'redial now!', { flow: true, tone: 'danger' }),
        e('callers', 'wait', 'better', { tone: 'accent' }),
        e('wait', 'helpline', 'spread out', { dashed: true, tone: 'accent' }),
        e('helpline', 'busy', 'too many failures', { dashed: true }),
        e('busy', 'callers', 'fail fast', { tone: 'primary' }),
      ],
    },
    conceptScene: {
      caption: 'Failures feed the breaker. When it opens, calls fail fast with a fallback; retries that do happen use backoff with jitter.',
      height: 560,
      nodes: [
        n('client', 130, 270, 'server', 'Client', { sub: 'calls a dependency', chips: ['try 1', 'try 2', 'try 3'] }),
        n('backoff', 470, 90, 'timer', 'Backoff + jitter', { sub: '0.2 s, 0.4 s, 0.8 s ± random', tone: 'accent' }),
        n('dep', 840, 270, 'database', 'Dependency', { sub: 'overloaded', tone: 'danger' }),
        n('breaker', 470, 450, 'shield', 'Circuit breaker', { sub: 'closed → open → half-open', tone: 'primary' }),
      ],
      edges: [
        e('client', 'dep', 'call', { flow: true, tone: 'danger' }),
        e('client', 'backoff', 'on failure', { tone: 'accent' }),
        e('backoff', 'dep', 'retry later', { dashed: true, tone: 'accent' }),
        e('dep', 'breaker', 'failure rate', { dashed: true }),
        e('breaker', 'client', 'open: fail fast', { tone: 'primary' }),
      ],
    },
  },
};
