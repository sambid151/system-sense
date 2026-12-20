import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const raftLesson: RichLesson = {
  everyday: {
    scenario: [
      'A class monitor **stops coming**, and the class needs exactly one replacement.',
      'Each student waits a **random** while before standing, so usually one stands first.',
      'Each student votes **once per round**, for one candidate.',
      'Winning needs **more than half** the class, so two winners in one round are impossible.',
    ],
    mapping: [
      ['The absent monitor', 'Failed leader', 1],
      ['The first to stand', 'Candidate', 2],
      ['Classmates voting', 'Followers', 3],
      ['More than half', 'Majority quorum', 4],
      ['The new monitor', 'New leader', 5],
    ],
    why: 'One vote each plus a majority rule guarantees at most one winner per round.',
    differs: [
      'A voter supports a candidate only if the candidate’s **log is at least as up to date** as the voter’s.',
      'A removed leader may not **know** it was replaced until it hears a newer term.',
      'Electing is only half the job: the leader then **replicates every change** to the others.',
    ],
  },

  whatIsIt: [
    '**Raft** is a consensus algorithm: it keeps several machines agreeing on one ordered list of changes.',
    'One **leader** is elected for a numbered **term**, and all changes go through it.',
    'An entry is **committed** once a majority of the cluster has stored it.',
    'Committed entries survive the failure of any minority.',
  ],

  whyNeed: {
    before: ['One server holds the truth, and if it dies the truth is gone or unreachable.', 'Promoting a backup by hand is slow and error-prone.'],
    atScale: ['Several copies must agree even while some are down or cut off.', 'Two leaders at once would create two different histories.'],
    benefits: ['Keeps working while a **majority** is healthy.', 'No split brain.', 'A new leader is chosen **automatically**.'],
  },

  steps: [
    { title: 'Elect a leader', detail: 'A follower that hears nothing for its random timeout starts a new term, votes for itself and asks the others. A majority of votes makes it leader.' },
    { title: 'A client writes to the leader', detail: 'All changes go through one node, which puts them in order.' },
    { title: 'Replicate the entry', detail: 'The leader appends it to its log and sends it to the four followers.' },
    { title: 'A majority stores it', detail: 'Followers 1 and 2 answer. With the leader that is three of five.' },
    { title: 'Commit and reply', detail: 'The leader marks the entry committed, applies it and answers the client.' },
    { title: 'Repair the laggards', detail: 'The leader keeps resending missing entries until followers 3 and 4 match.' },
  ],

  architecture: {
    caption: 'A five-node cluster: one leader and four followers, two of them behind. Pick a step number to highlight it.',
    height: 640,
    nodes: [
      n('client', 90, 320, 'user', 'Client', { sub: 'writes', size: 'sm' }),
      n('lead', 380, 320, 'crown', 'Leader', { sub: 'term 3', tone: 'primary', size: 'sm' }),
      n('f1', 790, 70, 'server', 'Follower 1', { sub: 'up to date', tone: 'accent', size: 'sm' }),
      n('f2', 790, 230, 'server', 'Follower 2', { sub: 'up to date', tone: 'accent', size: 'sm' }),
      n('f3', 790, 410, 'server', 'Follower 3', { sub: 'behind', tone: 'warn', size: 'sm' }),
      n('f4', 790, 570, 'server', 'Follower 4', { sub: 'behind', tone: 'warn', size: 'sm' }),
    ],
    edges: [
      e('lead', 'f1', '1 · vote?', { step: 1, dashed: true, tone: 'primary', bend: -100 }),
      e('lead', 'f2', undefined, { step: 1, dashed: true, tone: 'primary', bend: -60 }),
      e('lead', 'f3', undefined, { step: 1, dashed: true, tone: 'primary', bend: 60 }),
      e('lead', 'f4', undefined, { step: 1, dashed: true, tone: 'primary', bend: 40 }),
      e('client', 'lead', '2 · write', { step: 2, flow: true }),
      e('lead', 'f1', '3 · append', { step: 3, flow: true }),
      e('lead', 'f2', undefined, { step: 3, flow: true }),
      e('lead', 'f3', undefined, { step: 3, dashed: true }),
      e('lead', 'f4', undefined, { step: 3, dashed: true }),
      e('f1', 'lead', '4 · stored', { step: 4, dashed: true, tone: 'accent', bend: -90 }),
      e('f2', 'lead', '4 · stored', { step: 4, dashed: true, tone: 'accent', bend: -60 }),
      e('lead', 'client', '5 · OK', { step: 5, dashed: true, tone: 'primary', bend: 100 }),
      e('lead', 'f4', '6 · resend', { step: 6, flow: true, tone: 'warn', bend: 90 }),
    ],
  },

  components: [
    { name: 'Term', role: 'A numbered period with at most one leader. A higher term always wins.' },
    { name: 'Log', role: 'The ordered list of commands each node holds.' },
    { name: 'Election timeout', role: 'A random wait after which a follower stands for election.' },
    { name: 'Heartbeat', role: 'The leader’s regular message that stops others standing.' },
    { name: 'Commit index', role: 'How far a majority has stored the log.' },
    { name: 'State machine', role: 'Applies committed commands, for example to a key-value map.' },
  ],

  advantages: ['Strong consistency for the data it manages.', 'Automatic, safe leader replacement.', 'Designed to be understandable, and widely used.', 'Tolerates any minority of failures.'],
  tradeoffPoints: [
    'Every write waits for a **majority** to store it.',
    'All writes go through **one node**, which limits throughput.',
    'A minority side of a partition **cannot accept writes**.',
    'Writes pause during an **election**.',
    'Spreading nodes far apart makes every commit slow.',
  ],
  whenToUse: ['Cluster metadata, configuration and service discovery.', 'Locks and leader election for other systems.', 'Any data that must never fork.'],
  whenNot: ['High-volume data where some staleness is fine.', 'Two nodes: a majority of two is two, so one failure stops everything.', 'Building it yourself: use a tested implementation.'],

  comparison: {
    columns: ['Nodes', 'Majority', 'Failures tolerated', 'Note'],
    rows: [
      ['1', '1', '0', 'No redundancy'],
      ['3', '2', '1', 'The common minimum'],
      ['4', '3', '1', 'No better than three'],
      ['5', '3', '2', 'Popular for critical data'],
    ],
  },

  example: { title: 'A cluster’s configuration store' },

  takeaways: [
    'One leader per term.',
    'A majority is needed both to elect and to commit.',
    '2f + 1 nodes tolerate f failures.',
    'Random timeouts make split votes rare.',
    'A committed entry is never lost while a majority survives.',
  ],

  related: [
    { slug: 'failure-detection', why: 'Deciding the leader is gone.' },
    { slug: 'quorums', why: 'Majorities without a leader.' },
    { slug: 'leases-and-fencing', why: 'Locks built on consensus.' },
    { slug: 'cap-theorem', why: 'Raft chooses consistency in a partition.' },
  ],

  tryThis: ['Keep **fixed** timeouts and crash the leader.', 'Switch to **random** timeouts and crash it again.', 'Restart the crashed node and watch it rejoin as a follower.'],
  comparisonTitle: 'Cluster sizes',

  quizNotes: [
    { kind: 'Multiple choice', feedback: ['It can do better.', 'Right: three of five remain.', 'Two would not be a majority.', 'One node cannot decide.'] },
    { kind: 'Multiple choice', feedback: ['Votes are not encrypted by this.', 'Right: usually a single candidate starts first.', 'It does not extend terms.', 'Unrelated to disks.'] },
    { kind: 'Predict the outcome', feedback: ['That would be split brain.', 'Right: only the majority side can.', 'The majority side works.', 'Smaller groups lose.'] },
  ],
  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'An old leader is cut off, the others elect a new one for term 4, then the old leader (term 3) reconnects and sends entries. What happens?',
      options: ['Followers reject them, and the old leader steps down on seeing term 4', 'Both lead side by side', 'The old leader takes over because it was first', 'The cluster stops permanently'],
      answer: 0,
      explanation: 'Every message carries a term. A lower term is rejected, and the reply tells the old leader that it is out of date.',
      feedback: ['Right: the higher term wins.', 'Followers in term 4 will not accept term 3 entries.', 'Age gives no priority; the term number does.', 'It carries on with the term 4 leader.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'A steady cluster', happens: 'A scheduler keeps its desired state on **five nodes**.', response: 'Every change goes to the leader and is committed once three nodes hold it.' },
      { stage: 'The leader dies', happens: 'Heartbeats stop.', response: 'After a random timeout one follower stands, gets three votes and leads the next term. Writes pause for a moment and then continue.' },
      { stage: 'The network splits', happens: 'The old leader and one follower are cut off from the other three.', response: 'The three elect a leader and carry on. The old leader cannot reach a majority, so **nothing it accepts is committed**.' },
      { stage: 'The split heals', happens: 'The old leader hears a higher term.', response: 'It steps down, and its uncommitted entries are replaced by the new leader’s log.' },
      { stage: 'Three nodes fail', happens: 'Only two of five remain.', response: 'No majority, so **no writes**. This is deliberate: waiting is safer than inventing a second history.' },
    ],
    moreTables: [],
    simNote: 'It shows leader election only. There is no log replication, no partition, and every vote request arrives.',
  },
};
