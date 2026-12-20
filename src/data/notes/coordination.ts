import type { ConceptNotes } from '../../types';
import { e, n } from './dsl';

export const coordinationNotes: Record<string, ConceptNotes> = {
  'failure-detection': {
    explanation: [
      {
        heading: 'You can only guess',
        points: [
          'Over a network you **cannot tell** a crashed node from a slow one or a slow link.',
          'Every failure detector is a **guess based on silence**.',
          'Usual design: nodes send **heartbeats** every interval; no heartbeat for the **timeout** means “suspected dead”.',
        ],
      },
      {
        heading: 'The trade-off',
        points: [
          '**Short timeout**: fast detection, but **false alarms** during GC pauses or congestion.',
          '**Long timeout**: few false alarms, but users hit a dead node for longer.',
          'Rule of thumb: **timeout > interval + worst normal delay**.',
          'False failovers are costly: leadership churn, duplicate work, even two leaders.',
        ],
      },
      {
        heading: 'Smarter detectors',
        points: [
          '**Phi accrual** (Cassandra, Akka) learns normal heartbeat gaps and reports a suspicion level.',
          '**SWIM**-style gossip asks other nodes to probe a suspect, so one bad link does not cause a false alarm.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Texts from the valley arrive late, so you wait for several missed check-ins before calling rescue.',
      nodes: [
        n('trekker', 140, 260, '🥾', 'Friend on a trek', { sub: 'texts “all good” hourly' }),
        n('valley', 490, 90, '⛰️', 'No-signal valley', { sub: 'texts arrive 2 h late', tone: 'warn' }),
        n('you', 850, 260, '🧑', 'You', { sub: 'worry after 3 h of silence', tone: 'primary' }),
        n('rescue', 490, 430, '🚁', 'Call rescue', { sub: 'too early = false alarm', tone: 'danger' }),
      ],
      edges: [
        e('trekker', 'you', '📱 all good', { flow: true }),
        e('trekker', 'valley', undefined, { dashed: true, tone: 'warn' }),
        e('valley', 'you', 'late text', { dashed: true, tone: 'warn' }),
        e('you', 'rescue', 'timeout passed', { dashed: true, tone: 'danger' }),
      ],
    },
    conceptScene: {
      caption: 'Heartbeats normally arrive every second; some are delayed. The detector waits 3.5 s of silence before triggering failover.',
      nodes: [
        n('node', 140, 260, 'server', 'Node', { sub: 'heartbeat every 1 s' }),
        n('slow', 490, 90, 'clock', 'Slow link / GC pause', { sub: 'some beats 2 s late', tone: 'warn' }),
        n('detector', 850, 260, 'activity', 'Failure detector', { sub: 'suspect after 3.5 s silence', tone: 'primary' }),
        n('failover', 490, 430, 'zap', 'Failover', { sub: 'only after the timeout', tone: 'danger' }),
      ],
      edges: [
        e('node', 'detector', '♥ heartbeat', { flow: true }),
        e('node', 'slow', undefined, { dashed: true, tone: 'warn' }),
        e('slow', 'detector', 'late beat', { dashed: true, tone: 'warn' }),
        e('detector', 'failover', 'timeout passed', { dashed: true, tone: 'danger' }),
      ],
    },
  },

  raft: {
    explanation: [
      {
        heading: 'Leader and log',
        points: [
          'One **leader** takes all client requests, appends them to its **log** and replicates entries to followers.',
          'An entry is **committed** once a **majority** has stored it.',
          'Each election starts a new **term**, which acts as a logical clock.',
        ],
      },
      {
        heading: 'Elections',
        points: [
          'A follower that stops hearing from the leader **times out**, increments the term and votes for itself.',
          'Each node votes **once per term**, so at most one leader wins per term.',
          '**Randomised timeouts** make one candidate usually start first and win; identical timeouts cause repeated **split votes**.',
          'Voters reject candidates whose log is **less up to date** than their own.',
        ],
      },
      {
        heading: 'Safety from majorities',
        points: [
          '**2f + 1 nodes tolerate f failures**: 5 nodes survive 2.',
          'A **minority partition** cannot elect a leader or commit anything, which prevents split brain.',
          'Used by **etcd**, **Consul**, CockroachDB and TiKV.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Riya’s random wait ran out first, so she nominated herself and asked for votes. Three of five is a majority: she is monitor for term 2.',
      height: 560,
      nodes: [
        n('old', 500, 70, '🤒', 'Old monitor', { sub: 'absent today', tone: 'muted' }),
        n('riya', 500, 290, '🙋', 'Riya', { sub: 'nominates herself first', tone: 'accent' }),
        n('arjun', 160, 200, '🧑', 'Arjun', { size: 'sm', chips: ['votes Riya ✓'] }),
        n('meera', 840, 200, '👧', 'Meera', { size: 'sm', chips: ['votes Riya ✓'] }),
        n('kabir', 230, 460, '🧔', 'Kabir', { size: 'sm', chips: ['votes Riya ✓'] }),
        n('sam', 770, 460, '👦', 'Sam', { size: 'sm', chips: ['no vote yet'], tone: 'muted' }),
      ],
      edges: [
        e('riya', 'arjun', 'vote for me?', { flow: true, tone: 'primary' }),
        e('riya', 'meera', undefined, { flow: true, tone: 'primary' }),
        e('riya', 'kabir', undefined, { flow: true, tone: 'primary' }),
        e('riya', 'sam', undefined, { dashed: true, tone: 'muted' }),
      ],
    },
    conceptScene: {
      caption: 'The leader crashed. Node 3 timed out first, became a candidate for term 2 and won votes from a majority of the cluster.',
      height: 560,
      nodes: [
        n('old', 500, 70, 'crown', 'Old leader', { sub: 'crashed in term 1', tone: 'danger' }),
        n('n3', 500, 290, 'server', 'Node 3', { sub: 'candidate, term 2', tone: 'accent' }),
        n('n1', 160, 200, 'server', 'Node 1', { size: 'sm', chips: ['vote ✓ t2'] }),
        n('n2', 840, 200, 'server', 'Node 2', { size: 'sm', chips: ['vote ✓ t2'] }),
        n('n4', 230, 460, 'server', 'Node 4', { size: 'sm', chips: ['vote ✓ t2'] }),
        n('n5', 770, 460, 'server', 'Node 5', { size: 'sm', chips: ['no vote yet'], tone: 'muted' }),
      ],
      edges: [
        e('n3', 'n1', 'RequestVote', { flow: true, tone: 'primary' }),
        e('n3', 'n2', undefined, { flow: true, tone: 'primary' }),
        e('n3', 'n4', undefined, { flow: true, tone: 'primary' }),
        e('n3', 'n5', undefined, { dashed: true, tone: 'muted' }),
      ],
    },
  },

  'leases-and-fencing': {
    explanation: [
      {
        heading: 'Locks need expiry',
        points: [
          'A distributed lock lets **one client** do a job (write a file, run a cron task).',
          'If the holder crashes, the lock must not stay taken forever, so locks are **leases**: valid for a fixed time and renewed while alive.',
        ],
      },
      {
        heading: 'Why leases alone are unsafe',
        points: [
          'A holder can **pause longer than its lease**: long GC, frozen VM, slow disk.',
          'Meanwhile another client gets the lock. When the first wakes up, **both write**.',
          'Checking “do I still hold it?” first does not help: the pause can happen **right after the check**.',
        ],
      },
      {
        heading: 'Fencing tokens',
        points: [
          'The lock service hands out an **increasing number** with each grant.',
          'Clients send the token with every write; **storage rejects** any token lower than one it has already seen.',
          'The protected resource must do the check. Use a consensus-backed lock service (etcd, ZooKeeper).',
        ],
      },
    ],
    analogyScene: {
      caption: 'Guest A’s card #33 expired while they slept; Guest B got #34. The door only accepts the newest card, so A cannot walk in.',
      height: 540,
      nodes: [
        n('desk', 500, 80, '🛎️', 'Front desk', { sub: 'issues numbered key cards', tone: 'primary' }),
        n('a', 170, 290, '😴', 'Guest A', { sub: 'overslept past checkout', chips: ['card #33'], tone: 'warn' }),
        n('b', 830, 290, '🧳', 'Guest B', { sub: 'checks in at noon', chips: ['card #34'], tone: 'accent' }),
        n('door', 500, 450, '🚪', 'Smart door lock', { sub: 'rejects cards older than #34', tone: 'primary' }),
      ],
      edges: [
        e('desk', 'a', 'card #33, till 11 a.m.'),
        e('desk', 'b', 'card #34'),
        e('a', 'door', '✗ old card', { dashed: true, tone: 'danger' }),
        e('b', 'door', '✓ opens', { flow: true, tone: 'accent' }),
      ],
    },
    conceptScene: {
      caption: 'Client A paused past its lease and later writes with token 33. Storage has already seen 34, so it rejects the stale write.',
      height: 540,
      nodes: [
        n('lock', 500, 80, 'lock', 'Lock service', { sub: 'lease 10 s + fencing token', tone: 'primary' }),
        n('a', 170, 290, 'server', 'Client A', { sub: 'paused 15 s (GC)', chips: ['token 33'], tone: 'warn' }),
        n('b', 830, 290, 'server', 'Client B', { sub: 'took over the lock', chips: ['token 34'], tone: 'accent' }),
        n('storage', 500, 450, 'database', 'Storage', { sub: 'highest token seen: 34', tone: 'primary' }),
      ],
      edges: [
        e('lock', 'a', 'lease (expired)'),
        e('lock', 'b', 'new lease'),
        e('a', 'storage', '✗ token 33', { dashed: true, tone: 'danger' }),
        e('b', 'storage', '✓ token 34', { flow: true, tone: 'accent' }),
      ],
    },
  },
};
