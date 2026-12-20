import type { GuidedExtras } from '../../../types';

export const rateLimitGuided: GuidedExtras = {
  scenario: [
    { stage: 'Ordinary use', happens: 'A free-plan user makes a few requests a minute. The limit is **60 a minute with a burst of 10**.', response: 'Their bucket holds up to 10 tokens and gains one a second, so they never notice the limit.' },
    { stage: 'A script loops', happens: 'It fires **100 requests at once**.', response: 'Ten pass, then about one a second. The rest get **429** with Retry-After, and other customers are unaffected.' },
    { stage: 'Several gateways', happens: 'The same client is spread across many gateways.', response: 'All of them use one shared counter and update it **atomically**. Separate counters would multiply the limit.' },
    { stage: 'The counter store fails', happens: 'Gateways cannot tell how much a client has used.', response: 'Decide in advance: **fail open** with a rough local limit for ordinary reads, and fail closed for sensitive actions such as login attempts.' },
    { stage: 'Clients retry at once', happens: 'Rejected requests come straight back and add load.', response: 'Send Retry-After, expect well-behaved clients to back off, and count rejected calls so abuse can be blocked earlier.' },
  ],
  moreTables: [
    {
      title: 'If the counter store is unreachable',
      columns: ['Choice', 'What happens', 'Suits', 'Risk'],
      rows: [
        ['Fail open', 'Everything is allowed', 'Ordinary reads where uptime matters most', 'No protection during the fault'],
        ['Fail closed', 'Everything is rejected', 'Login, password reset, costly actions', 'The limiter outage becomes your outage'],
        ['Local fallback', 'Each gateway applies its own rough limit', 'Most public APIs', 'The real limit grows with the number of gateways'],
      ],
    },
  ],
  simNote: 'One client and one gateway over four seconds. There is no shared store, and rejected requests do not retry. Its “sliding window” is the sliding log from the table.',
};

export const sheddingGuided: GuidedExtras = {
  scenario: [
    { stage: 'Before the sale', happens: 'The service can finish **1,000 requests a second** and receives 600.', response: 'Nothing is rejected, and the queue stays short.' },
    { stage: 'Midnight', happens: 'Demand jumps to **2,000 a second**. If everything is accepted, the queue grows by 1,000 every second.', response: 'After ten seconds there would be 10,000 waiting, a ten-second wait, and almost every request would time out. So admit only what can finish in time.' },
    { stage: 'Choose what to drop', happens: 'Of the 2,000: checkout 300, browsing 600, recommendations and prefetch 1,100.', response: 'Keep **checkout and browsing** (900), let 100 recommendations through and reject the other 1,000 quickly. The page still works without them.' },
    { stage: 'Rejected clients retry', happens: 'Three instant retries each would multiply the rejected traffic.', response: 'Return Retry-After, and have clients back off with jitter and a retry budget.' },
    { stage: 'The spike ends', happens: 'Demand falls back to 600 a second.', response: 'Because the queue was bounded, there is no old backlog to work through, so the service is healthy again within seconds.' },
  ],
  moreTables: [
    {
      title: 'Four ways to protect a busy service',
      columns: ['Technique', 'Triggered by', 'Who is slowed', 'Best for'],
      rows: [
        ['Rate limiting', 'One client exceeding its quota', 'That client', 'Fairness and abuse'],
        ['Load shedding', 'The server being overloaded', 'Low-priority requests', 'Sudden spikes'],
        ['Backpressure', 'A consumer falling behind', 'The producer', 'Pipelines and streams'],
        ['Autoscaling', 'Sustained high use', 'Nobody, after a delay', 'Growth that lasts minutes or more'],
      ],
    },
  ],
  simNote: 'One server finishes 100 requests a second. Requests have no priority, and rejected ones never retry.',
};

export const retryGuided: GuidedExtras = {
  scenario: [
    { stage: 'A normal day', happens: 'Checkout calls a payment provider, which usually answers in **200 ms**.', response: 'Each call has a **2 second timeout** and carries an idempotency key.' },
    { stage: 'A brief blip', happens: 'One call fails.', response: 'Retry after a short, random wait with the **same key**. The user never notices, and cannot be charged twice.' },
    { stage: 'The provider hangs', happens: '**100 checkouts a second**, each waiting through three 2 second attempts.', response: 'That is up to 6 seconds each, so about **600 requests** are stuck waiting, holding threads and connections. Retries alone make this worse.' },
    { stage: 'The breaker opens', happens: 'Most recent calls have failed.', response: 'Fail at once without calling. Show “try again shortly” or queue the order. Never pretend a payment succeeded.' },
    { stage: 'Recovery', happens: 'The provider comes back.', response: 'After a pause, let a few **trial calls** through. If they succeed the breaker closes; if not it opens again.' },
  ],
  moreTables: [
    {
      title: 'The three states of a circuit breaker',
      columns: ['State', 'What happens to calls', 'Leaves this state when'],
      rows: [
        ['Closed', 'They pass, and failures are counted', 'The failure rate crosses the threshold: open'],
        ['Open', 'They fail at once', 'A waiting period ends: half-open'],
        ['Half-open', 'A few trial calls pass', 'They succeed: closed. They fail: open'],
      ],
    },
    {
      title: 'Which failures to retry',
      columns: ['Failure', 'Retry?', 'Why'],
      rows: [
        ['Timeout or 503', 'Yes, with backoff and jitter', 'Often temporary'],
        ['429 Too Many Requests', 'Yes, after Retry-After', 'The server said when'],
        ['400 or 404', 'No', 'The same request will fail again'],
        ['Timeout on a payment', 'Only with an idempotency key', 'It may already have happened'],
      ],
    },
  ],
  simNote: 'The breaker stays open for one second, which is shorter than usual, and calls answer instantly, so timeouts and waiting threads are not modelled.',
};
