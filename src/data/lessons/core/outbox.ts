import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const outboxLesson: RichLesson = {
  everyday: {
    scenario: [
      'A bank pays each **cheque number** only once, however often it is handed in.',
      'A shop writes the sale and “send a delivery note” in **one entry**.',
      'A clerk works through the register and posts the notes.',
      'If the shop shuts suddenly, the note is **still listed** to be sent.',
    ],
    mapping: [
      ['A numbered cheque', 'Request with an idempotency key', 1],
      ['Paying it once', 'Replaying the stored result', 2],
      ['One entry with both facts', 'Data and outbox in one transaction', 3],
      ['The clerk posting notes', 'Outbox relay', 4],
      ['The note arriving', 'Event consumer', 5],
    ],
    why: 'A unique number makes repeats harmless, and one written entry keeps two facts from being separated.',
    differs: [
      'Keys are usually kept for a **limited time**, then forgotten.',
      'A relay can publish the same note **twice**, so receivers must cope.',
      'Two retries can arrive **at once**, so a unique constraint is needed, not just a look-up.',
    ],
  },

  whatIsIt: [
    'An **idempotency key** is an ID the client sends, so a retried request does its work only once.',
    'The server stores the key with the result and returns that result again.',
    'The **transactional outbox** writes the event into a table in the same transaction as the data.',
    'A separate **relay** publishes those rows afterwards.',
  ],

  whyNeed: {
    before: ['A client that times out retries, and is charged twice.', 'Saving data and publishing an event are two separate actions that can fail apart.'],
    atScale: ['Networks drop replies constantly.', 'A crash between “save” and “publish” silently loses an event.'],
    benefits: ['**No double charges** on retry.', '**No lost events**.', 'No distributed transaction needed.'],
  },

  steps: [
    { title: 'Send with a key', detail: 'The client creates a key for this operation and reuses it on every retry.' },
    { title: 'Save everything in one transaction', detail: 'The charge, the key with its result, and an outbox row all commit together.' },
    { title: 'Reply', detail: 'The result goes back. It may be lost on the way.' },
    { title: 'The relay reads the outbox', detail: 'It picks up rows not yet published.' },
    { title: 'Publish, at least once', detail: 'The consumer ignores event IDs it has already handled.' },
    { title: 'A retry gets the same answer', detail: 'The server finds the key and returns the stored result without charging again.' },
  ],

  architecture: {
    caption: 'The key protects the request; the outbox protects the event. Pick a step number to highlight it.',
    height: 440,
    nodes: [
      n('client', 90, 160, 'phone', 'Client', { sub: 'key 42', size: 'sm' }),
      n('api', 360, 160, 'server', 'Payments API', { sub: 'checks key', tone: 'primary', size: 'sm' }),
      n('db', 630, 160, 'database', 'Database', { sub: 'data + outbox', tone: 'accent', size: 'sm' }),
      n('relay', 630, 360, 'refresh', 'Relay', { sub: 'publishes', size: 'sm' }),
      n('mail', 900, 360, 'mail', 'Email', { sub: 'dedupes', size: 'sm' }),
    ],
    edges: [
      e('client', 'api', '1 · key 42', { step: 1, flow: true }),
      e('api', 'db', '2 · save', { step: 2, flow: true, tone: 'accent' }),
      e('api', 'client', '3 · reply', { step: 3, dashed: true, tone: 'primary', bend: -110 }),
      e('relay', 'db', '4 · read', { step: 4, dashed: true }),
      e('relay', 'mail', '5 · send', { step: 5, flow: true, tone: 'accent' }),
      e('client', 'api', '6 · retry', { step: 6, flow: true, tone: 'warn', bend: -130 }),
      e('api', 'db', undefined, { step: 6, dashed: true, tone: 'warn', bend: -90 }),
    ],
  },

  components: [
    { name: 'Idempotency key', role: 'Identifies one intended operation.' },
    { name: 'Unique constraint', role: 'Stops two identical requests both getting through.' },
    { name: 'Stored result', role: 'What a retry is answered with.' },
    { name: 'Outbox table', role: 'Events waiting to be published.' },
    { name: 'Relay or change capture', role: 'Publishes outbox rows.' },
  ],

  advantages: ['Retries become safe.', 'Events are not lost when a service crashes.', 'Uses only the local database’s transaction.'],
  tradeoffPoints: [
    'Extra storage, and keys need expiring.',
    'A relay to run and monitor.',
    'Events arrive slightly **later**.',
    'Delivery is at least once, so consumers must **deduplicate**.',
  ],
  whenToUse: ['Payments, orders and anything that must not happen twice.', 'A service that changes data and must announce it.', 'APIs that clients will retry.'],
  whenNot: ['Read-only requests.', 'Operations already safe to repeat, such as setting a value.', 'Events where losing a few does not matter.'],

  comparison: {
    columns: ['Approach', 'Can lose events?', 'Can announce things that did not happen?', 'Note'],
    rows: [
      ['Save, then publish', 'Yes', 'No', 'A crash leaves a gap'],
      ['Publish, then save', 'No', 'Yes', 'The save may fail'],
      ['Outbox', 'No', 'No', 'Delivers at least once'],
    ],
  },

  example: { title: 'Paying on a poor connection' },

  takeaways: [
    'Retries need a key.',
    'Save the data and the event together.',
    'Publishing is at least once.',
    'Consumers deduplicate.',
    'Enforce uniqueness in the database.',
  ],

  related: [
    { slug: 'delivery-guarantees', why: 'Why duplicates happen.' },
    { slug: 'sagas', why: 'Reliable steps between services.' },
    { slug: 'retries-and-circuit-breakers', why: 'When to retry.' },
    { slug: 'write-ahead-log', why: 'Change capture reads it.' },
  ],

  tryThis: ['Process payments with **both fixes off**.', 'Turn on **idempotency keys** only.', 'Turn on the **outbox** too.'],
  comparisonTitle: 'Ways to publish an event',

  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['A timeout is not proof of failure.', 'Right: the first may have succeeded.', 'Nothing rejects it without a key.', 'Nothing refunds it.'] },
    { kind: 'Multiple choice', feedback: ['The save may then fail.', 'A crash in between loses it.', 'Right: one transaction.', 'Timeouts do not make it atomic.'] },
    { kind: 'Multiple choice', feedback: ['Right: it may publish twice.', 'Not the reason.', 'Events have IDs.', 'They do need to.'] },
  ],
  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'Two copies of the same request, with the same key, arrive at two servers at the same moment. What stops a double charge?',
      options: ['A unique constraint on the key, so only one insert succeeds', 'Checking whether the key exists, then charging', 'A longer client timeout', 'A second outbox table'],
      answer: 0,
      explanation: 'Both can pass a look-up before either saves. Only the database can let exactly one of them claim the key.',
      feedback: ['Right: claim the key atomically first.', 'Both may see no key and both charge.', 'They have already been sent.', 'The outbox is about events.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Pay', happens: 'An app sends “charge ₹500” with **key 42**.', response: 'The server saves the charge, the key and an outbox row in one transaction.' },
      { stage: 'The reply is lost', happens: 'The phone loses signal and retries.', response: 'The server finds key 42 and returns the **same receipt**. One charge.' },
      { stage: 'The server crashes after saving', happens: 'No email has gone out.', response: 'The outbox row is still there, and the relay publishes it.' },
      { stage: 'The relay crashes after publishing', happens: 'It did not mark the row as sent, so it publishes again.', response: 'The email service recognises the **event ID** and sends nothing twice.' },
      { stage: 'An outside payment provider', happens: 'The charge is made by another company’s API.', response: 'Pass **your key on to them**, because your transaction cannot cover their system.' },
    ],
    moreTables: [
      {
        title: 'Which operations are safe to repeat?',
        columns: ['Operation', 'Safe as it is?', 'Make it safe with'],
        rows: [
          ['Set the address to X', 'Yes', 'Nothing needed'],
          ['Add ₹500 to a balance', 'No', 'An idempotency key'],
          ['Create an order', 'No', 'A key or a unique order number'],
          ['Send an email', 'No', 'A record of what was sent'],
        ],
      },
    ],
    simNote: 'Retries arrive one at a time, keys never expire and the relay never publishes twice.',
  },
};
