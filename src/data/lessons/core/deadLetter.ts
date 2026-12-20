import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const deadLetterLesson: RichLesson = {
  everyday: {
    scenario: [
      'A postman cannot deliver a letter.',
      'He **tries a few more times**, in case someone was just out.',
      'Then it goes into a **return tray**, and he carries on with his round.',
      'A clerk looks through the tray, fixes what can be fixed and sends it again.',
    ],
    mapping: [
      ['A letter', 'Message', 1],
      ['The postman', 'Consumer', 2],
      ['Trying again', 'Retry', 3],
      ['The return tray', 'Dead-letter queue', 4],
      ['The clerk checking it', 'Operator fixing and replaying', 5],
    ],
    why: 'One undeliverable item should neither stop the round nor be thrown away.',
    differs: [
      'A clerk notices a full tray. A dead-letter queue fills **silently** unless something alerts.',
      'Letters are independent. Replaying messages later can put them **out of order**.',
      'A bad address is one letter. A software bug can make **every** message fail at once.',
    ],
  },

  whatIsIt: [
    'A **dead-letter queue** (DLQ) holds messages that could not be processed.',
    'A **maximum number of attempts** decides when to give up.',
    'A **poison message** is one that fails every time it is tried.',
    'Messages there are kept, with the error, until someone deals with them.',
  ],

  whyNeed: {
    before: ['A failing message is retried for ever, or thrown away.', 'Either the queue stalls or data disappears.'],
    atScale: ['Among millions of messages, some will be malformed.', 'One poison message can block everything behind it in order.'],
    benefits: ['The queue **keeps moving**.', 'Nothing is **silently lost**.', 'Failures are collected **with their errors** for debugging.'],
  },

  steps: [
    { title: 'Take a message', detail: 'The queue hands it to a consumer.' },
    { title: 'Success: acknowledge', detail: 'The message is removed for good.' },
    { title: 'Failure: retry', detail: 'It goes back to be tried again, ideally after a growing delay.' },
    { title: 'Too many attempts: set aside', detail: 'It moves to the dead-letter queue and the consumer carries on.' },
    { title: 'Inspect and replay', detail: 'Someone fixes the data or the bug, then sends the message back to the main queue.' },
  ],

  architecture: {
    caption: 'Good messages leave after step 2. Only repeated failures reach the dead-letter queue. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('q', 110, 200, 'queue', 'Main queue', { sub: 'messages', size: 'sm' }),
      n('c', 500, 200, 'cpu', 'Consumer', { sub: 'processes', tone: 'primary', size: 'sm' }),
      n('dlq', 500, 450, 'inbox', 'Dead letters', { sub: 'after N tries', tone: 'warn', size: 'sm' }),
      n('op', 850, 450, 'search', 'Operator', { sub: 'fixes and replays', size: 'sm' }),
    ],
    edges: [
      e('q', 'c', '1 · deliver', { step: 1, flow: true }),
      e('c', 'q', '2 · ack', { step: 2, dashed: true, tone: 'accent', bend: 110 }),
      e('c', 'q', '3 · retry', { step: 3, dashed: true, tone: 'warn', bend: -120 }),
      e('c', 'dlq', '4 · give up', { step: 4, flow: true, tone: 'danger' }),
      e('op', 'dlq', '5 · inspect', { step: 5, dashed: true }),
      e('dlq', 'q', '5 · replay', { step: 5, flow: true, tone: 'accent' }),
    ],
  },

  components: [
    { name: 'Attempt limit', role: 'How many tries before giving up.' },
    { name: 'Backoff', role: 'The growing delay between tries.' },
    { name: 'Dead-letter queue', role: 'Keeps failed messages and why they failed.' },
    { name: 'Alert', role: 'Tells a person that messages are arriving there.' },
    { name: 'Replay tool', role: 'Sends fixed messages back.' },
  ],

  advantages: ['One bad message cannot block the rest.', 'Failed work is preserved.', 'Debugging is easier with the evidence in one place.'],
  tradeoffPoints: [
    'Someone has to **look at it** and act.',
    'Replaying can **break ordering**.',
    'It can **hide** a systemic bug as a quiet backlog.',
    'Replayed messages may run twice, so consumers must be **idempotent**.',
  ],
  whenToUse: ['Any queue carrying work that matters.', 'Ordered streams where one bad item would stall the rest.', 'Integrations that receive data you do not control.'],
  whenNot: ['Disposable data such as sampled metrics.', 'When later messages must never run before an earlier one succeeds: pause instead.', 'As a substitute for fixing the cause.'],

  comparison: {
    columns: ['On repeated failure', 'Queue keeps moving?', 'Message kept?', 'Cost'],
    rows: [
      ['Retry for ever', 'No', 'Yes', 'Everything behind it waits'],
      ['Drop it', 'Yes', 'No', 'Silent data loss'],
      ['Dead-letter it', 'Yes', 'Yes', 'Someone has to act'],
    ],
  },

  example: { title: 'Order processing' },

  takeaways: [
    'Limit attempts and keep what fails.',
    'Retry temporary errors with backoff.',
    'Alert on the dead-letter queue.',
    'Replay carefully and make it safe to repeat.',
    'A sudden flood usually means a bug, not bad data.',
  ],

  related: [
    { slug: 'queues-as-buffers', why: 'Where messages wait.' },
    { slug: 'retries-and-circuit-breakers', why: 'How to retry politely.' },
    { slug: 'delivery-guarantees', why: 'Replays can duplicate.' },
    { slug: 'partitioned-logs', why: 'Where one bad record can stall a partition.' },
  ],

  tryThis: ['Allow **unlimited** attempts and watch the queue block.', 'Limit attempts **without** a dead-letter queue.', 'Turn the **dead-letter queue** on.'],
  comparisonTitle: 'What to do when a message keeps failing',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'Right after a release, thousands of messages a minute land in the dead-letter queue. What is the best first step?',
      options: ['Roll back or pause the consumers, fix the bug, then replay', 'Delete the dead-letter queue', 'Raise the attempt limit to a thousand', 'Add more consumers'],
      answer: 0,
      explanation: 'A sudden flood points to the code, not the data. Stop making it worse, keep the messages, and replay once fixed.',
      feedback: ['Right: the messages are probably fine.', 'That throws the work away.', 'It only retries the bug more often.', 'More consumers fail faster.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'A normal day', happens: 'Orders are processed from a queue, **100 a second**.', response: 'Nearly all succeed first time and are acknowledged.' },
      { stage: 'The payment service blips', happens: 'Calls fail for twenty seconds.', response: 'Retry **with a growing delay**, up to five attempts. The orders go through once it recovers.' },
      { stage: 'One broken order', happens: 'A message has a missing customer ID and fails every time.', response: 'After five attempts it moves to the dead-letter queue with its error, and an alert fires.' },
      { stage: 'A bad release', happens: 'Suddenly every message fails.', response: '**Stop the consumers** and roll back, rather than pouring thousands of good orders into the dead-letter queue.' },
      { stage: 'Replay', happens: 'The bug is fixed.', response: 'Send the failed messages back gradually. Order IDs stop anything being charged twice.' },
    ],
    moreTables: [
      {
        title: 'Which failure needs which response',
        columns: ['Failure', 'Example', 'Response'],
        rows: [
          ['Temporary', 'A timeout', 'Retry with backoff'],
          ['Bad data', 'A missing field', 'Dead-letter at once; retrying cannot help'],
          ['Bug in the consumer', 'Every message fails', 'Pause and roll back'],
          ['Dependency down for long', 'A database outage', 'Pause consumption and let the queue hold'],
        ],
      },
    ],
    simNote: 'Twenty messages are handled strictly in order, retried with no delay. There is no replay.',
  },
};
