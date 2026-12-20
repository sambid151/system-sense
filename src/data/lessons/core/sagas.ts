import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const sagaLesson: RichLesson = {
  everyday: {
    scenario: [
      'A wedding planner books vendors **one at a time**, each with its own contract.',
      'Then the band cancels, and the date has to move.',
      'There is no single undo, so earlier bookings are cancelled **one by one**, latest first.',
      'The large final payment is left until **last**.',
    ],
    mapping: [
      ['The planner', 'Saga orchestrator', 1],
      ['Booking each vendor', 'Local transaction', 2],
      ['A vendor cancelling', 'Failed step', 3],
      ['Cancelling earlier bookings', 'Compensation', 4],
      ['Paying the balance last', 'Irreversible step last', 5],
    ],
    why: 'When there is no global undo, you plan an undo for each step.',
    differs: [
      'Other users can **see** the half-finished state.',
      'Some actions cannot truly be reversed: you can send an apology, not unsend an email.',
      'A compensation can itself **fail** and must be retried until it works.',
    ],
  },

  whatIsIt: [
    'A **saga** splits one large change into a chain of local transactions.',
    'Each step commits on its own, straight away.',
    'Each has a **compensating action** that undoes its business effect.',
    'It is run by a central **orchestrator**, or by services reacting to each other’s events.',
  ],

  whyNeed: {
    before: ['One database transaction covers everything.', 'That stops working once services own separate databases.'],
    atScale: ['Holding locks across services for seconds would stall the system.', 'Outside providers cannot join your transaction.'],
    benefits: ['No distributed locks.', 'Services stay independent.', 'Long processes can survive restarts.'],
  },

  steps: [
    { title: 'Start the saga', detail: 'The request is recorded, so progress survives a restart.' },
    { title: 'Book the flight', detail: 'The flight service commits its own transaction.' },
    { title: 'Book the hotel', detail: 'So does the hotel service.' },
    { title: 'The car booking fails', detail: 'The orchestrator now has to undo what succeeded.' },
    { title: 'Compensate the hotel', detail: 'Cancel the most recent booking first.' },
    { title: 'Compensate the flight and reply', detail: 'Cancel the flight and tell the customer nothing was booked.' },
  ],

  architecture: {
    caption: 'An orchestrator calls each service and undoes earlier steps when a later one fails. Pick a step number to highlight it.',
    height: 600,
    nodes: [
      n('cust', 90, 300, 'user', 'Customer', { sub: 'books a trip', size: 'sm' }),
      n('orch', 390, 300, 'merge', 'Orchestrator', { sub: 'saga log', tone: 'primary', size: 'sm' }),
      n('fl', 760, 80, 'server', 'Flight', { sub: 'own database', tone: 'accent', size: 'sm' }),
      n('ho', 760, 300, 'server', 'Hotel', { sub: 'own database', tone: 'accent', size: 'sm' }),
      n('car', 760, 520, 'alert', 'Car rental', { sub: 'fails', tone: 'danger', size: 'sm' }),
    ],
    edges: [
      e('cust', 'orch', '1 · book', { step: 1, flow: true }),
      e('orch', 'fl', '2 · book', { step: 2, flow: true, tone: 'accent' }),
      e('orch', 'ho', '3 · book', { step: 3, flow: true, tone: 'accent' }),
      e('orch', 'car', '4 · ✗ fails', { step: 4, flow: true, tone: 'danger' }),
      e('orch', 'ho', '5 · cancel', { step: 5, dashed: true, tone: 'warn', bend: 90 }),
      e('orch', 'fl', '6 · cancel', { step: 6, dashed: true, tone: 'warn', bend: -110 }),
      e('orch', 'cust', '6 · sorry', { step: 6, dashed: true, tone: 'primary', bend: -110 }),
    ],
  },

  components: [
    { name: 'Step', role: 'A local transaction in one service.' },
    { name: 'Compensation', role: 'The action that reverses its business effect.' },
    { name: 'Saga log', role: 'Records which steps are done.' },
    { name: 'Orchestrator or events', role: 'Decides what runs next.' },
    { name: 'Idempotency', role: 'Makes retried steps and compensations safe.' },
  ],

  advantages: ['Works across services and providers.', 'No long-held locks.', 'Survives long-running processes.'],
  tradeoffPoints: [
    '**No isolation**: others see intermediate states.',
    'Every step needs a compensation written and tested.',
    'Failures are harder to follow and debug.',
    'Some effects can only be apologised for.',
  ],
  whenToUse: ['A business process spanning several services.', 'Steps that take seconds, hours or days.', 'Each step has a sensible undo.'],
  whenNot: ['Others must never see a partial result.', 'Everything is in one database: use a transaction.', 'A step cannot be undone and cannot be moved to the end.'],

  comparison: {
    columns: ['Style', 'Who drives', 'Seeing the flow', 'Coupling'],
    rows: [
      ['Orchestration', 'A central service', 'Easy', 'To the orchestrator'],
      ['Choreography', 'Events between services', 'Spread out', 'Loose'],
    ],
  },

  example: { title: 'A food delivery order' },

  takeaways: [
    'Local commits plus compensations.',
    'Undo the latest step first unless steps are truly independent.',
    'Put the irreversible step last.',
    'Make steps and compensations idempotent.',
    'Expect others to see the in-between.',
  ],

  related: [
    { slug: 'two-phase-commit', why: 'The locking alternative.' },
    { slug: 'idempotency-and-outbox', why: 'Making each step reliable.' },
    { slug: 'delivery-guarantees', why: 'Events may arrive twice.' },
    { slug: 'dead-letter-queues', why: 'Where stuck steps end up.' },
  ],

  tryThis: ['**Book** a trip and see which step fails.', 'Try undoing **out of order**.', 'Recover **two** trips.'],
  comparisonTitle: 'Two ways to coordinate',

  quizNotes: [
    { kind: 'Scenario', feedback: ['That is the forward order.', 'Right: latest first.', 'Earlier steps also committed.', 'Order matters.'] },
    { kind: 'Multiple choice', feedback: ['Not about speed.', 'Right: they may be retried.', 'No such rule.', 'Not about storage.'] },
    { kind: 'Multiple choice', feedback: ['Cheap to undo.', 'Can be released.', 'Right: costly to reverse.', 'Has no side effect.'] },
  ],
  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'Cancelling the hotel fails because the hotel service is down. What should the saga do?',
      options: ['Keep retrying the cancellation, and alert a person if it keeps failing', 'Give up and report success', 'Roll back the whole saga with a database rollback', 'Book a second hotel'],
      answer: 0,
      explanation: 'The booking is committed. It stays until the compensation succeeds, so it must be retried and watched.',
      feedback: ['Right: compensations have to finish.', 'That leaves a room booked and paid for.', 'There is no shared transaction to roll back.', 'That adds to the problem.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'An order arrives', happens: 'Food delivery must reserve the kitchen, assign a rider and charge the customer.', response: 'Run them as three local steps, charging **last**.' },
      { stage: 'No rider available', happens: 'The kitchen is reserved but nobody can deliver.', response: 'Compensate: **release the kitchen slot** and tell the customer. No money moved.' },
      { stage: 'The card is declined', happens: 'Kitchen and rider are already committed.', response: 'Release the rider, then the kitchen.' },
      { stage: 'A compensation fails', happens: 'The rider service is down.', response: 'Retry until it succeeds, and alert someone if it stays stuck.' },
      { stage: 'Others see the middle', happens: 'The rider’s app showed a job that was then cancelled.', response: 'Show it as **pending** until the saga finishes.' },
    ],
    moreTables: [
      {
        title: 'Three kinds of step',
        columns: ['Kind', 'Meaning', 'Example'],
        rows: [
          ['Compensatable', 'Can be undone if something later fails', 'Reserve a kitchen slot'],
          ['Pivot', 'The point of no return', 'Charge the card'],
          ['Retriable', 'Comes after, and is retried until it works', 'Send the receipt'],
        ],
      },
    ],
    simNote: 'Compensations always succeed here, and nobody else looks at the half-booked trip.',
  },
};
