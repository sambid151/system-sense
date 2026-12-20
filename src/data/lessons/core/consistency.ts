import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const consistencyLesson: RichLesson = {
  everyday: {
    scenario: [
      'An office announcement is pinned to **one notice board** that everyone reads.',
      'The moment it is up, everyone who looks sees **the same thing**.',
      'The same news passed by **word of mouth** travels quickly, but not to everyone at once.',
      'Ask the wrong colleague too early and you hear **yesterday’s news**.',
    ],
    mapping: [
      ['A new notice', 'Write', 1],
      ['One board everyone reads', 'Strong consistency', 2],
      ['Word of mouth', 'Eventual consistency', 3],
      ['Asking a colleague', 'Read', 4],
      ['News still travelling', 'Stale window', 5],
    ],
    why: 'It separates “everyone sees it now” from “everyone will see it in the end”.',
    differs: [
      'There is no single board: **strong** systems make several copies behave as if there were one, by coordinating.',
      'Systems offer **levels in between**, such as read-your-writes and causal consistency.',
      '“Eventually” promises **no time limit**. It is usually quick, until something is wrong.',
    ],
  },

  whatIsIt: [
    'A **consistency model** is a promise about what a read can return after a write.',
    '**Strong** (linearizable): once a write succeeds, every later read sees it.',
    '**Eventual**: if writes stop, all copies end up the same.',
    '**Session guarantees** sit between: for example, you always see your own changes.',
  ],

  whyNeed: {
    before: ['One copy of the data is naturally consistent.', 'Nobody has to think about which copy answers.'],
    atScale: ['Copies in many places make “the latest value” a question.', 'Waiting for all of them makes every write as slow as the farthest one.'],
    benefits: ['**Strong**: code that is easy to reason about.', '**Eventual**: low latency, and it keeps working when a copy is down.', 'Choosing **per feature** gets both.'],
  },

  steps: [
    { title: 'Write a value', detail: 'The writer sends the new value to a replica.' },
    { title: 'Strong path: wait for a majority', detail: 'The write is confirmed only once two of the three replicas have it.' },
    { title: 'Spread to the rest', detail: 'The third replica receives it later. Until then it is behind.' },
    { title: 'Strong read', detail: 'The reader asks a majority, so at least one answer has the new value, and returns the newest.' },
    { title: 'Eventual read', detail: 'The reader asks any one replica. It is fast, and it may return the old value.' },
  ],

  architecture: {
    caption: 'Replica C has not caught up yet. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('w', 90, 260, 'user', 'Writer', { sub: 'updates', size: 'sm' }),
      n('a', 420, 80, 'database', 'Replica A', { sub: 'new value', tone: 'accent', size: 'sm' }),
      n('b', 420, 260, 'database', 'Replica B', { sub: 'new value', tone: 'accent', size: 'sm' }),
      n('c', 420, 460, 'database', 'Replica C', { sub: 'still old', tone: 'warn', size: 'sm' }),
      n('sr', 820, 170, 'user', 'Strong reader', { sub: 'asks 2 of 3', tone: 'primary', size: 'sm' }),
      n('er', 820, 460, 'user', 'Eventual reader', { sub: 'asks any one', size: 'sm' }),
    ],
    edges: [
      e('w', 'a', '1 · write', { step: 1, flow: true }),
      e('a', 'b', '2 · copy', { step: 2, flow: true, tone: 'accent' }),
      e('a', 'w', '2 · OK', { step: 2, dashed: true, tone: 'primary', bend: -80 }),
      e('a', 'c', '3 · later', { step: 3, dashed: true, tone: 'warn', bend: 260 }),
      e('sr', 'a', '4 · ask', { step: 4, tone: 'accent' }),
      e('sr', 'b', undefined, { step: 4, tone: 'accent' }),
      e('er', 'c', '5 · may be old', { step: 5, dashed: true, tone: 'warn' }),
    ],
  },

  components: [
    { name: 'Replicas', role: 'Copies of the data.' },
    { name: 'Consistency level', role: 'How many replicas must answer, often chosen per request.' },
    { name: 'Version or timestamp', role: 'Tells which of two answers is newer.' },
    { name: 'Anti-entropy', role: 'Background repair that brings replicas back in step.' },
    { name: 'Session token', role: 'Remembers what a user has written or seen, for session guarantees.' },
  ],

  advantages: ['Strong: no surprising old values.', 'Eventual: low latency and high availability.', 'Session guarantees remove the most visible oddities cheaply.'],
  tradeoffPoints: [
    'Strong reads and writes **wait** for other replicas.',
    'Strong consistency may **refuse requests** during a partition.',
    'Eventual consistency pushes the problem into **application code**.',
    'Stale windows are short until a replica is slow, and then they are not.',
  ],
  whenToUse: ['Strong: balances, inventory, locks, permissions.', 'Eventual: view counts, feeds, search indexes.', 'Session guarantees: anything a user edits and then looks at.'],
  whenNot: ['Do not pay for strong reads on data where a few seconds’ age changes nothing.', 'Do not rely on eventual reads to enforce a limit or uniqueness.', 'Do not assume “eventual” means a few milliseconds.'],

  comparison: {
    columns: ['Level', 'Promise', 'Cost', 'Example'],
    rows: [
      ['Strong', 'Every read sees the latest write', 'Coordination on each request', 'Account balance'],
      ['Causal', 'Effects never appear before causes', 'Tracking dependencies', 'Comments and replies'],
      ['Read-your-writes', 'You see your own changes', 'Session tracking', 'Profile edits'],
      ['Eventual', 'Copies agree in the end', 'Stale reads', 'Like counts'],
    ],
  },

  example: { title: 'A social app' },

  takeaways: [
    'Consistency is a promise about what reads return.',
    'Stronger promises cost latency and availability.',
    'Eventual means converging, with no deadline.',
    'Session guarantees fix the surprises users notice.',
    'Choose per feature.',
  ],

  related: [
    { slug: 'cap-theorem', why: 'What happens to these promises in a partition.' },
    { slug: 'quorums', why: 'Tuning how many replicas answer.' },
    { slug: 'replication-lag', why: 'Where stale reads come from.' },
    { slug: 'raft', why: 'How strong consistency is often built.' },
  ],

  tryThis: [],
  comparisonTitle: 'Comparing consistency levels',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'A comment thread shows a reply before the comment it answers. Which guarantee is missing?',
      options: ['Causal consistency', 'Durability', 'Encryption in transit', 'Horizontal scaling'],
      answer: 0,
      explanation: 'The reply was caused by the comment, so anyone who sees the reply should already see the comment.',
      feedback: ['Right: causes must become visible before their effects.', 'Both messages were stored; only their order of appearance is wrong.', 'Encryption does not order messages.', 'Adding machines does not by itself keep cause before effect.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Post something', happens: 'A user publishes a post. It is saved on one replica and copied to others.', response: 'Confirm the write once a **majority** has it, so it survives the loss of one machine.' },
      { stage: 'Refresh at once', happens: 'Their next read lands on a replica that has not caught up, and the post is **missing**.', response: 'Give **read-your-writes**: for this user, read from an up-to-date replica for a short time.' },
      { stage: 'A friend looks', happens: 'The friend sees it a moment later.', response: 'That is fine. **Eventual** consistency is enough for other people’s feeds.' },
      { stage: 'Change the password', happens: 'The old password must stop working at once.', response: 'Use a **strong** write and strong reads for credentials, and accept the extra latency.' },
      { stage: 'One replica lags badly', happens: 'It is minutes behind.', response: 'Watch lag and stop sending reads to it. “Eventual” gave no promise about how long.' },
    ],
    moreTables: [],
  },
};
