import type { ConceptBase } from '../../types';

export const resilienceConcepts: ConceptBase[] = [
  {
    slug: 'rate-limiting',
    moduleSlug: 'resilience',
    title: 'Rate limiting algorithms',
    level: 'Beginner',
    minutes: 12,
    summary: 'Cap how many requests a client may make per unit of time, using an algorithm that handles bursts the way you intend.',
    analogy: {
      title: 'A metro station’s token gates',
      story:
        'A metro station lets people onto the platform only as fast as trains can carry them. One rule is “100 people per minute, counter resets on the minute”: a crowd can push 100 through at 8:59:50 and another 100 at 9:00:05. A better rule hands out entry tokens from a dispenser that refills steadily. A small crowd can use the spare tokens at once, but nobody can rush the gates faster than the refill rate for long.',
      mapping: [
        ['People entering the platform', 'API requests'],
        ['“100 per minute, reset on the minute”', 'Fixed-window counter'],
        ['Two crowds either side of 9:00', 'Boundary burst'],
        ['Token dispenser refilling steadily', 'Token bucket'],
        ['Counting everyone in the last 60 seconds', 'Sliding window'],
      ],
      breaksDown:
        'The station limits everyone together. API limits are usually per client (per key, user or IP), stored in a shared counter such as Redis, and each check adds a little latency.',
    },
    keyPoints: [
      'Fixed windows can let through twice the limit across a boundary.',
      'Token bucket: bucket size = burst, refill rate = sustained limit.',
      'Sliding windows trade memory or approximation for accuracy.',
      'Return 429 with Retry-After so clients can back off.',
    ],
    tradeoffs: [
      { option: 'Fixed window', pros: 'One counter per window, very cheap.', cons: 'Boundary bursts up to 2× the limit.' },
      { option: 'Token bucket', pros: 'Allows controlled bursts, smooth over time.', cons: 'Two parameters to tune; needs atomic updates.' },
      { option: 'Sliding log', pros: 'Exact.', cons: 'Stores a timestamp per request.' },
    ],
    realWorld: ['Most API gateways (Kong, Envoy, AWS API Gateway) offer token-bucket limits.', 'GitHub and Stripe return rate-limit headers with every response.'],
    simId: 'rate-limiter',
    quiz: [
      {
        question: 'A limit of 100 requests per minute uses a fixed window. What is the most a client can send in a 2-second span?',
        options: ['100', '200', '50', 'About 3'],
        answer: 1,
        explanation: '100 at the end of one minute and 100 at the start of the next both fit their windows: 200 within about two seconds.',
      },
      {
        question: 'In a token bucket, what does the bucket size control?',
        options: ['The sustained rate', 'The largest burst allowed at once', 'The number of clients', 'The response time'],
        answer: 1,
        explanation: 'A full bucket can be spent at once, so its size is the maximum burst. The refill rate sets the long-run limit.',
      },
      {
        question: 'Which response best helps a client that hit the limit?',
        options: ['HTTP 500', 'HTTP 429 with a Retry-After header', 'Close the connection', 'HTTP 200 with an empty body'],
        answer: 1,
        explanation: '429 Too Many Requests plus Retry-After tells the client exactly what happened and when to try again.',
      },
    ],
  },
  {
    slug: 'load-shedding',
    moduleSlug: 'resilience',
    title: 'Load shedding and backpressure',
    level: 'Intermediate',
    minutes: 12,
    summary: 'When demand exceeds capacity, reject some work early so the rest is still served in time.',
    analogy: {
      title: 'A hospital emergency room on a bad night',
      story:
        'On a festival night the emergency room fills up. If staff simply treat everyone in arrival order, the queue grows until people with serious injuries wait hours. Instead, triage sends minor cases to a clinic straight away, and staff stop working on cases that are no longer urgent. The doctors stay busy with work that still matters.',
      mapping: [
        ['Patients arriving', 'Requests'],
        ['Doctors’ capacity', 'Server throughput'],
        ['Treating everyone in order no matter what', 'An unbounded FIFO queue'],
        ['Triage at the door', 'Load shedding / admission control'],
        ['Telling ambulances to go elsewhere', 'Backpressure to upstream callers'],
      ],
      breaksDown:
        'Patients who are turned away still need care. Rejected requests can often simply be retried later, which is cheaper, but only if clients back off instead of retrying instantly.',
    },
    keyPoints: [
      'Goodput, not throughput, is what users experience.',
      'Unbounded queues turn overload into 100% timeouts.',
      'Reject early and cheaply; serving a request after its deadline is wasted work.',
      'Prioritise: shed background and retry traffic before user-facing requests.',
      'Backpressure tells producers to slow down instead of hiding the problem in a buffer.',
    ],
    tradeoffs: [
      { option: 'Bounded queue', pros: 'Caps waiting time.', cons: 'Choosing the bound requires knowing the deadline and throughput.' },
      { option: 'Deadline-aware dropping', pros: 'Only does work someone still wants.', cons: 'Needs deadlines propagated with requests.' },
      { option: 'Priority shedding', pros: 'Protects the most important traffic.', cons: 'Low-priority work can starve.' },
    ],
    realWorld: ['gRPC propagates deadlines so servers can skip expired work.', 'Large services shed traffic by priority during incidents.'],
    simId: 'load-shedding',
    quiz: [
      {
        question: 'At 2× overload with an unbounded FIFO queue, what eventually happens to goodput?',
        options: ['It stays at 100% of capacity', 'It falls towards zero because every request finishes after its deadline', 'It doubles', 'It is unaffected'],
        answer: 1,
        explanation: 'The queue grows without limit, so waits exceed every client’s timeout and the server only completes requests nobody wants.',
      },
      {
        question: 'Capacity is 100 req/s and clients time out after 1 s. What is a sensible queue bound?',
        options: ['About 10', 'About 100', 'About 10,000', 'Unlimited'],
        answer: 1,
        explanation: 'About 100 queued requests is roughly 1 second of work. Anything beyond that would expire before being served.',
      },
      {
        question: 'Which should be shed first during overload?',
        options: ['Checkout requests', 'Background prefetch and retry traffic', 'Login requests', 'Health checks'],
        answer: 1,
        explanation: 'Shed the work users notice least. Prefetch and retries can wait; checkout and login cannot.',
      },
    ],
  },
  {
    slug: 'retries-and-circuit-breakers',
    moduleSlug: 'resilience',
    title: 'Retries, timeouts and circuit breakers',
    level: 'Intermediate',
    minutes: 14,
    summary: 'Retry carefully, with backoff and jitter, and stop calling a failing dependency so it can recover.',
    analogy: {
      title: 'Calling a busy customer-care line',
      story:
        'A bank’s helpline is overwhelmed after an outage. If every caller redials the instant they hear “busy”, the line stays jammed long after the bank has fixed the problem. Callers who wait a little longer each time, at random moments, let the line recover. Better still, the phone shows a message: “Lines are busy, we’ll call you back”, so nobody dials at all for a while.',
      mapping: [
        ['Redialling immediately', 'Retries with no delay'],
        ['Waiting longer each time', 'Exponential backoff'],
        ['Redialling at random moments', 'Jitter'],
        ['“Lines are busy” message, no dialling', 'Open circuit breaker'],
        ['Trying one call to check', 'Half-open probe'],
      ],
      breaksDown:
        'Human callers give up. Software clients can retry forever, at machine speed, across thousands of instances: that is what turns a short outage into a long one.',
    },
    keyPoints: [
      'Every retry adds load; retries during overload make overload worse.',
      'Backoff spreads retries over time; jitter stops clients retrying in sync.',
      'Set timeouts everywhere, and keep them shorter than the caller’s own timeout.',
      'Circuit breakers fail fast while a dependency is unhealthy, then probe before closing.',
      'Retry only idempotent operations (or use idempotency keys).',
    ],
    tradeoffs: [
      { option: 'No retries', pros: 'No amplification.', cons: 'Transient blips become user-facing errors.' },
      { option: 'Backoff + jitter', pros: 'Retries spread out and help recovery.', cons: 'Higher latency for the requests that do retry.' },
      { option: 'Circuit breaker', pros: 'Protects dependencies; fast failure.', cons: 'Needs tuning; too sensitive and it trips on normal noise.' },
    ],
    realWorld: ['AWS SDKs retry with exponential backoff and jitter by default.', 'Resilience4j, Polly and Envoy provide circuit breakers.'],
    simId: 'retries-breakers',
    quiz: [
      {
        question: 'A service recovered from an outage but stays overloaded for minutes afterwards. What is the most likely cause?',
        options: ['Clients retrying immediately and in sync', 'A slow database index', 'DNS caching', 'Too few log lines'],
        answer: 0,
        explanation: 'Synchronised, immediate retries keep load above capacity after the original cause is fixed. Backoff, jitter and a breaker break the cycle.',
      },
      {
        question: 'What does jitter add to exponential backoff?',
        options: ['More retries', 'Randomness in wait times so clients do not retry at the same moment', 'Longer timeouts', 'Encryption'],
        answer: 1,
        explanation: 'Without jitter, all clients that failed together retry together. Random waits spread the load out.',
      },
      {
        question: 'What does a circuit breaker do in the half-open state?',
        options: ['Rejects everything forever', 'Lets a few test calls through to see if the dependency has recovered', 'Retries every call five times', 'Sends traffic to a backup region'],
        answer: 1,
        explanation: 'Half-open probes decide whether to close (healthy again) or reopen (still failing).',
      },
    ],
  },
];
