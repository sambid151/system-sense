import type { GuidedExtras } from '../../../types';

export const queueBufferGuided: GuidedExtras = {
  scenario: [
    { stage: 'A normal day', happens: '**10 sign-ups a second**, each needing a welcome email. Four workers send 5 emails a second each.', response: 'The workers can do 20 a second, so the queue stays almost empty and users get their reply at once.' },
    { stage: 'A marketing campaign', happens: 'Sign-ups jump to **100 a second** for ten minutes.', response: 'Nothing fails, but 80 messages a second pile up: **48,000** after ten minutes, which takes 80 minutes more to clear. Add workers if emails must arrive sooner.' },
    { stage: 'The email provider is down', happens: 'For five minutes every send fails, and about 3,000 messages wait.', response: 'Pause or slow the workers instead of burning through retries. When it returns, the spare 10 a second clears the backlog in about five minutes.' },
    { stage: 'One message always fails', happens: 'A broken email address makes the same message fail every time.', response: 'After a few attempts it moves to the **dead-letter queue**, so it stops wasting workers. Alert when that queue is not empty.' },
    { stage: 'A worker dies mid-send', happens: 'The email went out but the message was never acknowledged.', response: 'The message reappears and another worker takes it. Record what has been sent so the user does not get it twice.' },
  ],
  moreTables: [
    {
      title: 'What to do when the queue is full',
      columns: ['Choice', 'What happens', 'Good when', 'Cost'],
      rows: [
        ['Reject new messages', 'The producer gets an error', 'The caller can retry or tell the user', 'Visible failures'],
        ['Block the producer', 'The producer slows down', 'Producers can safely wait', 'The slowness spreads upstream'],
        ['Drop the oldest', 'Old work is thrown away', 'Only fresh data matters, such as live positions', 'Data is lost'],
        ['Let it grow', 'The backlog keeps building', 'Bursts are short and bounded', 'Memory or disk runs out in the end'],
      ],
    },
  ],
  simNote: 'A full queue simply drops new messages. There are no acknowledgements, redeliveries or dead-letter queue.',
};

export const deliveryGuided: GuidedExtras = {
  scenario: [
    { stage: 'An order is placed', happens: 'The order service publishes “charge order 8841”.', response: 'The ID is part of the message and stays the same on every retry.' },
    { stage: 'The payment service charges', happens: 'It calls an outside payment provider.', response: 'It passes the order ID as an **idempotency key**, then records the result in its own database.' },
    { stage: 'It crashes before saving', happens: 'The card was charged, but nothing was recorded or acknowledged.', response: 'The message is delivered again. The provider recognises the key and returns the **first result** instead of charging twice.' },
    { stage: 'The acknowledgement is lost', happens: 'The work is saved, but the broker does not know.', response: 'On redelivery the service finds the ID, skips the charge and acknowledges again.' },
    { stage: 'A message can never succeed', happens: 'The order refers to a card that no longer exists.', response: 'After a few attempts, move it to a dead-letter queue, mark the order as failed and tell someone.' },
  ],
  moreTables: [
    {
      title: 'Where duplicates come from',
      columns: ['Cause', 'What happens', 'Defence'],
      rows: [
        ['The broker’s confirmation is lost', 'The producer sends the same message again', 'A stable message ID, or an idempotent producer'],
        ['The consumer crashes before acknowledging', 'The message is delivered again', 'Record the ID together with the effect'],
        ['The consumer is slower than the timeout', 'A second consumer starts the same work', 'Extend the timeout, and keep a unique constraint on the ID'],
      ],
    },
  ],
  simNote: 'It loses messages and acknowledgements at random and retries up to 12 times. Consumers never crash halfway, and the dedupe list is never cleared.',
};

export const partitionedLogGuided: GuidedExtras = {
  scenario: [
    { stage: 'Order events', happens: '**900 events a second**, and each consumer can handle 100.', response: 'Create a topic with **12 partitions**, keyed by order ID, so each order’s events stay in order.' },
    { stage: 'Nine consumers look enough', happens: '9 × 100 equals 900, but 12 partitions do not divide evenly by 9.', response: 'Three consumers get two partitions, 150 a second each, and their lag grows. Run **12 consumers** at 75 each.' },
    { stage: 'A consumer crashes', happens: 'Its partition moves to another consumer, which now has 150 a second.', response: 'Lag builds until a replacement joins. Consumption also pauses briefly while partitions are reassigned.' },
    { stage: 'Analytics wants the data', happens: 'A new team needs last week’s events.', response: 'They add their own **consumer group** and start from an old offset. The order workers are not affected, if retention is long enough.' },
    { stage: 'Traffic outgrows 12 partitions', happens: 'A thirteenth consumer would sit idle.', response: 'Adding partitions changes which partition a key maps to, so order can break across the change. Choose the count with room to grow.' },
  ],
  moreTables: [
    {
      title: 'Choosing the message key',
      columns: ['Key', 'Order you keep', 'Load spread', 'Watch out for'],
      rows: [
        ['Order ID', 'Events of one order', 'Even', 'No order across a customer’s orders'],
        ['Customer ID', 'Everything for one customer', 'Uneven', 'A very large customer makes a hot partition'],
        ['No key', 'None', 'Even', 'Related events can be processed out of order'],
      ],
    },
  ],
  simNote: 'Every partition receives the same rate. It shows assignment and lag only: no offsets, rebalancing pause or hot keys.',
};
