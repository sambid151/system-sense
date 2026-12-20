import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const capLesson: RichLesson = {
  everyday: {
    scenario: [
      'Two shop branches keep **one stock list** and confirm each sale with each other by phone.',
      'One afternoon the **line goes dead**. Neither knows what the other is selling.',
      'A branch can **refuse to sell** until the line is back, so it never oversells.',
      'Or it can **keep selling** and sort out any double sale afterwards.',
    ],
    mapping: [
      ['A customer asking to buy', 'Request', 1],
      ['The dead phone line', 'Network partition', 2],
      ['Refusing the sale', 'Consistency (CP)', 3],
      ['Selling anyway', 'Availability (AP)', 4],
      ['Comparing lists afterwards', 'Reconciliation', 5],
    ],
    why: 'The shop cannot both be sure its list is right and keep selling while it cannot check. A distributed system cut in two faces the same choice.',
    differs: [
      'The choice can differ **per operation**: refuse a withdrawal, accept a “like”.',
      'In a quorum system the **larger side** of a split often keeps working; only the smaller side must refuse.',
      'With no partition you can have both, but stronger consistency still costs **latency**.',
    ],
  },

  whatIsIt: [
    'The **CAP theorem** is about copies of data on machines that may lose contact.',
    '**Consistency**: every read sees the latest successful write (linearizability).',
    '**Availability**: every request to a working node gets a real answer, not an error.',
    '**Partition tolerance**: the system carries on although messages between nodes are lost.',
  ],

  whyNeed: {
    before: ['With one database there is one truth and nothing to choose.', 'Designs are often drawn as if the network never fails.'],
    atScale: ['Copies in several zones or regions **will** lose contact now and then.', 'If nobody decided the behaviour, the database’s default decides it for you.'],
    benefits: ['A **deliberate** failure behaviour for each operation.', 'Clear expectations for users and support.', 'A plan for merging data afterwards.'],
  },

  steps: [
    { title: 'A write arrives during a partition', detail: 'Client 1 writes to Node A, which can no longer reach Node B.' },
    { title: 'Replication fails', detail: 'A cannot tell whether B is down or merely unreachable, and B may still be serving clients.' },
    { title: 'CP: refuse', detail: 'A returns an error (or waits) because it cannot guarantee that every reader will see the write.' },
    { title: 'AP: accept and answer', detail: 'A stores the write and replies OK. Client 2, reading from B, still gets the old value.' },
    { title: 'The partition heals', detail: 'The nodes exchange what they missed. If both accepted writes to the same item, a rule must pick or merge them.' },
  ],

  architecture: {
    caption: 'The link between the two nodes is cut. Steps 3 and 4 are the two alternatives, not a sequence. Pick a step number to highlight it.',
    height: 460,
    nodes: [
      n('c1', 90, 220, 'user', 'Client 1', { sub: 'writes', size: 'sm' }),
      n('a', 370, 220, 'server', 'Node A', { sub: 'zone 1', tone: 'primary', size: 'sm' }),
      n('b', 660, 220, 'server', 'Node B', { sub: 'zone 2', tone: 'primary', size: 'sm' }),
      n('c2', 910, 220, 'user', 'Client 2', { sub: 'reads', size: 'sm' }),
    ],
    edges: [
      e('c1', 'a', '1 · write', { step: 1, flow: true }),
      e('a', 'b', '2 · ✗ cut', { step: 2, dashed: true, tone: 'danger' }),
      e('a', 'c1', '3 · error', { step: 3, dashed: true, tone: 'warn', bend: 140 }),
      e('a', 'c1', '4 · OK', { step: 4, tone: 'accent', bend: -140 }),
      e('c2', 'b', '4 · old', { step: 4, tone: 'accent' }),
      e('a', 'b', '5 · merge', { step: 5, dashed: true, tone: 'primary', bend: -240 }),
    ],
  },

  components: [
    { name: 'Replicas', role: 'The nodes holding copies, here A and B.' },
    { name: 'Replication link', role: 'The network path that a partition breaks.' },
    { name: 'Quorum', role: 'Lets the majority side stay consistent while the minority refuses.' },
    { name: 'Conflict rule', role: 'Decides how to merge writes accepted on both sides.' },
    { name: 'Timeout', role: 'How long a node waits before treating a peer as unreachable.' },
  ],

  advantages: ['Forces a clear decision about failures before they happen.', 'Lets you choose differently for different data.', 'Explains why some databases return errors and others return old data.'],
  tradeoffPoints: [
    'Choosing **CP** means errors or waiting for some users during a partition.',
    'Choosing **AP** means stale reads and **conflicting writes** to clean up.',
    'It says nothing about **latency** in normal operation.',
    'Its definitions are strict, so labelling a whole product “CP” or “AP” usually misleads.',
  ],
  whenToUse: ['Designing replicated data across zones or regions.', 'Deciding what a feature should do when a dependency is unreachable.', 'Comparing database consistency settings.'],
  whenNot: ['A single database with no replicas has nothing to trade.', 'Do not use it to explain slowness: that is latency, not CAP.', 'Do not stamp one label on a whole system; look at each operation.'],

  comparison: {
    columns: ['Choice', 'During a partition you get', 'You give up', 'Fits'],
    rows: [
      ['CP', 'Correct data', 'Some requests fail', 'Money, seats, locks'],
      ['AP', 'An answer every time', 'Freshness, and conflicts later', 'Carts, likes, presence'],
    ],
  },

  example: { title: 'A bank app and its like button' },

  takeaways: [
    'Partitions happen, so the real choice is between consistency and availability while one lasts.',
    'CP refuses; AP answers with what it has.',
    'Decide per operation, not per company or database.',
    'AP needs a written rule for merging.',
    'Without a partition the trade is between consistency and latency.',
  ],

  related: [
    { slug: 'consistency-models', why: 'The levels between strong and eventual.' },
    { slug: 'quorums', why: 'How a majority side stays consistent.' },
    { slug: 'raft', why: 'A consistent choice, built on majorities.' },
    { slug: 'replication-lag', why: 'Staleness without any partition.' },
  ],

  tryThis: [
    'Read each situation and decide **before** pressing a button.',
    'Ask: what is worse here, an error or a wrong answer?',
    'Get four right in a row.',
  ],
  comparisonTitle: 'The two choices',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'A five-node majority-quorum database splits into a group of three and a group of two. What can the group of two do with writes?',
      options: ['Accept them normally', 'Reject them, because it cannot reach a majority', 'Accept them and discard the other group’s writes', 'Vote itself the new majority'],
      answer: 1,
      explanation: 'A write needs three of five. The group of three can still make progress; the group of two cannot, which is how two conflicting histories are prevented.',
      feedback: ['Two acknowledgements do not reach the required three.', 'Right: it stays consistent by refusing.', 'Nothing lets a minority override the majority.', 'The majority is counted out of all five nodes, not out of the ones it can see.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'A normal day', happens: 'A bank app runs in **two zones** that replicate to each other.', response: 'Every write reaches both, so reads in either zone agree. No choice has to be made yet.' },
      { stage: 'The link is cut', happens: 'Both zones are healthy, but they **cannot reach each other**.', response: 'Each zone must decide what to do without knowing what the other is doing.' },
      { stage: 'A withdrawal', happens: 'A customer tries to take out most of their balance.', response: 'Choose **consistency**: allow it only on the side that can confirm with a majority, and show an error on the other. An error is better than paying twice.' },
      { stage: 'A “like” on a post', happens: 'Someone taps like in the cut-off zone.', response: 'Choose **availability**: accept it locally. A count that is briefly wrong harms nobody.' },
      { stage: 'The link returns', happens: 'The two zones hold different like counts.', response: 'Merge by **adding the increments** from both sides. Taking whichever total was written last would lose likes.' },
    ],
    moreTables: [
      {
        title: 'Ways to merge after accepting writes on both sides',
        columns: ['Rule', 'How it works', 'Watch out for'],
        rows: [
          ['Last write wins', 'Keep the value with the latest timestamp', 'Silently loses the other write; clocks disagree'],
          ['Keep both versions', 'Return all versions to the application', 'The application must merge them'],
          ['Mergeable types (CRDTs)', 'Counters and sets that combine without conflict', 'Only some data fits'],
        ],
      },
    ],
    simNote: 'It is a set of decisions, not a network. No real replication, quorum or merging happens.',
  },
};
