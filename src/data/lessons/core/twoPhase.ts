import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const twoPhaseLesson: RichLesson = {
  everyday: {
    scenario: [
      'You are organising a trip for friends.',
      'First you ask each: “**Can you definitely come?** If so, keep the dates free.”',
      'You book only if **everyone** says yes; one no and you call it off.',
      'If your phone dies after they have all said yes, they are **stuck waiting**.',
    ],
    mapping: [
      ['The organiser', 'Coordinator', 1],
      ['Friends promising dates', 'Participants voting', 2],
      ['Booking for everyone', 'Commit', 3],
      ['Calling it off', 'Abort', 4],
      ['The organiser’s phone lost', 'Coordinator failure', 5],
    ],
    why: 'Collecting promises before acting is what makes the result all or nothing.',
    differs: [
      'A participant writes its promise to **disk**, so it still holds after a restart.',
      'While waiting it keeps **locks**, which blocks other transactions.',
      'A database cannot decide for itself after voting yes; a friend might give up and make other plans.',
    ],
  },

  whatIsIt: [
    '**Two-phase commit** (2PC) makes several databases commit together, or not at all.',
    'Phase one: the coordinator asks everyone to **prepare** and collects votes.',
    'Phase two: it announces **commit** or **abort**.',
    'A “yes” is a binding promise to commit if told to.',
  ],

  whyNeed: {
    before: ['Each database commits on its own.', 'A failure between two commits leaves them disagreeing.'],
    atScale: ['Data is split across shards, and one change may touch several.', 'Half a money transfer is worse than none.'],
    benefits: ['**Atomicity** across participants.', 'The application sees one outcome.', 'Built into many databases.'],
  },

  steps: [
    { title: 'Ask to commit', detail: 'The application asks the coordinator to commit the transaction.' },
    { title: 'Prepare', detail: 'The coordinator asks every participant whether it can commit.' },
    { title: 'Vote', detail: 'Each does the work, locks what it changed, records it durably and answers yes or no.' },
    { title: 'Record the decision', detail: 'All yes means commit, otherwise abort. It is written to the log before anyone is told.' },
    { title: 'Commit or abort', detail: 'The coordinator tells every participant, which applies the decision and releases its locks.' },
    { title: 'Report the result', detail: 'The application learns the outcome.' },
  ],

  architecture: {
    caption: 'One coordinator and three participants. Pick a step number to highlight it.',
    height: 580,
    nodes: [
      n('app', 90, 290, 'server', 'Application', { sub: 'starts it', size: 'sm' }),
      n('co', 390, 290, 'merge', 'Coordinator', { sub: 'decides', tone: 'primary', size: 'sm' }),
      n('log', 390, 90, 'disk', 'Decision log', { sub: 'survives crash', size: 'sm' }),
      n('p1', 760, 80, 'database', 'Payments', { sub: 'votes', tone: 'accent', size: 'sm' }),
      n('p2', 760, 290, 'database', 'Inventory', { sub: 'votes', tone: 'accent', size: 'sm' }),
      n('p3', 760, 500, 'database', 'Shipping', { sub: 'votes', tone: 'accent', size: 'sm' }),
    ],
    edges: [
      e('app', 'co', '1 · commit?', { step: 1, flow: true }),
      e('co', 'p1', undefined, { step: 2, flow: true }),
      e('co', 'p2', '2 · prepare', { step: 2, flow: true }),
      e('co', 'p3', undefined, { step: 2, flow: true }),
      e('p1', 'co', undefined, { step: 3, dashed: true, tone: 'accent', bend: 70 }),
      e('p2', 'co', '3 · yes', { step: 3, dashed: true, tone: 'accent', bend: 90 }),
      e('p3', 'co', undefined, { step: 3, dashed: true, tone: 'accent', bend: -70 }),
      e('co', 'log', '4 · write', { step: 4, flow: true, tone: 'primary' }),
      e('co', 'p1', undefined, { step: 5, tone: 'primary', bend: 50 }),
      e('co', 'p2', '5 · commit', { step: 5, tone: 'primary', bend: 90 }),
      e('co', 'p3', undefined, { step: 5, tone: 'primary', bend: -50 }),
      e('co', 'app', '6 · done', { step: 6, dashed: true, tone: 'primary', bend: -120 }),
    ],
  },

  components: [
    { name: 'Coordinator', role: 'Runs the protocol and records the decision.' },
    { name: 'Participants', role: 'Hold data and vote.' },
    { name: 'Prepared state', role: 'Work done and locked, waiting for the verdict.' },
    { name: 'Durable logs', role: 'Let everyone recover after a crash.' },
    { name: 'Timeouts', role: 'Turn a silent participant into a “no” before voting ends.' },
  ],

  advantages: ['All or nothing.', 'Other transactions do not see half a result, given the databases’ usual locking.', 'Supported by many databases.'],
  tradeoffPoints: [
    'If the coordinator fails at the wrong moment, participants are **blocked**.',
    'Two round trips and several disk flushes.',
    'Locks are held **longer**.',
    'One slow or unavailable participant holds up all of them.',
  ],
  whenToUse: ['Short transactions across shards of one database system.', 'All participants are reliable and close together.', 'Correctness matters more than availability.'],
  whenNot: ['Long business processes, especially ones waiting on people.', 'Across independent services or third parties: use a saga.', 'When every part must stay available during failures.'],

  comparison: {
    columns: ['Approach', 'Atomic?', 'Blocks?', 'Isolation'],
    rows: [
      ['Local transaction', 'Yes, one database', 'Briefly', 'As configured'],
      ['Two-phase commit', 'Yes', 'On coordinator failure', 'As configured'],
      ['Saga', 'Eventually', 'No', 'None across steps'],
    ],
  },

  example: { title: 'Moving money between two shards' },

  takeaways: [
    'Prepare first, then commit.',
    'One no aborts everything.',
    'The decision is logged before it is announced.',
    'A coordinator failure can block participants.',
    'Keep such transactions short.',
  ],

  related: [
    { slug: 'sagas', why: 'The non-blocking alternative.' },
    { slug: 'raft', why: 'Making the coordinator fault tolerant.' },
    { slug: 'partitioning', why: 'Why transactions cross shards.' },
    { slug: 'write-ahead-log', why: 'How decisions survive crashes.' },
  ],

  tryThis: ['Send **prepare** and read the votes.', 'Commit despite a no, and read what happens.', 'Decide correctly three rounds running.'],
  comparisonTitle: 'Ways to span services',

  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['That breaks atomicity.', 'Right: everyone rolls back.', 'A no is final.', 'Never commit on a no.'] },
    { kind: 'Multiple choice', feedback: ['Reads are not the reason.', 'Right: they cannot decide alone.', 'Ports are unrelated.', 'Other transactions can run.'] },
    { kind: 'Multiple choice', feedback: ['Commit comes later.', 'Right: durable and locked.', 'Locks must be kept.', 'They do not consult peers.'] },
  ],
  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'The coordinator logs “commit”, then crashes before telling anyone. What happens when it restarts?',
      options: ['It reads its log and tells the participants to commit', 'It aborts, since nobody heard', 'The participants have already aborted', 'It asks them to vote again'],
      answer: 0,
      explanation: 'The logged decision is final. Recovery resends it until every participant has acknowledged.',
      feedback: ['Right: that is why it logs first.', 'Changing a logged decision would break atomicity.', 'Having voted yes, they must wait.', 'Voting is over.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'A transfer across shards', happens: 'Take ₹500 from an account on shard 1 and add it on shard 2.', response: 'Both prepare: lock the rows, write them down and vote yes.' },
      { stage: 'Commit', happens: 'Both votes are yes.', response: 'The coordinator logs “commit” and tells both. Locks are released.' },
      { stage: 'Not enough money', happens: 'Shard 1 cannot take the amount.', response: 'It votes no, the coordinator says **abort**, and shard 2 undoes its prepared change.' },
      { stage: 'The coordinator dies', happens: 'Both voted yes, and no decision arrives.', response: 'They must **keep their locks** and wait. Recovery, or a replicated coordinator, ends the wait.' },
      { stage: 'A third-party courier joins', happens: 'It cannot take part in the protocol and may take minutes.', response: 'Use a **saga** for that part instead of holding database locks.' },
    ],
    moreTables: [
      {
        title: 'What happens if a machine fails',
        columns: ['Who fails, and when', 'Outcome'],
        rows: [
          ['A participant, before voting', 'The coordinator times out and aborts'],
          ['A participant, after voting yes', 'On restart it asks the coordinator and obeys'],
          ['Coordinator, before deciding', 'Participants that voted yes wait; recovery aborts'],
          ['Coordinator, after logging', 'On restart it resends the decision'],
        ],
      },
    ],
    simNote: 'You play the coordinator, and it never crashes, so blocking is described but not simulated. Logs and locks are not modelled.',
  },
};
