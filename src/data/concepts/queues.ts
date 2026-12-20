import type { ConceptBase } from '../../types';

export const queueConcepts: ConceptBase[] = [
  {
    slug: 'queues-as-buffers',
    moduleSlug: 'queues',
    title: 'Queues as buffers',
    level: 'Beginner',
    minutes: 10,
    summary: 'Put a queue between a bursty producer and a steady consumer, so spikes wait in line instead of knocking the consumer over.',
    analogy: {
      title: 'A restaurant’s order rail',
      story:
        'At lunch rush, waiters clip order tickets to a rail above the kitchen faster than the cooks can work. The rail lets the waiters keep taking orders without waiting at the kitchen door, and the cooks work through tickets at their own pace. As long as the rush ends and the cooks are a bit faster than the average order rate, the rail empties. If the cooks are slower than the average, the rail just keeps getting longer.',
      mapping: [
        ['Waiters taking orders', 'Producers'],
        ['Order rail with tickets', 'Message queue'],
        ['Cooks', 'Consumers (workers)'],
        ['Lunch rush', 'Traffic burst'],
        ['Rail full: “no more orders”', 'Queue capacity reached: messages rejected'],
      ],
      breaksDown:
        'Diners waiting for food will eventually walk out. Queued messages often have deadlines too, and a long queue can mean answers arrive after anyone cares.',
    },
    keyPoints: [
      'Queues absorb bursts; they do not create capacity.',
      'Consumers must beat the average arrival rate, or the queue grows forever.',
      'Capacity must hold the excess of the largest expected burst.',
      'Monitor oldest-message age, not just depth.',
      'Little’s Law: L = λ × W.',
    ],
    tradeoffs: [
      { option: 'Large queue', pros: 'Rarely drops work during bursts.', cons: 'Work can wait so long it is useless; hides overload.' },
      { option: 'Small queue', pros: 'Fails fast and keeps latency low.', cons: 'Rejects work during normal bursts.' },
      { option: 'Autoscale consumers on depth', pros: 'Matches capacity to demand.', cons: 'Scaling lag; downstream systems must handle more consumers.' },
    ],
    realWorld: ['Amazon SQS, RabbitMQ and Redis Streams are common work queues.', 'Email sending, image processing and order fulfilment usually run behind queues.'],
    simId: 'queue-buffer',
    quiz: [
      {
        question: 'Messages arrive at 120/s on average; 10 workers each process 10/s. What happens over an hour?',
        options: ['The queue stays small', 'The queue grows by about 20 messages every second until it overflows', 'Messages are processed faster', 'Workers crash'],
        answer: 1,
        explanation: 'Capacity is 100/s against an average of 120/s, so 20/s pile up. No buffer size fixes a sustained shortfall.',
      },
      {
        question: 'A queue holds 600 messages and consumers handle 50/s. By Little’s Law, how long does a new message wait?',
        options: ['About 1 s', 'About 12 s', 'About 60 s', 'About 600 s'],
        answer: 1,
        explanation: 'Waiting time ≈ depth ÷ throughput = 600 ÷ 50 = 12 seconds.',
      },
      {
        question: 'Which metric best warns that consumers are falling behind?',
        options: ['Number of producers', 'Age of the oldest message in the queue', 'CPU of the broker', 'Message size'],
        answer: 1,
        explanation: 'Oldest-message age directly shows how stale the work is getting, whatever the throughput.',
      },
    ],
  },
  {
    slug: 'delivery-guarantees',
    moduleSlug: 'queues',
    title: 'Delivery guarantees',
    level: 'Intermediate',
    minutes: 12,
    summary: 'At-most-once may lose messages, at-least-once may duplicate them, and “exactly once” really means at-least-once plus idempotent processing.',
    analogy: {
      title: 'Sending a courier parcel',
      story:
        'You courier documents to a client. If you send once and never check, a lost parcel is simply gone. If you keep resending until you get a signed receipt, the client might receive two copies when the receipt, not the parcel, went missing. The client avoids double work by checking the reference number on each parcel and ignoring ones they already have.',
      mapping: [
        ['Send once and hope', 'At-most-once delivery'],
        ['Resend until a signed receipt', 'At-least-once delivery (retry until ack)'],
        ['Receipt lost in the post', 'Lost acknowledgement'],
        ['Reference number on the parcel', 'Message ID / idempotency key'],
        ['Client ignores duplicates', 'Deduplicating (idempotent) consumer'],
      ],
      breaksDown:
        'Couriers are slow enough that duplicates are rare. In software, retries happen in milliseconds and in bulk, so duplicates are a normal, frequent event, not an edge case.',
    },
    keyPoints: [
      'A sender cannot distinguish a lost message from a lost ack.',
      'At-most-once loses; at-least-once duplicates.',
      'Exactly-once effect = at-least-once delivery + idempotent consumer.',
      'Deduplication needs a stored set of processed IDs with a sensible retention window.',
    ],
    tradeoffs: [
      { option: 'At-most-once', pros: 'Simple, no duplicates, lowest latency.', cons: 'Loses messages: fine for metrics, not for payments.' },
      { option: 'At-least-once', pros: 'No message loss.', cons: 'Consumers must cope with duplicates.' },
      { option: 'Transactional / exactly-once features', pros: 'Broker handles dedupe inside its own boundary.', cons: 'Only within that system; side effects outside it still need idempotency.' },
    ],
    realWorld: ['Kafka offers idempotent producers and transactions within Kafka.', 'Stripe’s API accepts an Idempotency-Key header so retried charges are safe.'],
    simId: 'delivery-guarantees',
    quiz: [
      {
        question: 'A consumer processed a message but crashed before acknowledging it. Under at-least-once, what happens?',
        options: ['The message is lost', 'The message is redelivered and processed again', 'The broker deletes it', 'It is sent to a different topic'],
        answer: 1,
        explanation: 'No ack means the broker assumes failure and redelivers, so the consumer must handle the duplicate.',
      },
      {
        question: 'Which operation is naturally idempotent?',
        options: ['Add ₹100 to the balance', 'Set the order status to SHIPPED', 'Append a row to the log', 'Increment the view counter'],
        answer: 1,
        explanation: 'Setting a value to the same result twice changes nothing the second time. Adding, appending and incrementing are not idempotent.',
      },
      {
        question: 'Which delivery mode is acceptable for page-view analytics where losing 0.1% is fine?',
        options: ['At-most-once', 'Exactly-once transactions', 'Two-phase commit', 'Synchronous replication'],
        answer: 0,
        explanation: 'If occasional loss is acceptable, at-most-once is the cheapest and simplest choice.',
      },
    ],
  },
  {
    slug: 'partitioned-logs',
    moduleSlug: 'queues',
    title: 'Partitioned logs',
    level: 'Intermediate',
    minutes: 12,
    summary: 'A log split into partitions lets many consumers read in parallel while keeping order within each partition.',
    analogy: {
      title: 'Bank counters with token numbers',
      story:
        'A bank sorts customers into counters by account number, and each counter calls tokens in order. Customers for the same account always go to the same counter, so their transactions never jump the queue. Adding a teller only helps if there is a counter for them to staff. A ninth teller with eight counters just stands around.',
      mapping: [
        ['Counters', 'Partitions of a topic'],
        ['Token numbers called in order', 'Offsets read in order within a partition'],
        ['Account number decides the counter', 'Message key decides the partition'],
        ['Tellers', 'Consumers in a consumer group'],
        ['Extra teller with no counter', 'Idle consumer'],
      ],
      breaksDown:
        'A token is gone once served. In a log, messages stay after they are read, so new consumers can replay history from any offset.',
    },
    keyPoints: [
      'Ordering is guaranteed per partition, not across the whole topic.',
      'One partition goes to one consumer in a group: partitions cap parallelism.',
      'The message key picks the partition, so the same key stays in order.',
      'Logs keep data after reading, so replay and multiple independent consumers are cheap.',
      'Watch consumer lag per partition.',
    ],
    tradeoffs: [
      { option: 'Few partitions', pros: 'Less overhead, simpler ordering.', cons: 'Low maximum parallelism.' },
      { option: 'Many partitions', pros: 'High parallelism and room to grow.', cons: 'More files, open handles and rebalancing time.' },
      { option: 'Keyed vs unkeyed messages', pros: 'Keys give per-entity order.', cons: 'Keys can create hot partitions; unkeyed spreads evenly but has no order.' },
    ],
    realWorld: ['Kafka topics are split into partitions and consumed through consumer groups.', 'Event sourcing and change-data-capture pipelines rely on replayable logs.'],
    simId: 'partitioned-log',
    quiz: [
      {
        question: 'A topic has 6 partitions and the consumer group has 10 consumers. How many are idle?',
        options: ['0', '4', '6', '10'],
        answer: 1,
        explanation: 'Each partition has one consumer in the group, so only 6 of the 10 consumers get work.',
      },
      {
        question: 'Why use the order ID as the message key?',
        options: ['To compress messages', 'So every event for that order lands in one partition and stays in order', 'To spread one order across partitions', 'To make messages expire'],
        answer: 1,
        explanation: 'The key decides the partition, and order is kept within a partition, so “created → paid → shipped” arrive in sequence.',
      },
      {
        question: 'A new analytics service needs last week’s events. Why is a log a good fit?',
        options: ['Logs delete messages after reading', 'Logs keep messages, so the service can start from an old offset and replay', 'Logs deliver only new messages', 'Logs require exactly-once'],
        answer: 1,
        explanation: 'Unlike a work queue, a log retains messages for a configured period, so new consumers can read history independently.',
      },
    ],
  },
];
