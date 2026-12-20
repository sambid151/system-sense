import type { ConceptBase } from '../../types';

export const transactionConcepts: ConceptBase[] = [
  {
    slug: 'two-phase-commit',
    moduleSlug: 'transactions',
    title: 'Two-phase commit',
    level: 'Advanced',
    minutes: 12,
    summary: 'A coordinator asks every participant to promise it can commit, and only then tells them all to commit. All or nothing, at the cost of blocking.',
    analogy: {
      title: 'Booking a group trip',
      story:
        'You organise a trip for four friends. First you ask each one: “Can you definitely come? If yes, keep the dates free, don’t book anything else.” Only when all four say yes do you book the tickets and tell everyone it’s on. If one says no, you tell the rest to release the dates. But if you lose your phone after they’ve all said yes, they are stuck keeping their dates free and can’t make other plans until they hear from you.',
      mapping: [
        ['You, the organiser', 'Coordinator'],
        ['Friends', 'Participants (databases or services)'],
        ['“Can you definitely come?”', 'PREPARE (phase 1)'],
        ['Keeping the dates free', 'Holding locks after voting YES'],
        ['“It’s on” / “It’s off”', 'COMMIT or ABORT (phase 2)'],
        ['Losing your phone', 'Coordinator crash, so participants block'],
      ],
      breaksDown:
        'Friends can phone each other to find out. In basic 2PC, participants that voted yes cannot safely decide on their own; they must wait for the coordinator’s decision.',
    },
    keyPoints: [
      'Phase 1: prepare and vote. Phase 2: commit if all voted yes, else abort.',
      'A yes vote is a durable promise to commit if asked.',
      'A coordinator crash after prepare blocks participants while they hold locks.',
      'Works well inside one database system; costly across independent services.',
    ],
    tradeoffs: [
      { option: '2PC', pros: 'True atomicity across participants.', cons: 'Blocking on coordinator failure; extra latency; locks held across the network.' },
      { option: 'Saga', pros: 'No global locks; services stay independent.', cons: 'Intermediate states are visible; you must write compensations.' },
      { option: 'Single database', pros: 'Simple local ACID transactions.', cons: 'One database must own all the data involved.' },
    ],
    realWorld: ['XA transactions and PostgreSQL’s PREPARE TRANSACTION implement 2PC.', 'Google Spanner runs 2PC with coordinators replicated by Paxos.'],
    simId: 'two-phase-commit',
    quiz: [
      {
        question: 'Two participants vote yes, one votes no. What must the coordinator do?',
        options: ['Commit on the two that voted yes', 'Abort on all three', 'Retry the no voter until it says yes', 'Commit everywhere'],
        answer: 1,
        explanation: 'Atomicity means all or nothing. Any no vote, or a missing vote, leads to an abort everywhere.',
      },
      {
        question: 'Why is 2PC called a blocking protocol?',
        options: ['It uses locks on every read', 'Participants that voted yes must wait for the coordinator’s decision, even if it crashes', 'It blocks network ports', 'It allows only one transaction at a time'],
        answer: 1,
        explanation: 'After voting yes, a participant can neither commit nor abort alone, so it holds its locks until it learns the outcome.',
      },
      {
        question: 'What must a participant do before voting yes?',
        options: ['Commit the transaction', 'Make its changes durable and hold locks so it can definitely commit later', 'Release all locks', 'Ask other participants'],
        answer: 1,
        explanation: 'A yes vote is a promise. The participant must be able to commit even after a crash and restart.',
      },
    ],
  },
  {
    slug: 'sagas',
    moduleSlug: 'transactions',
    title: 'Sagas and compensation',
    level: 'Intermediate',
    minutes: 12,
    summary: 'Split a long business transaction into local steps, each with an undo action, and run the undo actions in reverse if a later step fails.',
    analogy: {
      title: 'Planning a wedding with separate vendors',
      story:
        'You book the venue, then the caterer, then the band, each with a separate contract and payment. If the band cancels and the wedding moves, there is no single “undo” button. You call the caterer to cancel, then the venue, in the reverse order you booked them, because the caterer’s booking depended on the venue’s date and kitchen. Each cancellation has its own rules and fees, but you end up with nothing half-booked.',
      mapping: [
        ['Each vendor booking', 'A local transaction in one service'],
        ['Cancellation policy for each vendor', 'Compensating transaction'],
        ['Band cancels', 'A later step fails'],
        ['Cancel in reverse order', 'Run compensations backwards'],
        ['Wedding planner tracking it all', 'Saga orchestrator'],
      ],
      breaksDown:
        'A cancelled venue is free again for others. Some actions cannot be undone, such as an email already sent, so compensations are often “apologise and refund” rather than true rollbacks.',
    },
    keyPoints: [
      'Every step needs a compensating action.',
      'Compensate in reverse order of completion.',
      'Steps and compensations must be idempotent: they will be retried.',
      'Intermediate states are visible: use pending statuses.',
      'Put irreversible steps last.',
    ],
    tradeoffs: [
      { option: 'Orchestration', pros: 'One place shows the whole flow and its state.', cons: 'The orchestrator is extra infrastructure and can become a bottleneck.' },
      { option: 'Choreography', pros: 'Loosely coupled; no central service.', cons: 'Flow is spread across services and hard to trace.' },
      { option: 'Saga vs 2PC', pros: 'No distributed locks; high availability.', cons: 'No isolation; more application logic.' },
    ],
    realWorld: ['Temporal, AWS Step Functions and Camunda are often used to orchestrate sagas.', 'Ride-hailing and travel booking flows are classic saga examples.'],
    simId: 'saga',
    quiz: [
      {
        question: 'Steps flight → hotel → car succeeded and payment failed. In what order do you compensate?',
        options: ['Flight, hotel, car', 'Car, hotel, flight', 'Only the payment', 'Any order'],
        answer: 1,
        explanation: 'Undo the most recent completed step first: car, then hotel, then flight.',
      },
      {
        question: 'Why must compensations be idempotent?',
        options: ['They run faster', 'The orchestrator may retry them after timeouts or crashes', 'Databases require it', 'To save storage'],
        answer: 1,
        explanation: 'A compensation might run twice if its acknowledgement is lost. Running it twice must not refund twice.',
      },
      {
        question: 'Which step should usually come last in a saga?',
        options: ['Checking inventory', 'Reserving a seat', 'Charging the customer’s card', 'Validating the address'],
        answer: 2,
        explanation: 'Irreversible or costly steps go last, so a failure earlier does not need a refund.',
      },
    ],
  },
  {
    slug: 'idempotency-and-outbox',
    moduleSlug: 'transactions',
    title: 'Idempotency keys and the outbox',
    level: 'Intermediate',
    minutes: 12,
    summary: 'Make retries safe with idempotency keys, and make “save to the database and publish an event” atomic with a transactional outbox.',
    analogy: {
      title: 'A cheque number and a dispatch register',
      story:
        'A shop accepts cheques. If the same cheque number is presented twice, the bank pays only once, so handing it over again “just in case” is harmless. Separately, the shop records every sale in its ledger and, in the same entry, writes “send delivery note” in a dispatch register. A clerk works through the register and posts the notes. If the shop closes suddenly after a sale, the register still says the note needs sending.',
      mapping: [
        ['Cheque number', 'Idempotency key'],
        ['Bank pays a cheque number only once', 'Server stores and replays the first result'],
        ['Ledger entry + dispatch register line, written together', 'Business row + outbox row in one transaction'],
        ['Clerk posting delivery notes', 'Outbox relay publishing events'],
        ['Shop closing suddenly', 'Crash between commit and publish'],
      ],
      breaksDown:
        'The clerk might post a note twice if interrupted. Outbox relays deliver at least once, so event consumers still need to deduplicate.',
    },
    keyPoints: [
      'A lost response looks the same as a failed request to the client.',
      'Idempotency keys make retries return the original result.',
      'Never write to the database and a broker separately and hope both succeed.',
      'Outbox = event saved in the same transaction; a relay publishes it later.',
      'Consumers still dedupe: delivery from the outbox is at least once.',
    ],
    tradeoffs: [
      { option: 'Idempotency keys', pros: 'Safe retries for non-idempotent operations.', cons: 'Must store keys and results for a retention period.' },
      { option: 'Transactional outbox', pros: 'Atomic “save + publish”.', cons: 'Extra table and a relay process; events arrive slightly later.' },
      { option: 'Change data capture', pros: 'No polling; reads the database log directly.', cons: 'More infrastructure to run.' },
    ],
    realWorld: ['Stripe and Razorpay APIs accept idempotency keys on payment requests.', 'Debezium is commonly used to stream outbox tables into Kafka.'],
    simId: 'idempotent-outbox',
    quiz: [
      {
        question: 'A client times out on POST /charge and retries. Without idempotency keys, what can happen?',
        options: ['Nothing, timeouts mean failure', 'The customer is charged twice', 'The server rejects the retry', 'The charge is refunded'],
        answer: 1,
        explanation: 'The first request may have succeeded and only the response was lost, so the retry charges again.',
      },
      {
        question: 'Which approach makes “update the order and publish OrderPaid” atomic?',
        options: ['Publish first, then update the order', 'Update the order, then publish', 'Write the event to an outbox table in the same transaction, then relay it', 'Use a longer timeout'],
        answer: 2,
        explanation: 'Both rows commit together. The relay publishes from the outbox, retrying as needed.',
      },
      {
        question: 'Why must consumers of outbox events still deduplicate?',
        options: ['The relay delivers at least once and may publish an event twice', 'Outboxes reorder events randomly', 'Events have no IDs', 'They don’t need to'],
        answer: 0,
        explanation: 'If the relay crashes after publishing but before marking the row sent, it publishes again on restart.',
      },
    ],
  },
];
