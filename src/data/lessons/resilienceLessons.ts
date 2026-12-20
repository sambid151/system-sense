import type { RichLesson } from '../../types';
import { e, n } from '../notes/dsl';
import { rateLimitGuided, sheddingGuided, retryGuided } from './guided/resilience';

export const rateLimitLesson: RichLesson = {
  everyday: {
    scenario: [
      'A metro station can only carry so many people per minute.',
      'A **token dispenser** hands out entry tokens and **refills steadily**.',
      'A small group can use saved tokens at once; a big rush must **wait**.',
      'Without it, the platform overcrowds and everyone suffers.',
    ],
    mapping: [
      ['Commuters', 'Requests', 1],
      ['Token dispenser', 'Token bucket', 2],
      ['Steady refilling', 'Refill rate', 3],
      ['Passing the gate', 'Allowed request', 4],
      ['Told to wait', '429 with Retry-After', 5],
    ],
    why: 'A bucket of tokens shows how a limit can allow short bursts while holding the long-run rate.',
    differs: [
      'One station limits everybody. APIs usually limit **each client** separately.',
      'Many servers must share the count, which needs **atomic** updates.',
      'A rejected request can retry instantly and make things worse.',
    ],
  },
  whatIsIt: ['**Rate limiting** caps how many requests a client may make in a time span.', 'Requests over the limit are **rejected or delayed**.', 'A **token bucket** allows bursts up to its size.'],
  whyNeed: {
    before: ['Any client can send as much as it likes.', 'One script in a loop can use up all the capacity.'],
    atScale: ['One buggy or abusive client can starve everyone.', 'Costs grow with uncontrolled traffic.'],
    benefits: ['**Fairness** between clients.', '**Protects** backends.', 'Controls cost.'],
  },
  steps: [
    { title: 'Request arrives with an identity', detail: 'Such as an API key or user ID.' },
    { title: 'Look up the bucket', detail: 'The gateway reads that client’s bucket from a store that every gateway shares.' },
    { title: 'Refill and spend', detail: 'Add the tokens earned since the last request, then take one. Do the read and the update as one atomic operation (a Redis script), or two gateways can spend the same token.' },
    { title: 'Allow', detail: 'With a token, forward to the application.' },
    { title: 'Reject', detail: 'With none, reply 429 and say when to retry in the Retry-After header.' },
  ],
  architecture: {
    caption: 'Every gateway checks the same counter, so a client cannot get round the limit by reaching another one. Pick a step number to highlight it.',
    height: 520,
    nodes: [
      n('c', 90, 260, 'users', 'Client', { sub: 'API key abc', size: 'sm' }),
      n('g', 380, 260, 'gauge', 'Gateway 1', { sub: 'rate limiter', size: 'sm', tone: 'primary' }),
      n('g2', 380, 70, 'gauge', 'Gateway 2', { sub: 'same rules', size: 'sm', tone: 'muted' }),
      n('r', 720, 80, 'database', 'Shared counter', { sub: 'Redis', size: 'sm', tone: 'primary' }),
      n('a', 720, 440, 'server', 'Application', { sub: 'protected', size: 'sm', tone: 'accent' }),
    ],
    edges: [
      e('c', 'g', '1 · request', { step: 1, flow: true }),
      e('g', 'r', '2 · look up', { step: 2, dashed: true, bend: -70 }),
      e('g', 'r', '3 · spend 1', { step: 3, flow: true, tone: 'primary', bend: 90 }),
      e('g', 'a', '4 · allow', { step: 4, flow: true, tone: 'accent' }),
      e('g', 'c', '5 · 429', { step: 5, dashed: true, tone: 'warn', bend: -120 }),
      e('g2', 'r', 'same counter', { dashed: true, tone: 'muted' }),
    ],
  },

  components: [
    { name: 'Limiter', role: 'Decides allow or reject.' },
    { name: 'Counter store', role: 'Holds per-client state shared by all gateways.' },
    { name: 'Policy', role: 'The limit, burst and window for each client type.' },
    { name: 'Response headers', role: 'Tell clients remaining quota and when to retry.' },
  ],
  advantages: ['Predictable load.', 'Stops one client hogging capacity.', 'Cheap to apply at the edge.'],
  tradeoffPoints: ['Legitimate bursts can be rejected.', 'A central counter adds latency and can fail (decide fail-open or fail-closed).', 'Distributed limits are often approximate.', 'Fixed windows allow boundary bursts.'],
  whenToUse: ['Public APIs.', 'Login and password-reset endpoints.', 'Expensive operations.'],
  whenNot: ['As the only defence against large attacks: use network-level protection too.'],
  comparison: {
    columns: ['Algorithm', 'Bursts', 'Memory', 'Note'],
    rows: [
      ['Fixed window', 'Up to 2× at boundaries', 'One counter', 'Simple'],
      ['Sliding log', 'Exact limit', 'A timestamp per request', 'Precise'],
      ['Sliding window counter', 'Close to the limit', 'Two counters', 'A good approximation'],
      ['Token bucket', 'Up to bucket size', 'Two numbers', 'Popular'],
      ['Leaky bucket', 'Smoothed away', 'A queue', 'Adds delay'],
    ],
  },
  // Told in stages by guided.scenario.
  example: { title: 'A public API' },

  takeaways: ['Bucket size sets the burst; refill sets the rate.', 'Fixed windows leak at boundaries.', 'Return 429 with Retry-After.', 'Decide what happens if the counter store fails.'],
  related: [{ slug: 'load-shedding', why: 'Protecting against total overload.' }, { slug: 'retries-and-circuit-breakers', why: 'How clients should respond.' }, { slug: 'caching', why: 'Avoid the work altogether.' }],
  tryThis: ['Watch the **fixed window** let a double burst through.', 'Switch to **sliding window**.', 'Tune a **token bucket** to meet the challenge.'],
  guided: rateLimitGuided,
  comparisonTitle: 'Comparing limiter algorithms',
  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['The boundary resets the counter.', 'Right: 100 before and 100 after.', 'More than that fits.', 'The limit does not spread them.'] },
    { kind: 'Multiple choice', feedback: ['The refill rate sets that.', 'Right: a full bucket can be spent at once.', 'Each client has its own bucket.', 'Latency is unrelated.'] },
    { kind: 'Scenario', feedback: ['500 suggests a server fault.', 'Right: clear and actionable.', 'The client learns nothing.', 'It hides the problem.'] },
  ],
};

export const sheddingLesson: RichLesson = {
  everyday: {
    scenario: [
      'An emergency room fills far beyond what its doctors can treat.',
      'Treating everyone in arrival order means urgent cases **wait hours**.',
      'A **triage nurse** admits what matters and sends the rest elsewhere.',
      'When full, the hospital asks ambulances to **divert**.',
    ],
    mapping: [
      ['Patients', 'Requests', 1],
      ['Triage nurse', 'Admission control', 2],
      ['Doctors', 'Server capacity', 3],
      ['Sent to a clinic', 'Reject or degrade', 4],
      ['Asking ambulances to divert', 'Backpressure', 5],
    ],
    why: 'It shows that refusing some work early keeps the important work getting done.',
    differs: [
      'A patient turned away still needs care. Many requests can simply be **retried later**.',
      'Doctors can judge urgency by sight. Servers need requests to carry a **priority or deadline**.',
      'Retries after rejection can add load unless clients **back off**.',
    ],
  },
  whatIsIt: ['**Load shedding** is rejecting some work when demand exceeds capacity.', '**Goodput** is work completed in time.', '**Backpressure** tells callers to slow down.'],
  whyNeed: {
    before: ['Accept everything and queue it.', 'A spike makes every user slow, not just the extra ones.'],
    atScale: ['Queues grow until every request times out; the server does work nobody wants.'],
    benefits: ['Most requests are still served **on time**.', 'Recovery is quick after the spike.'],
  },
  steps: [
    { title: 'Request arrives', detail: 'It carries a priority and a deadline where possible.' },
    { title: 'Admission check', detail: 'Is there room to finish it in time? If so it joins a short, bounded queue.' },
    { title: 'Serve admitted work', detail: 'Workers handle what was accepted and reply while the answer is still wanted.' },
    { title: 'Reject the rest quickly', detail: 'A cheap 503 at once is better than a slow timeout.' },
    { title: 'Signal upstream', detail: 'The rejection tells callers to slow down, for example with Retry-After, and good clients back off.' },
  ],
  architecture: {
    caption: 'Admission control lets in only work that can finish in time. Everything else is refused at the door. Pick a step number to highlight it.',
    height: 480,
    nodes: [
      n('c', 90, 270, 'users', 'Clients', { sub: 'too many', size: 'sm' }),
      n('a', 350, 270, 'shield', 'Admission', { sub: 'room left?', size: 'sm', tone: 'primary' }),
      n('q', 620, 270, 'queue', 'Bounded queue', { sub: 'short line', size: 'sm' }),
      n('w', 900, 270, 'server', 'Workers', { sub: 'on-time work', size: 'sm', tone: 'accent' }),
    ],
    edges: [
      e('c', 'a', '1 · call', { step: 1, flow: true }),
      e('a', 'q', '2 · admit', { step: 2, flow: true, tone: 'accent' }),
      e('q', 'w', '3 · serve', { step: 3, flow: true, tone: 'accent' }),
      e('w', 'a', undefined, { step: 3, dashed: true, tone: 'accent', bend: -200 }),
      e('a', 'c', '4 · 503', { step: 4, dashed: true, tone: 'warn', bend: 130 }),
      e('a', 'c', '5 · back off', { step: 5, dashed: true, tone: 'primary', bend: -150 }),
    ],
  },

  components: [
    { name: 'Bounded queue', role: 'Limits how much can wait.' },
    { name: 'Deadline', role: 'When an answer stops being useful.' },
    { name: 'Priority', role: 'Which work to keep first.' },
    { name: 'Backpressure signal', role: 'Makes producers slow down.' },
  ],
  advantages: ['Keeps latency bounded.', 'Protects the service from collapse.'],
  tradeoffPoints: ['Some users get errors.', 'Choosing limits needs measurement.', 'Low priority work can starve.', 'Rejections must be cheaper than serving.'],
  whenToUse: ['Any service that can be overloaded by spikes.', 'Some requests matter much more than others, such as checkout against recommendations.'],
  whenNot: ['If capacity is simply too small all the time: add capacity.', 'Work that must never be dropped: put it in a durable queue instead.'],
  comparison: {
    columns: ['Approach', 'What it drops', 'Effect', 'Need'],
    rows: [
      ['Accept everything', 'Nothing', 'Collapses at overload', 'None'],
      ['Bounded queue', 'New arrivals when full', 'Bounded waiting', 'A good limit'],
      ['Deadline aware', 'Expired requests', 'No wasted work', 'Deadlines passed along'],
      ['Priority shedding', 'Least important', 'Protects key flows', 'Priority labels'],
    ],
  },
  // Told in stages by guided.scenario.
  example: { title: 'Festival sale' },

  takeaways: ['Goodput matters more than throughput.', 'Bound your queues.', 'Reject early and cheaply.', 'Shed low priority work first.'],
  related: [{ slug: 'rate-limiting', why: 'Limits per client.' }, { slug: 'queues-as-buffers', why: 'Why unbounded queues hurt.' }, { slug: 'retries-and-circuit-breakers', why: 'Retries after rejection.' }],
  tryThis: ['Run at **200%** with everything accepted.', 'Turn on **drop expired**.', 'Compare a short and a long bounded queue.'],
  guided: sheddingGuided,
  comparisonTitle: 'Comparing overload policies',
  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['The queue keeps growing.', 'Right: everything completes too late.', 'Capacity does not change.', 'Waiting times explode.'] },
    { kind: 'Scenario', feedback: ['Too small to absorb normal bursts.', 'Right: about one second of work.', 'That is 100 seconds of waiting.', 'Unbounded leads to collapse.'] },
    { kind: 'Multiple choice', feedback: ['That loses money.', 'Right: users notice it least.', 'People need to sign in.', 'Dropping them hides real health.'] },
  ],
};

export const retryLesson: RichLesson = {
  everyday: {
    scenario: [
      'A helpline is jammed after an outage.',
      'If everyone redials instantly, it **stays jammed**.',
      'Callers who wait longer each time, at **random** moments, let it recover.',
      'A “lines are busy” message stops calls for a while.',
    ],
    mapping: [
      ['Callers', 'Clients', 1],
      ['Jammed helpline', 'Overloaded service', 2],
      ['Waiting longer each time', 'Exponential backoff', 3],
      ['Random moments', 'Jitter', 4],
      ['“Lines are busy” message', 'Open circuit breaker', 5],
    ],
    why: 'It shows how well-meant retries can keep a system down, and how to stop that.',
    differs: [
      'People give up. Software can retry **forever** from thousands of machines.',
      'A caller hears busy. A client may only get **silence**, so it needs a timeout.',
      'Retrying a payment is dangerous unless the operation is **idempotent**.',
    ],
  },
  whatIsIt: ['A **retry** tries a failed call again.', '**Backoff** spaces retries out; **jitter** randomises them.', 'A **circuit breaker** stops calling a failing dependency for a while.'],
  whyNeed: {
    before: ['One failure becomes an error for the user.', 'A slow dependency leaves callers waiting with no limit.'],
    atScale: ['Naive retries multiply load exactly when a service is weakest.'],
    benefits: ['Hides brief blips.', 'Lets a sick service recover.', 'Fails fast with a fallback.'],
  },
  steps: [
    { title: 'Call with a timeout', detail: 'The call goes through the breaker to the dependency. Never wait forever.' },
    { title: 'On failure, back off with jitter', detail: 'Wait longer each time, plus some randomness, then try again.' },
    { title: 'Stop after a limit', detail: 'Cap attempts, keep a retry budget, and return an error to the caller.' },
    { title: 'Open the breaker', detail: 'When most calls fail, stop calling and use a fallback at once.' },
    { title: 'Probe and close', detail: 'After a pause, let one trial call through (half-open). Close if it works, open again if not.' },
  ],
  architecture: {
    caption: 'The breaker is usually a library inside the caller, sitting between it and the dependency. Pick a step number to highlight it.',
    height: 540,
    nodes: [
      n('c', 90, 280, 'server', 'Client', { sub: 'caller', size: 'sm' }),
      n('b', 400, 280, 'shield', 'Circuit breaker', { sub: 'closed / open', size: 'sm', tone: 'primary' }),
      n('d', 760, 100, 'database', 'Dependency', { sub: 'may be down', size: 'sm', tone: 'danger' }),
      n('f', 760, 460, 'zap', 'Fallback', { sub: 'cached or default', size: 'sm', tone: 'accent' }),
    ],
    edges: [
      e('c', 'b', '1 · call', { step: 1, flow: true }),
      e('b', 'd', undefined, { step: 1, flow: true }),
      e('d', 'b', undefined, { step: 2, dashed: true, tone: 'danger', bend: -60 }),
      e('b', 'd', '2 · retry', { step: 2, flow: true, tone: 'warn', bend: -130 }),
      e('b', 'c', '3 · give up', { step: 3, dashed: true, tone: 'danger', bend: 130 }),
      e('b', 'f', '4 · fallback', { step: 4, dashed: true, tone: 'accent' }),
      e('b', 'd', '5 · probe', { step: 5, dashed: true, tone: 'primary', bend: 130 }),
    ],
  },

  components: [
    { name: 'Timeout', role: 'Bounds how long to wait.' },
    { name: 'Backoff and jitter', role: 'Spreads retries.' },
    { name: 'Retry budget', role: 'Limits retries as a share of traffic.' },
    { name: 'Circuit breaker', role: 'Stops calls while failing.' },
    { name: 'Fallback', role: 'A degraded answer.' },
  ],
  advantages: ['Resilience to transient faults.', 'Protects the failing dependency.'],
  tradeoffPoints: ['Retries add latency and load.', 'Retries without idempotency cause duplicates.', 'Retries at several layers multiply each other.', 'A badly tuned breaker trips on noise.'],
  whenToUse: ['Calls over a network to another service.', 'Failures that are usually brief, such as a dropped connection.'],
  whenNot: ['Non-idempotent operations without an idempotency key.', 'Errors that will not change, such as invalid input.'],
  comparison: {
    columns: ['Policy', 'Load during outage', 'Recovery', 'Note'],
    rows: [
      ['No retries', 'Normal', 'Quick', 'Users see blips'],
      ['Immediate retries', 'Multiplied', 'Slow or never', 'Dangerous'],
      ['Backoff + jitter', 'Spread out', 'Better', 'Still calls a dead service'],
      ['With circuit breaker', 'Almost none', 'Fast', 'Needs tuning'],
    ],
  },
  // Told in stages by guided.scenario.
  example: { title: 'Checkout calling a payment provider' },

  takeaways: ['Retries add load.', 'Use timeouts, backoff and jitter.', 'Break the circuit on sustained failure.', 'Only retry safe operations.'],
  related: [{ slug: 'idempotency-and-outbox', why: 'Make retries safe.' }, { slug: 'load-shedding', why: 'The server side of overload.' }, { slug: 'failure-detection', why: 'Noticing failures.' }],
  tryThis: ['Run **3 retries** with nothing else on.', 'Add **backoff**, then **jitter**.', 'Add the **circuit breaker** and compare.'],
  guided: retryGuided,
  comparisonTitle: 'Comparing retry policies',
  quizNotes: [
    { kind: 'Scenario', feedback: ['Right: a retry storm.', 'An index problem would not start with the outage.', 'DNS would not keep load high.', 'Logging does not cause load.'] },
    { kind: 'Multiple choice', feedback: ['Jitter adds no retries.', 'Right: it breaks synchronisation.', 'That is a timeout setting.', 'Unrelated.'] },
    { kind: 'Multiple choice', feedback: ['That is never intended.', 'Right: probes decide what happens next.', 'That is a retry policy.', 'That is failover routing.'] },
  ],
};
