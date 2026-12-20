import type { RichLesson } from '../../types';
import { e, n } from '../notes/dsl';
import { replicationGuided } from './guided/databases';

export const replicationLesson: RichLesson = {
  everyday: {
    scenario: [
      'A head office keeps the **official price list** and couriers copies to every branch.',
      'Customers can ask **any branch**, so head office is not swamped.',
      'The courier takes time, so a branch may still show **yesterday’s list**.',
      'If you have just changed your own details, you ring **head office** to be sure.',
    ],
    mapping: [
      ['Head office', 'Leader (primary) database', 1],
      ['Branch offices', 'Follower (replica) databases', 2],
      ['The courier’s travel time', 'Replication lag', 3],
      ['Reading yesterday’s list', 'Stale read', 4],
      ['Ringing head office after your own change', 'Read-your-writes routing', 5],
    ],
    why: 'Copies placed in many places serve more readers, at the price of being a little behind.',
    differs: [
      'A courier delivers in order or not at all. A follower can fall **far behind** under load or during a network fault.',
      'If head office burns down, promoting a branch may **lose changes** that had not arrived.',
      'Promoting a new leader needs care so that **two leaders** never accept writes at once.',
    ],
  },

  whatIsIt: [
    '**Replication** keeps copies of the same data on several machines.',
    'In **leader–follower** replication all writes go to one leader.',
    'The leader streams each change to **followers**, which serve reads.',
    '**Lag** is how far behind a follower is.',
  ],

  whyNeed: {
    before: ['One database serves every read and write.', 'If it fails, the service is down and data may be lost.'],
    atScale: ['Reads usually far outnumber writes.', 'Users in other regions wait on a distant server.'],
    benefits: ['**Read scaling** across followers.', 'A ready **standby** for failover.', 'Copies closer to users.'],
  },

  steps: [
    { title: 'Write to the leader', detail: 'The leader validates it and appends it to its replication log.' },
    { title: 'Stream to followers', detail: 'Followers receive and apply the log in order. Follower 2 is slow, so it is behind.' },
    { title: 'Acknowledge the client', detail: 'Asynchronous: reply at once. Synchronous: wait until at least one follower confirms.' },
    { title: 'Serve reads', detail: 'Reads go to followers. A read from a lagging follower returns old data.' },
    { title: 'Fail over', detail: 'A controller watches the leader. If it dies, a follower is promoted and clients are redirected.' },
  ],
  architecture: {
    caption: 'Writes go to the leader and are copied to both followers. Follower 2 is lagging, so reads from it can be stale. Pick a step number to highlight it.',
    height: 540,
    nodes: [
      n('app', 90, 300, 'server', 'Application', { sub: 'writes and reads', size: 'sm' }),
      n('leader', 410, 300, 'database', 'Leader', { sub: 'all writes', size: 'sm', tone: 'primary' }),
      n('ctl', 760, 300, 'shield', 'Controller', { sub: 'handles failover', size: 'sm', tone: 'muted' }),
      n('f1', 760, 130, 'database', 'Follower 1', { sub: 'caught up', size: 'sm', tone: 'accent' }),
      n('f2', 760, 470, 'database', 'Follower 2', { sub: 'lagging', size: 'sm', tone: 'warn' }),
    ],
    edges: [
      e('app', 'leader', '1 · write', { step: 1, flow: true }),
      e('leader', 'f1', '2 · stream', { step: 2, flow: true, tone: 'accent' }),
      e('leader', 'f2', '2 · delayed', { step: 2, flow: true, dashed: true, tone: 'warn' }),
      e('leader', 'app', '3 · ack', { step: 3, dashed: true, tone: 'primary', bend: -110 }),
      e('app', 'f1', '4 · read', { step: 4, tone: 'accent' }),
      e('app', 'f2', '4 · stale read', { step: 4, dashed: true, tone: 'warn' }),
      e('ctl', 'leader', '5 · watch', { step: 5, dashed: true, tone: 'muted' }),
      e('ctl', 'f1', '5 · promote', { step: 5, dashed: true, tone: 'muted' }),
    ],
  },

  components: [
    { name: 'Leader', role: 'Accepts all writes and orders them.' },
    { name: 'Replication log', role: 'The ordered stream of changes sent to followers.' },
    { name: 'Followers', role: 'Apply the log and serve reads.' },
    { name: 'Router or driver', role: 'Sends writes to the leader and chooses a node for each read.' },
    { name: 'Failover controller', role: 'Detects a dead leader and promotes a follower safely.' },
  ],

  advantages: ['More read capacity.', 'Higher availability with a standby.', 'Backups and analytics can use a follower.'],
  tradeoffPoints: [
    'Followers can be **stale**.',
    'Asynchronous replication can **lose recent writes** on failover.',
    'Synchronous replication makes writes **slower** and can stall them.',
    'It does **not** increase write capacity: every replica applies every write.',
  ],
  whenToUse: ['Read-heavy workloads.', 'You need to survive a database machine failing.'],
  whenNot: ['Writes are the bottleneck: you need partitioning.', 'Every read must be current and you cannot route around lag.'],

  comparison: {
    columns: ['Mode', 'Write waits for', 'Strength', 'Weakness'],
    rows: [
      ['Asynchronous', 'Leader only', 'Fast writes', 'Lag; possible loss on failover'],
      ['Semi-synchronous', 'One follower', 'Acknowledged writes exist twice', 'Extra round trip'],
      ['Synchronous (all)', 'Every follower', 'All copies current', 'One slow node stalls writes'],
    ],
  },

  // Told in stages by guided.scenario.
  example: { title: 'A profile page' },

  takeaways: [
    'Followers scale reads and provide failover; they do not scale writes.',
    'Asynchronous replication means stale reads are possible.',
    'Read-your-writes and monotonic reads are fixed by routing.',
    'Failover needs care to avoid lost writes and two leaders.',
  ],

  related: [
    { slug: 'quorums', why: 'Replication without a single leader.' },
    { slug: 'partitioning', why: 'How to scale writes.' },
    { slug: 'raft', why: 'Agreeing safely on a new leader.' },
    { slug: 'failure-detection', why: 'Noticing that the leader has died.' },
  ],

  tryThis: [
    'Send reads to **any follower**, press **Save profile**, then **Read profile** immediately.',
    'Switch to **read-your-writes** and repeat.',
    'Click a follower to take it **offline**, save a few times, then bring it back and watch it catch up.',
  ],
  guided: replicationGuided,
  comparisonTitle: 'Comparing replication modes',

  quizNotes: [
    { kind: 'Scenario', feedback: ['Right: they did not see their own write.', 'The write was saved; it just has not reached that follower.', 'There is no network partition here.', 'Atomicity is about all-or-nothing changes.'] },
    { kind: 'Multiple choice', feedback: ['Followers do store data.', 'Right: the writes not yet sent are missing from the new leader.', 'Promotion does not delete logs.', 'Databases persist writes to a log on disk.'] },
    { kind: 'Scenario', feedback: ['Right: one follower never goes backwards in time for that user.', 'More followers can make it worse.', 'There is no cache involved.', 'A bigger leader does not change which follower answers.'] },
  ],
  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'Writes are overloading the leader. You add three more followers. What happens to write capacity?',
      options: ['It roughly triples', 'It stays about the same, or gets slightly worse', 'Writes move to the followers', 'Lag disappears'],
      answer: 1,
      explanation: 'Every write still goes through the leader, and every follower must apply it. Partition the data to scale writes.',
      feedback: ['Only reads can be spread over followers.', 'Right: the leader has even more replicas to feed.', 'Followers do not accept writes in this design.', 'More followers do not reduce lag.'],
    },
  ],
};
