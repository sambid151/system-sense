import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const quorumLesson: RichLesson = {
  everyday: {
    scenario: [
      'Five siblings keep track of family plans between them.',
      'A change counts once **three of the five** have confirmed it.',
      'Anyone who wants the current plan asks **three** and believes the newest answer.',
      'Any two groups of three out of five **share at least one person**, so the newest plan is always heard.',
    ],
    mapping: [
      ['A changed plan', 'Write', 1],
      ['Three must confirm', 'Write quorum (W)', 2],
      ['Someone asking', 'Read', 3],
      ['Asking three', 'Read quorum (R)', 4],
      ['The sibling in both groups', 'Overlap: R + W > N', 5],
    ],
    why: 'Overlap means a read cannot miss the latest confirmed change, even with two people away.',
    differs: [
      'Siblings remember which plan is newer. Replicas need **version numbers** to tell.',
      'Two people can change the plan at the **same moment**; a quorum does not say which wins.',
      'A change that reached only two does not count, but those two **still remember it**.',
    ],
  },

  whatIsIt: [
    'A **quorum** is the number of replicas that must answer before an operation counts.',
    'There are **N** copies; a write waits for **W** of them and a read asks **R**.',
    'If **R + W > N**, every read set shares a replica with the latest successful write set.',
    'It is a tunable rule, used by leaderless stores such as Cassandra and Dynamo-style systems.',
  ],

  whyNeed: {
    before: ['Waiting for **every** copy stops all writes when one machine is down.', 'Trusting **one** copy can return old data.'],
    atScale: ['Among many machines, some replica is always slow or restarting.', 'One slow replica should not set the speed of every request.'],
    benefits: ['Keeps working with some replicas **down**.', 'Tunable between speed and freshness.', 'No single leader that must be up.'],
  },

  steps: [
    { title: 'Send the write', detail: 'The client contacts a coordinator, which may be any node.' },
    { title: 'Forward to all replicas', detail: 'The coordinator sends the value, with a version, to all three.' },
    { title: 'Wait for W answers', detail: 'Replicas 1 and 2 confirm. W = 2 is met without waiting for the slow third.' },
    { title: 'Reply to the client', detail: 'The write has succeeded. Replica 3 is still behind.' },
    { title: 'Read from R replicas', detail: 'A later read asks two. At least one of them has the new version, and the newest wins.' },
    { title: 'Repair the stale one', detail: 'Read repair or a background process sends Replica 3 the value it missed.' },
  ],

  architecture: {
    caption: 'A smaller example than the siblings: N = 3, W = 2, R = 2. Pick a step number to highlight it.',
    height: 580,
    nodes: [
      n('client', 90, 290, 'user', 'Client', { sub: 'writes x', size: 'sm' }),
      n('co', 380, 290, 'network', 'Coordinator', { sub: 'N=3, W=2, R=2', tone: 'primary', size: 'sm' }),
      n('r1', 760, 80, 'database', 'Replica 1', { sub: 'new version', tone: 'accent', size: 'sm' }),
      n('r2', 760, 290, 'database', 'Replica 2', { sub: 'new version', tone: 'accent', size: 'sm' }),
      n('r3', 760, 500, 'database', 'Replica 3', { sub: 'slow, still old', tone: 'warn', size: 'sm' }),
    ],
    edges: [
      e('client', 'co', '1 · write', { step: 1, flow: true }),
      e('co', 'r1', '2 · send', { step: 2, flow: true }),
      e('co', 'r2', undefined, { step: 2, flow: true }),
      e('co', 'r3', undefined, { step: 2, dashed: true, tone: 'warn' }),
      e('r1', 'co', '3 · ack', { step: 3, dashed: true, tone: 'accent', bend: 110 }),
      e('r2', 'co', '3 · ack', { step: 3, dashed: true, tone: 'accent', bend: 90 }),
      e('co', 'client', '4 · OK', { step: 4, dashed: true, tone: 'primary', bend: 110 }),
      e('co', 'r2', '5 · read', { step: 5, tone: 'primary', bend: 90 }),
      e('co', 'r3', '5 · read', { step: 5, tone: 'primary', bend: 40 }),
      e('co', 'r3', '6 · repair', { step: 6, flow: true, tone: 'warn', bend: 220 }),
    ],
  },

  components: [
    { name: 'Replicas', role: 'The N nodes that hold each key.' },
    { name: 'Coordinator', role: 'Sends requests and counts replies.' },
    { name: 'Version', role: 'Orders values so the newest can be picked.' },
    { name: 'Read repair', role: 'Fixes a stale replica noticed during a read.' },
    { name: 'Anti-entropy', role: 'Compares replicas in the background and repairs differences.' },
    { name: 'Hinted handoff', role: 'Holds a write for a replica that is down, and delivers it later.' },
  ],

  advantages: ['No single leader to fail over.', 'Survives some replicas being down.', 'Latency set by the fastest W or R replicas, not the slowest.', 'Each request can pick its own level.'],
  tradeoffPoints: [
    'Overlap alone does **not** give full linearizability: concurrent writes and failed partial writes can still surprise.',
    'Larger W or R means **slower** and less available.',
    'Conflicting writes need a **resolution rule**.',
    'A **sloppy quorum**, which accepts stand-in nodes, breaks the overlap guarantee.',
  ],
  whenToUse: ['Highly available key-value storage.', 'You want to choose speed or freshness per request.', 'Writes must continue while a replica is down.'],
  whenNot: ['You need one strict order of all changes: use consensus.', 'You need multi-key transactions.', 'A single leader with followers already meets the need more simply.'],

  comparison: {
    columns: ['W, R (N = 3)', 'Writes survive', 'Reads survive', 'Reads see the latest write?'],
    rows: [
      ['3, 1', '0 failures', '2 failures', 'Yes'],
      ['2, 2', '1 failure', '1 failure', 'Yes'],
      ['1, 3', '2 failures', '0 failures', 'Yes'],
      ['1, 1', '2 failures', '2 failures', 'Not guaranteed'],
    ],
  },

  example: { title: 'A shopping cart' },

  takeaways: [
    'R + W > N makes read and write sets overlap.',
    'Quorums trade latency and availability for freshness.',
    'You still need versions to know which answer is newest.',
    'Overlap is not the same as consensus.',
    'N = 3 with W = R = 2 tolerates one failure for both.',
  ],

  related: [
    { slug: 'replication-lag', why: 'The single-leader alternative.' },
    { slug: 'raft', why: 'Majorities used to agree on an order.' },
    { slug: 'consistent-hashing', why: 'Choosing which nodes hold a key.' },
    { slug: 'consistency-models', why: 'What the levels promise.' },
  ],

  tryThis: ['Set **W = 1** and **R = 1** and count stale reads.', 'Raise them until **R + W > N**.', 'Take a replica **down** and keep both reads and writes working.'],
  comparisonTitle: 'Settings for three replicas',

  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['1 + 2 is not more than 3.', 'Right: 2 + 2 > 3.', 'More than needed.', 'It can be guaranteed.'] },
    { kind: 'Scenario', feedback: ['One replica is enough to read.', 'Right: writes need all five.', 'Writes are blocked.', 'Nothing is lost.'] },
    { kind: 'Multiple choice', feedback: ['Overlap does not order them.', 'Right: a conflict rule is needed.', 'There is no such rule.', 'Nothing merges by itself.'] },
  ],
  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'N = 3 and W = 2. A write reaches one replica, then the coordinator reports failure. What may a later read with R = 2 return?',
      options: ['It can return the new value or the old one, depending on which replicas answer', 'Always the old value, because the write failed', 'Always the new value', 'An error, permanently'],
      answer: 0,
      explanation: 'A failed quorum write is not rolled back. The one replica keeps the value, so a read that includes it may see it.',
      feedback: ['Right: “failed” does not mean “never happened”.', 'The one replica that stored it does not undo it.', 'A read may not include that replica.', 'Two healthy replicas can answer the read.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'A normal day', happens: 'Carts are stored on **three replicas** with W = 2 and R = 2.', response: 'Each request finishes as soon as two answer, so one slow machine is not noticed.' },
      { stage: 'One replica is down', happens: 'A machine is patched for an hour.', response: 'Two of three still answer, so adding and viewing items **keep working**.' },
      { stage: 'It comes back stale', happens: 'It missed an hour of writes.', response: 'Reads pick the newest version from the other replica, and repair or hinted handoff brings it up to date.' },
      { stage: 'Two are down', happens: 'Only one replica is reachable.', response: 'Quorum requests now **fail**. Either show an error or deliberately drop to W = 1 and accept stale or conflicting data.' },
      { stage: 'Two devices edit at once', happens: 'A phone and a laptop change the same cart together.', response: 'The quorum does not choose. Keep **both additions** by merging the two versions.' },
    ],
    moreTables: [],
    simNote: 'Each trial picks healthy replicas at random. There are no versions, concurrent writes, repair or network delays.',
  },
};
