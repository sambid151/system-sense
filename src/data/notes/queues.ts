import type { ConceptNotes } from '../../types';
import { e, n } from './dsl';

export const queueNotes: Record<string, ConceptNotes> = {
  'queues-as-buffers': {
    explanation: [
      {
        heading: 'What a queue buys you',
        points: [
          'It **decouples** how fast work arrives from how fast it is done.',
          'Producers **enqueue and move on**; consumers pull work when they are ready.',
          'Bursts become “the queue is a bit longer” instead of errors, and each side can scale or fail on its own.',
        ],
      },
      {
        heading: 'Sizing it',
        points: [
          'Consumers must beat the **average** arrival rate, or the queue grows forever.',
          'Capacity must hold the **excess of the biggest burst**.',
          '**Little’s Law**: items waiting = arrival rate × waiting time. 600 queued at 50/s means 12 s of waiting.',
        ],
      },
      {
        heading: 'Running it',
        points: [
          'Watch **queue depth** and the **age of the oldest message**.',
          '**Unbounded** queues hide overload until memory runs out.',
          'A **bounded** queue forces a choice when full: block producers, reject new work, or drop the oldest.',
        ],
      },
    ],
    analogyScene: {
      caption: 'During the rush, tickets pile up on the rail; the cooks keep a steady pace and clear it once the rush ends.',
      nodes: [
        n('rush', 140, 90, '🔥', 'Lunch rush', { sub: 'orders arrive in bursts', tone: 'warn' }),
        n('waiters', 140, 310, '🤵', 'Waiters', { sub: 'take orders and move on' }),
        n('rail', 490, 310, '🧾', 'Order rail', { sub: 'tickets wait in line', chips: ['#41', '#42', '#43', '#44', '#45'], tone: 'primary' }),
        n('cooks', 840, 310, '👩‍🍳', 'Cooks', { sub: 'a steady pace', tone: 'accent' }),
        n('full', 840, 90, '⛔', 'Rail full?', { sub: 'stop taking new orders', tone: 'muted' }),
      ],
      edges: [
        e('rush', 'waiters'),
        e('waiters', 'rail', 'fast in a rush', { flow: true }),
        e('rail', 'cooks', 'steady', { flow: true, tone: 'accent' }),
        e('rail', 'full', 'if it overflows', { dashed: true, tone: 'muted' }),
      ],
    },
    conceptScene: {
      caption: 'Producers enqueue quickly during the burst; four workers drain at 24 msg/s, faster than the 20 msg/s average.',
      nodes: [
        n('burst', 140, 90, 'zap', 'Traffic burst', { sub: '40 msg/s for 3 s', tone: 'warn' }),
        n('producers', 140, 310, 'server', 'Producers', { sub: 'API servers enqueue and return' }),
        n('queue', 490, 310, 'queue', 'Queue', { sub: 'absorbs the burst', chips: ['m41', 'm42', 'm43', 'm44', 'm45'], tone: 'primary' }),
        n('workers', 840, 310, 'cpu', 'Workers', { sub: '4 × 6 msg/s = 24/s', tone: 'accent' }),
        n('full', 840, 90, 'alert', 'Queue full', { sub: 'reject or block producers', tone: 'muted' }),
      ],
      edges: [
        e('burst', 'producers'),
        e('producers', 'queue', 'enqueue', { flow: true }),
        e('queue', 'workers', 'pull', { flow: true, tone: 'accent' }),
        e('queue', 'full', 'at capacity', { dashed: true, tone: 'muted' }),
      ],
    },
  },

  'delivery-guarantees': {
    explanation: [
      {
        heading: 'The core problem',
        points: [
          'Over a network, a sender **cannot tell** a lost message from a lost acknowledgement.',
          'So it must choose: never resend (may lose) or resend until acked (may duplicate).',
        ],
      },
      {
        heading: 'The three guarantees',
        points: [
          '**At-most-once**: send once, no retries. Can lose, never duplicates. Fine for metrics.',
          '**At-least-once**: retry until acked. Never loses, but a lost ack causes a duplicate.',
          '**Exactly-once effect** = at-least-once delivery + an **idempotent consumer**.',
        ],
      },
      {
        heading: 'Making the consumer idempotent',
        points: [
          'Store **processed message IDs** and skip repeats (keep them for a sensible window).',
          'Prefer operations that are harmless to repeat: “**set** status to PAID” rather than “**add** ₹100”.',
          '**Ordering** is separate: keep per-key order by sending a key’s messages through one partition.',
        ],
      },
    ],
    analogyScene: {
      caption: 'You resend until you get a signed receipt. If only the receipt was lost, the client spots the repeated reference number and ignores it.',
      nodes: [
        n('you', 140, 270, '🧑', 'You', { sub: 'resend until signed' }),
        n('courier', 500, 100, '📦', 'Courier', { sub: 'parcel ref #101', tone: 'primary' }),
        n('client', 860, 270, '🏢', 'Client office', { sub: 'checks the reference', chips: ['#101 ✓', '#101 again: ignored'], tone: 'accent' }),
        n('receipt', 500, 430, '✍️', 'Signed receipt', { sub: 'can get lost too', tone: 'warn' }),
      ],
      edges: [
        e('you', 'courier', 'send', { flow: true }),
        e('courier', 'client', 'deliver', { flow: true }),
        e('client', 'receipt', 'receipt', { dashed: true }),
        e('receipt', 'you', 'lost? resend', { dashed: true, tone: 'warn' }),
      ],
    },
    conceptScene: {
      caption: 'At-least-once delivery may hand the consumer msg-101 twice; it remembers processed IDs, so the effect happens once.',
      nodes: [
        n('producer', 140, 270, 'server', 'Producer', { sub: 'retries until acked' }),
        n('broker', 500, 100, 'layers', 'Broker', { sub: 'msg-101', tone: 'primary' }),
        n('consumer', 860, 270, 'cpu', 'Consumer', { sub: 'skips IDs it has seen', chips: ['msg-101 ✓', 'msg-101 dup ✗'], tone: 'accent' }),
        n('ack', 500, 430, 'check', 'Ack', { sub: 'may be lost', tone: 'warn' }),
      ],
      edges: [
        e('producer', 'broker', 'publish', { flow: true }),
        e('broker', 'consumer', 'deliver', { flow: true }),
        e('consumer', 'ack', 'ack', { dashed: true }),
        e('ack', 'producer', 'no ack? redeliver', { dashed: true, tone: 'warn' }),
      ],
    },
  },

  'partitioned-logs': {
    explanation: [
      {
        heading: 'What a partitioned log is',
        points: [
          'An **append-only** sequence of messages, split into **partitions**.',
          'The **message key** picks the partition, so all messages for one key stay **in order**.',
          'Messages are **kept after reading**: consumers track an **offset** and can rewind to replay.',
        ],
      },
      {
        heading: 'Consumer groups',
        points: [
          'Each partition goes to **exactly one consumer** in a group.',
          'More consumers than partitions leaves some **idle**; partitions cap parallelism.',
          'Fewer consumers means some read several partitions, and their **lag** grows if they cannot keep up.',
        ],
      },
      {
        heading: 'Choosing partitions',
        points: [
          'The partition count is a **long-term decision**: it sets maximum parallelism.',
          '**Hot keys** still create hot partitions.',
          'Watch **consumer lag** (newest offset − committed offset) per partition.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Each counter calls its own tokens in order and has one teller. A fourth teller has no counter to staff, so they stand idle.',
      height: 600,
      nodes: [
        n('cust', 130, 240, '👥', 'Customers', { sub: 'sorted by account number' }),
        n('c1', 470, 80, '🪟', 'Counter 1', { chips: ['T1', 'T2', 'T3'] }),
        n('c2', 470, 240, '🪟', 'Counter 2', { chips: ['T1', 'T2'] }),
        n('c3', 470, 400, '🪟', 'Counter 3', { chips: ['T1', 'T2', 'T3', 'T4'] }),
        n('t1', 840, 80, '🧑‍💼', 'Teller 1', { tone: 'accent' }),
        n('t2', 840, 240, '🧑‍💼', 'Teller 2', { tone: 'accent' }),
        n('t3', 840, 400, '🧑‍💼', 'Teller 3', { tone: 'accent' }),
        n('t4', 840, 535, '🧍', 'Teller 4', { sub: 'no counter left: idle', tone: 'muted' }),
      ],
      edges: [
        e('cust', 'c1', undefined, { flow: true }),
        e('cust', 'c2', 'by account', { flow: true }),
        e('cust', 'c3', undefined, { flow: true }),
        e('c1', 't1', 'in order', { tone: 'accent' }),
        e('c2', 't2', undefined, { tone: 'accent' }),
        e('c3', 't3', undefined, { tone: 'accent' }),
      ],
    },
    conceptScene: {
      caption: 'Three partitions, three busy consumers. Consumer 4 gets no partition: adding consumers beyond the partition count adds nothing.',
      height: 600,
      nodes: [
        n('producer', 130, 240, 'server', 'Producer', { sub: 'key = order_id' }),
        n('p0', 470, 80, 'queue', 'Partition 0', { chips: ['0', '1', '2'] }),
        n('p1', 470, 240, 'queue', 'Partition 1', { chips: ['0', '1'] }),
        n('p2', 470, 400, 'queue', 'Partition 2', { chips: ['0', '1', '2', '3'] }),
        n('k1', 840, 80, 'cpu', 'Consumer 1', { tone: 'accent' }),
        n('k2', 840, 240, 'cpu', 'Consumer 2', { tone: 'accent' }),
        n('k3', 840, 400, 'cpu', 'Consumer 3', { tone: 'accent' }),
        n('k4', 840, 535, 'cpu', 'Consumer 4', { sub: 'no partition: idle', tone: 'muted' }),
      ],
      edges: [
        e('producer', 'p0', undefined, { flow: true }),
        e('producer', 'p1', 'hash(key)', { flow: true }),
        e('producer', 'p2', undefined, { flow: true }),
        e('p0', 'k1', 'offsets in order', { tone: 'accent' }),
        e('p1', 'k2', undefined, { tone: 'accent' }),
        e('p2', 'k3', undefined, { tone: 'accent' }),
      ],
    },
  },
};
