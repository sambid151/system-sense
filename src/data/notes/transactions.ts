import type { ConceptNotes } from '../../types';
import { e, n } from './dsl';

const CHAIN = [110, 330, 550, 770];

export const transactionNotes: Record<string, ConceptNotes> = {
  'two-phase-commit': {
    explanation: [
      {
        heading: 'Two phases',
        points: [
          '**Phase 1, prepare**: the coordinator asks every participant to get ready (make changes durable, hold locks) and vote.',
          '**Phase 2, commit**: commit only if **every** vote was yes; otherwise abort everywhere.',
          'The coordinator writes its **decision durably** before telling anyone, so it can finish after a crash.',
        ],
      },
      {
        heading: 'A yes vote is a promise',
        points: [
          'A participant that votes yes must be able to commit later, **even after crashing and restarting**.',
          'After voting yes it **cannot decide alone**: it waits for the coordinator.',
        ],
      },
      {
        heading: 'The cost',
        points: [
          '**Blocking**: if the coordinator dies after prepare, participants hold locks until it returns.',
          'Extra **round trips** on every transaction, and locks held across the network.',
          'Replicated coordinators (Spanner) reduce the risk; many microservice designs use **sagas** instead.',
        ],
      },
    ],
    analogyScene: {
      caption: 'First ask everyone “can you definitely come?”. Book only when all say yes; if anyone says no, everyone releases the dates.',
      height: 540,
      nodes: [
        n('you', 500, 75, '🧑‍💼', 'Organiser', { sub: 'books only if all say yes', tone: 'primary' }),
        n('f1', 150, 300, '👩', 'Friend 1', { size: 'sm', chips: ['yes, dates held'] }),
        n('f2', 560, 300, '🧔', 'Friend 2', { size: 'sm', chips: ['yes, dates held'] }),
        n('f3', 850, 300, '🧑', 'Friend 3', { size: 'sm', chips: ['no ✗'], tone: 'danger' }),
        n('decision', 500, 460, '🎟️', 'Decision', { sub: 'one no → trip is off for all', tone: 'warn' }),
      ],
      edges: [
        e('you', 'f1', '1. can you come?', { flow: true }),
        e('you', 'f2', undefined, { flow: true }),
        e('you', 'f3', undefined, { flow: true }),
        e('you', 'decision', '2. tell everyone', { bend: 260, dashed: true, tone: 'warn' }),
      ],
    },
    conceptScene: {
      caption: 'Phase 1 collects votes while participants hold locks. One NO means the coordinator logs ABORT and tells everyone to roll back.',
      height: 540,
      nodes: [
        n('coord', 500, 75, 'merge', 'Coordinator', { sub: 'logs the decision first', tone: 'primary' }),
        n('pay', 150, 300, 'database', 'Payments', { size: 'sm', chips: ['YES, locked'] }),
        n('inv', 560, 300, 'database', 'Inventory', { size: 'sm', chips: ['YES, locked'] }),
        n('ship', 850, 300, 'database', 'Shipping', { size: 'sm', chips: ['NO ✗'], tone: 'danger' }),
        n('log', 500, 460, 'file', 'Decision log', { sub: 'ABORT, then tell all', tone: 'warn' }),
      ],
      edges: [
        e('coord', 'pay', '1. PREPARE', { flow: true }),
        e('coord', 'inv', undefined, { flow: true }),
        e('coord', 'ship', undefined, { flow: true }),
        e('coord', 'log', '2. COMMIT / ABORT', { bend: 260, dashed: true, tone: 'warn' }),
      ],
    },
  },

  sagas: {
    explanation: [
      {
        heading: 'Local steps instead of one big transaction',
        points: [
          'Each service owns its database, so one ACID transaction cannot span them.',
          'A **saga** is a sequence of **local transactions**; each commits on its own and triggers the next.',
          'If a step fails, run **compensating actions** for every completed step, **in reverse order**.',
        ],
      },
      {
        heading: 'Orchestration vs choreography',
        points: [
          '**Orchestration**: a central coordinator calls each step and tracks progress. Easier to follow and debug.',
          '**Choreography**: each service reacts to the previous one’s events. More decoupled, harder to see whole.',
        ],
      },
      {
        heading: 'Design rules',
        points: [
          '**No isolation**: others can see intermediate states, so use **pending** statuses.',
          'Make steps and compensations **idempotent**: they will be retried.',
          'Put **irreversible steps last** (charging a card, sending email).',
        ],
      },
    ],
    analogyScene: {
      caption: 'The band cancels after the venue and caterer are booked. Cancel the caterer first, then the venue, in reverse order.',
      height: 420,
      nodes: [
        n('venue', CHAIN[0], 130, '🏛️', 'Venue', { size: 'sm', sub: 'booked', tone: 'accent' }),
        n('caterer', CHAIN[1], 130, '🍽️', 'Caterer', { size: 'sm', sub: 'booked', tone: 'accent' }),
        n('band', CHAIN[2], 130, '🎸', 'Band', { size: 'sm', sub: 'cancels!', tone: 'danger' }),
        n('photo', CHAIN[3], 130, '📸', 'Photographer', { size: 'sm', sub: 'never booked', tone: 'muted' }),
        n('planner', 900, 320, '📋', 'Planner', { size: 'sm', sub: 'runs the undo steps' }),
      ],
      edges: [
        e('venue', 'caterer', undefined, { flow: true, tone: 'accent' }),
        e('caterer', 'band', undefined, { flow: true, tone: 'accent' }),
        e('band', 'photo', undefined, { dashed: true, tone: 'muted' }),
        e('planner', 'band', 'notices failure', { dashed: true }),
        e('caterer', 'venue', '2. cancel venue', { bend: -180, dashed: true, tone: 'warn' }),
        e('band', 'caterer', '1. cancel caterer', { bend: -180, dashed: true, tone: 'warn' }),
      ],
    },
    conceptScene: {
      caption: 'The car rental failed. The orchestrator compensates the completed steps backwards: cancel hotel, then cancel flight.',
      height: 420,
      nodes: [
        n('flight', CHAIN[0], 130, 'server', 'Flight', { size: 'sm', sub: 'reserved', tone: 'accent' }),
        n('hotel', CHAIN[1], 130, 'server', 'Hotel', { size: 'sm', sub: 'booked', tone: 'accent' }),
        n('car', CHAIN[2], 130, 'server', 'Car rental', { size: 'sm', sub: 'failed', tone: 'danger' }),
        n('pay', CHAIN[3], 130, 'server', 'Payment', { size: 'sm', sub: 'never ran', tone: 'muted' }),
        n('orch', 900, 320, 'merge', 'Orchestrator', { size: 'sm', sub: 'tracks every step' }),
      ],
      edges: [
        e('flight', 'hotel', undefined, { flow: true, tone: 'accent' }),
        e('hotel', 'car', undefined, { flow: true, tone: 'accent' }),
        e('car', 'pay', undefined, { dashed: true, tone: 'muted' }),
        e('orch', 'car', 'notices failure', { dashed: true }),
        e('hotel', 'flight', '2. cancel flight', { bend: -180, dashed: true, tone: 'warn' }),
        e('car', 'hotel', '1. cancel hotel', { bend: -180, dashed: true, tone: 'warn' }),
      ],
    },
  },

  'idempotency-and-outbox': {
    explanation: [
      {
        heading: 'Safe retries with idempotency keys',
        points: [
          'A missing response **does not mean failure**: the server may have charged the card and lost the reply.',
          'The client sends a unique **idempotency key** and **reuses it on every retry**.',
          'The server stores key → result and **replays the same result** instead of acting again.',
        ],
      },
      {
        heading: 'The dual-write problem',
        points: [
          'Commit to the DB, then publish an event: a crash in between means **nobody is told**.',
          'Publish first, then commit: the event goes out for a change that **may never commit**.',
        ],
      },
      {
        heading: 'The transactional outbox',
        points: [
          'Write the event to an **outbox table in the same transaction** as the business change.',
          'A **relay** (polling or change data capture) publishes outbox rows, retrying until they succeed.',
          'Delivery is **at least once**, so consumers still dedupe by event ID.',
        ],
      },
    ],
    analogyScene: {
      caption: 'The bank pays each cheque number once, so handing it in twice is harmless. The sale and its “send delivery note” line are written together.',
      height: 540,
      nodes: [
        n('cust', 130, 140, '🧾', 'Cheque #1043', { sub: 'handed in twice', chips: ['#1043', '#1043'] }),
        n('bank', 470, 140, '🏦', 'Bank', { sub: 'pays #1043 only once', tone: 'accent' }),
        n('ledger', 470, 400, '📒', 'Ledger + register', { sub: 'sale and “send note” in one entry', tone: 'primary' }),
        n('clerk', 850, 400, '📮', 'Clerk', { sub: 'posts every note, even after a closure' }),
        n('note', 850, 140, '📨', 'Customer', { sub: 'gets the delivery note' }),
      ],
      edges: [
        e('cust', 'bank', 'repeat ignored', { flow: true, tone: 'accent' }),
        e('bank', 'ledger', 'record', { flow: true }),
        e('ledger', 'clerk', 'read register', { flow: true, tone: 'accent' }),
        e('clerk', 'note', 'post', { flow: true }),
      ],
    },
    conceptScene: {
      caption: 'Retries with the same key return the stored result. The payment row and its outbox event commit together; a relay publishes the event.',
      height: 540,
      nodes: [
        n('client', 130, 140, 'phone', 'Client', { sub: 'Idempotency-Key: order-42', chips: ['retry', 'retry'] }),
        n('api', 470, 140, 'server', 'Payments API', { sub: 'stored key → replay result', tone: 'accent' }),
        n('db', 470, 400, 'database', 'Database', { sub: 'payment row + outbox row, one transaction', tone: 'primary' }),
        n('relay', 850, 400, 'refresh', 'Outbox relay', { sub: 'publishes, retries until done' }),
        n('mail', 850, 140, 'mail', 'Email service', { sub: 'dedupes by event ID' }),
      ],
      edges: [
        e('client', 'api', 'same key', { flow: true, tone: 'accent' }),
        e('api', 'db', 'commit', { flow: true }),
        e('db', 'relay', 'read outbox', { flow: true, tone: 'accent' }),
        e('relay', 'mail', 'PaymentSucceeded', { flow: true }),
      ],
    },
  },
};
