import type { RichLesson } from '../../types';
import { e, n } from '../notes/dsl';
import { queueBufferGuided, deliveryGuided, partitionedLogGuided } from './guided/queues';

export const queueBufferLesson: RichLesson = {
  everyday: {
    scenario: [
      'At lunch rush, waiters clip tickets to a **rail** faster than the cooks can cook.',
      'Waiters do not stand waiting at the kitchen door; they **carry on taking orders**.',
      'Cooks work through tickets at a **steady pace** and catch up when the rush ends.',
      'If cooks are slower than the **average** order rate, the rail just keeps growing.',
    ],
    mapping: [
      ['Waiter', 'Producer', 1],
      ['Order rail', 'Queue', 2],
      ['Cooks', 'Consumers (workers)', 3],
      ['Lunch rush', 'Traffic burst', 4],
      ['A full rail', 'Capacity limit: reject or block', 5],
    ],
    why: 'It separates how fast work arrives from how fast it is done, which is exactly what a queue does.',
    differs: [
      'Cooks rarely do the same ticket twice. A queue may **redeliver** a message if a worker dies.',
      'Diners see the kitchen. Producers usually **do not know** how long their work will wait.',
      'Queued work can become **useless** if it waits too long.',
    ],
  },
  whatIsIt: ['A **queue** is a buffer of messages between a producer and a consumer.', 'The producer adds work and **moves on**.', 'Workers **pull** work when they have time.', 'It smooths bursts; it does **not** add capacity.'],
  whyNeed: {
    before: ['The caller waits while the slow work happens.', 'A burst overwhelms the service doing the work.'],
    atScale: ['Traffic is spiky, and slow tasks such as emails or image processing pile up.'],
    benefits: ['**Fast responses** to the caller.', '**Absorbs bursts.**', 'Producers and workers can **scale and fail separately**.'],
  },
  steps: [
    { title: 'Producer publishes a message', detail: 'It describes the work to be done and returns to its own job.' },
    { title: 'The queue stores it', detail: 'Messages wait, in roughly arrival order, up to the capacity limit.' },
    { title: 'A worker takes it', detail: 'An idle worker receives the message and it is hidden from others for a while.' },
    { title: 'The worker acknowledges', detail: 'Only after finishing does it confirm, and the message is deleted.' },
    { title: 'Failures go to a dead-letter queue', detail: 'A message that keeps failing is set aside for inspection so it does not block others.' },
  ],
  architecture: {
    caption: 'Producers publish to a queue; workers consume and acknowledge; messages that keep failing go to a dead-letter queue. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('p', 115, 280, 'server', 'Producer', { sub: 'API server' }),
      n('q', 470, 280, 'queue', 'Queue', { sub: 'holds the backlog', tone: 'primary' }),
      n('w', 850, 130, 'cpu', 'Workers', { sub: 'pull and process', tone: 'accent' }),
      n('d', 850, 440, 'trash', 'Dead-letter queue', { sub: 'keeps failures', tone: 'danger' }),
    ],
    edges: [
      e('p', 'q', '1 · publish', { step: 1, flow: true }),
      e('q', 'p', '2 · stored', { step: 2, bend: 120, dashed: true, tone: 'primary' }),
      e('q', 'w', '3 · deliver', { step: 3, flow: true, tone: 'accent' }),
      e('w', 'q', '4 · ack', { step: 4, bend: -100, dashed: true, tone: 'accent' }),
      e('q', 'd', '5 · give up', { step: 5, dashed: true, tone: 'danger' }),
    ],
  },
  components: [
    { name: 'Producer', role: 'Creates messages.' },
    { name: 'Broker / queue', role: 'Stores messages until they are consumed.' },
    { name: 'Consumer', role: 'Does the work.' },
    { name: 'Acknowledgement', role: 'Tells the queue the work is done.' },
    { name: 'Dead-letter queue', role: 'Holds messages that fail repeatedly.' },
  ],
  advantages: ['Quick replies to users.', 'Rides out spikes.', 'Loose coupling between services.'],
  tradeoffPoints: ['Results are **not immediate**.', 'Another component to run and monitor.', 'Duplicates and ordering need thought.', 'A sustained overload makes the backlog grow without end.'],
  whenToUse: ['Work that can happen later: emails, thumbnails, reports.', 'Spiky load in front of a steady backend.'],
  whenNot: ['The caller needs the answer right now.', 'The system is already simple and lightly loaded.'],
  comparison: {
    columns: ['Style', 'Who receives a message', 'Good for', 'Watch out'],
    rows: [
      ['Work queue', 'One of the workers', 'Task processing', 'Ordering is loose'],
      ['Publish / subscribe', 'Every subscriber', 'Announcing events', 'Each subscriber needs capacity'],
      ['Partitioned log', 'One consumer per partition in a group', 'Replayable event streams', 'Partition count caps parallelism'],
    ],
  },
  // Told in stages by guided.scenario.
  example: { title: 'Sign-up emails' },

  takeaways: ['A queue absorbs bursts but does not add capacity.', 'Workers must beat the average arrival rate.', 'Watch the age of the oldest message.', 'Decide what happens when the queue is full or a message keeps failing.'],
  related: [{ slug: 'delivery-guarantees', why: 'What happens when a worker dies.' }, { slug: 'partitioned-logs', why: 'A replayable alternative.' }, { slug: 'load-shedding', why: 'Handling overload.' }],
  tryThis: ['Press **Run** and watch the backlog during each burst.', 'Turn **workers off** for a while, then on, and watch recovery.', 'Raise producer speed until the queue never drains.'],
  guided: queueBufferGuided,
  comparisonTitle: 'Comparing messaging styles',
  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['Arrivals exceed capacity, so it cannot stay small.', 'Right: 120 in and 100 out leaves 20 per second.', 'Nothing speeds up.', 'Nothing here crashes workers.'] },
    { kind: 'Multiple choice', feedback: ['That ignores the 600 ahead in the queue.', 'Right: 600 ÷ 50 = 12 s.', 'Divide depth by throughput.', 'That would be one message per second.'] },
    { kind: 'Scenario', feedback: ['Producer count does not show lag.', 'Right: it shows how far behind the work is.', 'CPU can be low while messages are stuck.', 'Size does not show delay.'] },
  ],
};

export const deliveryLesson: RichLesson = {
  everyday: {
    scenario: [
      'You courier documents and want to be sure they **arrive**.',
      'If you send once and never check, a lost parcel is **gone**.',
      'If you resend until you get a signed receipt, a **lost receipt** causes a second copy.',
      'The client avoids doing the work twice by checking the **reference number**.',
    ],
    mapping: [
      ['Sender', 'Producer', 1],
      ['Parcel with a reference number', 'Message with a unique ID', 2],
      ['Client', 'Consumer', 3],
      ['Signed receipt', 'Acknowledgement', 4],
      ['Ignoring a repeat', 'Deduplication', 5],
    ],
    why: 'It shows why you cannot have “never lost” without also handling “arrived twice”.',
    differs: [
      'Parcels are slow and rarely duplicated. Software retries in milliseconds, so duplicates are **common**.',
      'The client can remember every parcel. A consumer keeps IDs for a **limited window**.',
      'Some effects, such as charging a card, need the dedupe check and the action to happen **together**.',
    ],
  },
  whatIsIt: ['A **delivery guarantee** says how many times a message can reach its consumer.', '**At most once**: may be lost, never repeated.', '**At least once**: never lost, may repeat.', '**Exactly-once effect**: at least once plus an idempotent consumer.'],
  whyNeed: {
    before: ['Assuming the network is reliable silently loses or duplicates work.'],
    atScale: ['Millions of messages make rare failures happen every minute.', 'Many services consume events, and each must cope with repeats on its own.'],
    benefits: ['You choose the trade-off **deliberately**.', 'Payments and orders stay correct.'],
  },
  steps: [
    { title: 'Send with a unique ID', detail: 'The producer attaches an ID that stays the same on retries, and resends until the broker confirms it.' },
    { title: 'Deliver to the consumer', detail: 'The broker hands the message over and keeps it until it is acknowledged.' },
    { title: 'Check the ID', detail: 'The consumer looks up whether it has already processed it. A unique constraint on the ID stops two consumers passing this check at once.' },
    { title: 'If new, do the work', detail: 'Record the ID and the effect in the same database transaction.' },
    { title: 'Acknowledge', detail: 'If the ack is lost, the message is delivered again and the ID check skips it.' },
  ],
  architecture: {
    caption: 'At-least-once delivery, with a consumer that records processed IDs so that a redelivery has no second effect. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('p', 90, 280, 'server', 'Producer', { sub: 'retries', size: 'sm' }),
      n('b', 400, 280, 'layers', 'Broker', { sub: 'redelivers', size: 'sm', tone: 'primary' }),
      n('c', 760, 90, 'cpu', 'Consumer', { sub: 'idempotent', size: 'sm', tone: 'accent' }),
      n('db', 760, 470, 'database', 'Database', { sub: 'IDs and effects', size: 'sm', tone: 'primary' }),
    ],
    edges: [
      e('p', 'b', '1 · send', { step: 1, flow: true }),
      e('b', 'p', undefined, { step: 1, dashed: true, tone: 'primary', bend: 90 }),
      e('b', 'c', '2 · deliver', { step: 2, flow: true, tone: 'accent' }),
      e('c', 'db', '3 · seen it?', { step: 3, dashed: true, bend: 140 }),
      e('c', 'db', '4 · save both', { step: 4, flow: true, tone: 'accent', bend: -140 }),
      e('c', 'b', '5 · ack', { step: 5, dashed: true, tone: 'warn', bend: 90 }),
    ],
  },

  components: [
    { name: 'Message ID', role: 'Identifies one logical message across retries.' },
    { name: 'Retry policy', role: 'When and how often to resend.' },
    { name: 'Acknowledgement', role: 'Confirms processing.' },
    { name: 'Dedupe store', role: 'Remembers processed IDs.' },
  ],
  advantages: ['At-least-once loses nothing.', 'Idempotency makes retries safe.'],
  tradeoffPoints: ['Dedupe storage and lookups cost something.', 'IDs are only kept for a while.', 'Side effects outside your database still need care.', 'Broker “exactly once” features only cover the broker’s own boundary.'],
  whenToUse: ['At most once: metrics where a small loss is fine.', 'At least once with dedupe: orders, payments, emails that matter.'],
  whenNot: ['Do not rely on “exactly once” delivery across unrelated systems.'],
  comparison: {
    columns: ['Guarantee', 'Loses messages?', 'Duplicates?', 'Typical use'],
    rows: [
      ['At most once', 'Possibly', 'No', 'Metrics, telemetry'],
      ['At least once', 'No', 'Possibly', 'Most job queues'],
      ['Effectively once', 'No', 'No visible effect', 'Payments and orders'],
    ],
  },
  // Told in stages by guided.scenario.
  example: { title: 'Charging a card' },

  takeaways: ['A sender cannot tell a lost message from a lost ack.', 'Choose between losing and repeating.', 'Make consumers idempotent.', 'Ordering is a separate guarantee.'],
  related: [{ slug: 'idempotency-and-outbox', why: 'Making retries safe in detail.' }, { slug: 'queues-as-buffers', why: 'Where messages wait.' }, { slug: 'retries-and-circuit-breakers', why: 'How to retry politely.' }],
  tryThis: ['Send with **at most once** and count lost orders.', 'Switch to **at least once** and look for double charges.', 'Add **dedupe** and send again.'],
  guided: deliveryGuided,
  comparisonTitle: 'Comparing guarantees',
  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['No ack means the broker will send it again.', 'Right: the consumer must tolerate the repeat.', 'The broker only deletes after an ack.', 'It returns to the same queue or topic.'] },
    { kind: 'Multiple choice', feedback: ['Adding twice adds twice.', 'Right: setting the same value again changes nothing.', 'A second append adds a second row.', 'A second increment counts twice.'] },
    { kind: 'Scenario', feedback: ['Right: cheapest when small loss is fine.', 'Far more machinery than analytics needs.', 'Two-phase commit is for atomic multi-database changes.', 'That concerns database copies.'] },
  ],
};

export const partitionedLogLesson: RichLesson = {
  everyday: {
    scenario: [
      'A bank sends each account to **one counter**, which calls tokens in order.',
      'Two transactions for the same account never jump each other.',
      'Each counter has **one teller** at a time.',
      'Hiring more tellers than counters leaves someone **idle**.',
    ],
    mapping: [
      ['Account number', 'Message key', 1],
      ['Counters', 'Partitions', 2],
      ['Token numbers', 'Offsets', 3],
      ['Tellers', 'Consumers in a group', 4],
      ['A spare teller', 'Idle consumer', 5],
    ],
    why: 'It shows how you can work in parallel and still keep order for each key.',
    differs: [
      'A served token is finished. A log **keeps** messages so they can be read again.',
      'Tellers choose no order across counters; there is **no global order** across partitions.',
      'Counters do not move. Partitions are **reassigned** when consumers join or leave, pausing work briefly.',
    ],
  },
  whatIsIt: ['A **partitioned log** is an append-only record split into partitions.', 'The **key** picks the partition.', 'Each consumer group tracks its own **offset**.', 'Messages are kept for a set time, not deleted on read.'],
  whyNeed: {
    before: ['One queue with one consumer is slow.', 'Adding consumers to a plain queue loses per-key order.'],
    atScale: ['Huge event streams need parallel readers, and several teams want the same data.'],
    benefits: ['**Parallelism** with per-key order.', '**Replay** history.', 'Many independent consumer groups.'],
  },
  steps: [
    { title: 'Producer chooses a partition', detail: 'By hashing the message key.' },
    { title: 'Append to the log', detail: 'The message gets the next offset in that partition.' },
    { title: 'Assign partitions', detail: 'Each partition goes to one consumer in the group.' },
    { title: 'Read and commit', detail: 'Consumers read in order and record how far they got.' },
    { title: 'Replay if needed', detail: 'A new group, or a fix, can start from an earlier offset.' },
  ],
  architecture: {
    caption: 'A keyed producer appends to partitions; a consumer group shares them; another group can read the same data independently. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('p', 115, 280, 'server', 'Producer', { sub: 'key = order id' }),
      n('log', 450, 280, 'queue', 'Partitions', { sub: 'P0, P1, P2', tone: 'primary' }),
      n('g1', 850, 130, 'cpu', 'Group: orders', { sub: 'one per partition', tone: 'accent' }),
      n('g2', 850, 440, 'gauge', 'Group: analytics', { sub: 'own offsets', tone: 'warn' }),
    ],
    edges: [
      e('p', 'log', '1 · by key', { step: 1, flow: true }),
      e('log', 'p', '2 · offset', { step: 2, bend: 120, dashed: true, tone: 'primary' }),
      e('log', 'g1', '3 · assign', { step: 3, tone: 'accent' }),
      e('log', 'g1', undefined, { step: 4, flow: true, tone: 'accent', bend: -90 }),
      e('g1', 'log', '4 · commit', { step: 4, bend: -100, dashed: true, tone: 'accent' }),
      e('log', 'g2', '5 · replay', { step: 5, dashed: true, tone: 'warn' }),
    ],
  },
  components: [
    { name: 'Topic', role: 'A named stream of messages.' },
    { name: 'Partition', role: 'An ordered slice of a topic.' },
    { name: 'Offset', role: 'A message’s position in a partition.' },
    { name: 'Consumer group', role: 'Consumers that share the work.' },
    { name: 'Retention', role: 'How long messages are kept.' },
  ],
  advantages: ['High throughput.', 'Ordering per key.', 'Replay and multiple readers.'],
  tradeoffPoints: ['No order across partitions.', 'Partition count limits parallelism.', 'Hot keys make hot partitions.', 'Rebalancing pauses consumption.'],
  whenToUse: ['Event streams several services read.', 'You need to replay or reprocess.'],
  whenNot: ['Simple background jobs where a work queue is enough.', 'You need a single global order at high throughput.'],
  comparison: {
    columns: ['Property', 'Work queue', 'Partitioned log', 'Why it matters'],
    rows: [
      ['After reading', 'Message deleted', 'Message kept', 'Replay'],
      ['Ordering', 'Loose', 'Per partition', 'Related events'],
      ['Scaling readers', 'Add workers', 'Up to partition count', 'Capacity planning'],
    ],
  },
  // Told in stages by guided.scenario.
  example: { title: 'Order events' },

  takeaways: ['Order holds within a partition only.', 'One consumer per partition in a group.', 'Messages stay after being read.', 'Watch consumer lag.'],
  related: [{ slug: 'queues-as-buffers', why: 'The simpler alternative.' }, { slug: 'partitioning', why: 'The same idea for data.' }, { slug: 'delivery-guarantees', why: 'Duplicates still happen.' }],
  tryThis: ['Set consumers above partitions and find the idle ones.', 'Set too few consumers and watch lag grow.', 'Find the smallest setup that keeps up.'],
  guided: partitionedLogGuided,
  comparisonTitle: 'Queue versus log',
  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['Only 6 partitions exist to hand out.', 'Right: 10 minus 6.', 'Some consumers do get work.', 'Not all can be idle.'] },
    { kind: 'Multiple choice', feedback: ['Keys do not compress.', 'Right: same key, same partition, same order.', 'The opposite happens.', 'Retention is separate.'] },
    { kind: 'Scenario', feedback: ['Logs do not delete on read.', 'Right: start from an old offset.', 'They can read history.', 'Delivery mode is unrelated.'] },
  ],
};
