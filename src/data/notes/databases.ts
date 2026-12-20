import type { ConceptNotes } from '../../types';
import { e, n } from './dsl';

const ROW = [120, 310, 500, 690, 880];

export const databaseNotes: Record<string, ConceptNotes> = {
  'replication-lag': {
    explanation: [
      {
        heading: 'How leader–follower replication works',
        points: [
          'Every **write goes to the leader**, which streams the change to followers.',
          '**Followers serve reads**, which spreads read traffic and gives a ready replacement if the leader dies.',
          'With **asynchronous** replication the leader does not wait, so writes are fast but followers fall behind by milliseconds to minutes.',
        ],
      },
      {
        heading: 'What lag breaks',
        points: [
          '**Read-your-writes**: you save a change, refresh, and do not see it.',
          '**Monotonic reads**: a second refresh hits a more lagged follower and shows an older state.',
          '**Consistent prefix**: an answer appears before the question it replies to.',
          'Failover with async replication can **lose the last acknowledged writes**.',
        ],
      },
      {
        heading: 'How to fix it',
        points: [
          'Send a user’s reads to the **leader for a few seconds** after they write.',
          'Or remember the write’s **log position** and only read from a follower that has reached it.',
          '**Pin each user to one follower** so time never goes backwards for them.',
          'Replicate **synchronously to one follower** if losing acknowledged writes is unacceptable (writes get slower).',
        ],
      },
    ],
    analogyScene: {
      caption: 'Branch A already has the new notice; Branch B’s courier is still on the road, so you see your old address there.',
      nodes: [
        n('office', 500, 80, '🏢', 'Head office', { sub: 'updates the price list to v2', tone: 'primary' }),
        n('a', 200, 330, '🏬', 'Branch A', { sub: 'notice board updated', chips: ['v2'], tone: 'accent' }),
        n('you', 500, 330, '🧍', 'You', { sub: 'just changed your address' }),
        n('b', 830, 330, '🏬', 'Branch B', { sub: 'courier still on the way', chips: ['v1'], tone: 'warn' }),
      ],
      edges: [
        e('office', 'a', 'courier arrived', { flow: true, tone: 'accent' }),
        e('office', 'b', 'on the way…', { flow: true, dashed: true, tone: 'warn' }),
        e('you', 'b', 'old address', { tone: 'danger' }),
        e('you', 'office', 'ask head office', { tone: 'accent', dashed: true }),
      ],
    },
    conceptScene: {
      caption: 'Follower 2 has not applied v2 yet, so reading from it is stale. Read-your-writes routes your own reads to the leader for a while.',
      nodes: [
        n('leader', 500, 80, 'database', 'Leader', { sub: 'every write lands here (v2)', tone: 'primary' }),
        n('f1', 200, 330, 'database', 'Follower 1', { sub: 'caught up', chips: ['v2'], tone: 'accent' }),
        n('you', 500, 330, 'user', 'You', { sub: 'saved v2, now reading' }),
        n('f2', 830, 330, 'database', 'Follower 2', { sub: 'lagging by 1.5 s', chips: ['v1'], tone: 'warn' }),
      ],
      edges: [
        e('leader', 'f1', 'replicated', { flow: true, tone: 'accent' }),
        e('leader', 'f2', 'replicating…', { flow: true, dashed: true, tone: 'warn' }),
        e('you', 'f2', 'stale: v1', { tone: 'danger' }),
        e('you', 'leader', 'read-your-writes', { tone: 'accent', dashed: true }),
      ],
    },
  },

  quorums: {
    explanation: [
      {
        heading: 'The rule',
        points: [
          'Keep **N copies**. A write waits for **W acknowledgements**; a read asks **R replicas** and keeps the newest answer.',
          'If **R + W > N**, the replicas you wrote to and the ones you read from **must overlap**, so the read sees the write.',
          'An operation keeps working while at least W (or R) replicas are reachable.',
        ],
      },
      {
        heading: 'Choosing W and R',
        points: [
          '**N = 3, W = 2, R = 2** is the classic balance: survives one failed replica for both reads and writes.',
          '**W = N** makes every write fail if any replica is down.',
          '**W = 1, R = 1** is fast but reads may miss recent writes.',
          'Read-heavy systems sometimes pick **W = N, R = 1**.',
        ],
      },
      {
        heading: 'What quorums do not solve',
        points: [
          '**Sloppy quorums** (writing to stand-in nodes during failures) break the overlap guarantee.',
          '**Concurrent writes** still need versions or a rule such as last-write-wins.',
          '**Read repair** and **anti-entropy** jobs bring lagging replicas back in line.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Three siblings confirmed the new plan; the asker checks three. Sibling 3 is in both groups, so the asker always hears the new plan.',
      height: 420,
      nodes: [
        n('you', 220, 70, '📱', 'You change the plan', { sub: 'done once 3 confirm', tone: 'primary' }),
        n('asker', 780, 70, '🙋', 'Asker', { sub: 'asks 3, trusts the newest', tone: 'primary' }),
        n('s1', ROW[0], 290, '👧', 'Sibling 1', { size: 'sm', chips: ['new ✓'] }),
        n('s2', ROW[1], 290, '👦', 'Sibling 2', { size: 'sm', chips: ['new ✓'] }),
        n('s3', ROW[2], 290, '👩', 'Sibling 3', { size: 'sm', sub: 'in both groups', chips: ['new ✓'], tone: 'accent' }),
        n('s4', ROW[3], 290, '🧔', 'Sibling 4', { size: 'sm', chips: ['old'] }),
        n('s5', ROW[4], 290, '👨', 'Sibling 5', { size: 'sm', chips: ['old'] }),
      ],
      edges: [
        e('you', 's1', undefined, { flow: true, tone: 'primary' }),
        e('you', 's2', '3 confirm', { flow: true, tone: 'primary' }),
        e('you', 's3', undefined, { flow: true, tone: 'primary' }),
        e('asker', 's3', undefined, { tone: 'accent' }),
        e('asker', 's4', 'ask 3', { tone: 'accent' }),
        e('asker', 's5', undefined, { tone: 'accent' }),
      ],
    },
    conceptScene: {
      caption: 'N = 5, W = 3, R = 3. Since 3 + 3 > 5, the read set always includes at least one replica that has v7.',
      height: 420,
      nodes: [
        n('writer', 220, 70, 'server', 'Writer', { sub: 'waits for W = 3 acks', tone: 'primary' }),
        n('reader', 780, 70, 'server', 'Reader', { sub: 'asks R = 3, keeps newest', tone: 'primary' }),
        n('r1', ROW[0], 290, 'database', 'R1', { size: 'sm', chips: ['v7'] }),
        n('r2', ROW[1], 290, 'database', 'R2', { size: 'sm', chips: ['v7'] }),
        n('r3', ROW[2], 290, 'database', 'R3', { size: 'sm', sub: 'overlap', chips: ['v7'], tone: 'accent' }),
        n('r4', ROW[3], 290, 'database', 'R4', { size: 'sm', chips: ['v6'] }),
        n('r5', ROW[4], 290, 'database', 'R5', { size: 'sm', chips: ['v6'] }),
      ],
      edges: [
        e('writer', 'r1', undefined, { flow: true, tone: 'primary' }),
        e('writer', 'r2', 'W = 3', { flow: true, tone: 'primary' }),
        e('writer', 'r3', undefined, { flow: true, tone: 'primary' }),
        e('reader', 'r3', undefined, { tone: 'accent' }),
        e('reader', 'r4', 'R = 3', { tone: 'accent' }),
        e('reader', 'r5', undefined, { tone: 'accent' }),
      ],
    },
  },

  partitioning: {
    explanation: [
      {
        heading: 'Why partition',
        points: [
          'When data or traffic outgrows one machine, **split it across many**; each holds one slice.',
          'The **partition key** decides where each row lives, so it decides balance and query cost.',
          'Use **many small partitions** so they can be moved between nodes as you grow.',
        ],
      },
      {
        heading: 'Range vs hash',
        points: [
          '**Range** keeps keys sorted: great for “all orders in March”, but skewed or increasing keys (timestamps) make one partition hot.',
          '**Hash** spreads keys evenly, but range queries must ask **every** partition.',
          'Common combination: hash on one part (user_id), sort inside the partition by another (created_at).',
        ],
      },
      {
        heading: 'Hot keys and indexes',
        points: [
          'One very popular key still lands on **one** partition, however good the hash.',
          '**Salting** splits it into sub-keys (user#0 … user#9) so writes spread; reads gather and combine.',
          '**Local** secondary indexes make queries scatter; **global** ones make writes update several places.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Seating by the last digit of the roll number fills halls evenly; the star student’s 40 guests are split across halls too.',
      height: 560,
      nodes: [
        n('students', 130, 260, '🧑‍🎓', 'Students', { sub: '6,000 to seat' }),
        n('rule', 440, 260, '📋', 'Seating rule', { sub: 'last digit of roll number', tone: 'primary' }),
        n('h1', 820, 85, '🏫', 'Hall 1', { sub: 'digits 0–3', chips: ['2,000 seats'] }),
        n('h2', 820, 270, '🏫', 'Hall 2', { sub: 'digits 4–6', chips: ['2,000 seats'] }),
        n('h3', 820, 455, '🏫', 'Hall 3', { sub: 'digits 7–9', chips: ['2,000 seats'] }),
        n('star', 440, 470, '🌟', 'Star student', { sub: '40 guests, split across halls', tone: 'accent' }),
      ],
      edges: [
        e('students', 'rule', undefined, { flow: true }),
        e('rule', 'h1', undefined, { flow: true }),
        e('rule', 'h2', undefined, { flow: true }),
        e('rule', 'h3', undefined, { flow: true }),
        e('star', 'h1', undefined, { dashed: true, tone: 'accent' }),
        e('star', 'h2', undefined, { dashed: true, tone: 'accent' }),
        e('star', 'h3', 'guests split', { dashed: true, tone: 'accent' }),
      ],
    },
    conceptScene: {
      caption: 'A hash of user_id spreads users evenly. The celebrity’s key is salted into three sub-keys so its writes spread too.',
      height: 560,
      nodes: [
        n('req', 130, 260, 'users', 'Requests', { sub: 'keyed by user_id' }),
        n('router', 440, 260, 'network', 'Partition router', { sub: 'hash(user_id) % 3', tone: 'primary' }),
        n('p1', 820, 85, 'database', 'Partition 1', { chips: ['u17', 'u42', 'u90'] }),
        n('p2', 820, 270, 'database', 'Partition 2', { chips: ['u3', 'u58', 'u71'] }),
        n('p3', 820, 455, 'database', 'Partition 3', { chips: ['u8', 'u61', 'u77'] }),
        n('hot', 440, 470, 'zap', 'Hot key', { sub: 'celeb#0, celeb#1, celeb#2', tone: 'accent' }),
      ],
      edges: [
        e('req', 'router', undefined, { flow: true }),
        e('router', 'p1', undefined, { flow: true }),
        e('router', 'p2', undefined, { flow: true }),
        e('router', 'p3', undefined, { flow: true }),
        e('hot', 'p1', undefined, { dashed: true, tone: 'accent' }),
        e('hot', 'p2', undefined, { dashed: true, tone: 'accent' }),
        e('hot', 'p3', 'salted', { dashed: true, tone: 'accent' }),
      ],
    },
  },
};
