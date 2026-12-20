import type { ConceptBase } from '../../types';

export const coordinationConcepts: ConceptBase[] = [
  {
    slug: 'failure-detection',
    moduleSlug: 'coordination',
    title: 'Failure detection',
    level: 'Intermediate',
    minutes: 10,
    summary: 'Decide when a silent node is dead using heartbeats and timeouts, trading detection speed against false alarms.',
    analogy: {
      title: 'A friend’s check-in texts on a trek',
      story:
        'A friend on a mountain trek promises to text “all good” every hour. If you panic after 61 minutes, you will call rescue teams every time they walk through a patch with no signal. If you wait a full day, a real emergency gets a slow response. You pick a wait that covers normal signal gaps, and accept it will take that long to notice real trouble.',
      mapping: [
        ['“All good” text every hour', 'Heartbeat interval'],
        ['How long you wait before worrying', 'Failure-detection timeout'],
        ['No signal in a valley', 'Network delay or a GC pause'],
        ['Calling rescue for nothing', 'False positive (healthy node declared dead)'],
        ['Slow response to a real fall', 'Detection latency'],
      ],
      breaksDown:
        'Your friend cannot be “half dead”. Nodes can be alive but too slow, or reachable from some peers and not others, so detectors often report a suspicion level rather than yes/no.',
    },
    keyPoints: [
      'You can never be sure a node is dead, only that it has been silent.',
      'Timeout > heartbeat interval + worst normal delay.',
      'False failovers are costly: they cause leadership churn and duplicate work.',
      'Adaptive (phi accrual) and indirect-probe (SWIM) detectors cut false alarms.',
    ],
    tradeoffs: [
      { option: 'Aggressive timeout', pros: 'Fast failover.', cons: 'False alarms during GC pauses or congestion.' },
      { option: 'Conservative timeout', pros: 'Few false alarms.', cons: 'Slower to remove a dead node.' },
      { option: 'Faster heartbeats', pros: 'Shorter timeout possible.', cons: 'More network and CPU overhead.' },
    ],
    realWorld: ['Kubernetes liveness probes use periods and failure thresholds.', 'Consul and Serf use SWIM-style gossip for membership.'],
    simId: 'failure-detection',
    quiz: [
      {
        question: 'Heartbeats come every 1 s and the network sometimes delays one by 2 s. Which timeout avoids false alarms?',
        options: ['0.5 s', '1.5 s', '3.5 s', '1 s'],
        answer: 2,
        explanation: 'The gap between heartbeats can reach about 1 s + 2 s = 3 s, so the timeout must be longer than that.',
      },
      {
        question: 'Why is a false positive dangerous?',
        options: ['It wastes disk', 'A healthy node is removed or replaced, which can cause two leaders or duplicated work', 'It slows heartbeats', 'It encrypts traffic'],
        answer: 1,
        explanation: 'Declaring a live node dead triggers failover while it may still be acting, which can cause split brain.',
      },
      {
        question: 'What does a phi accrual detector output?',
        options: ['Alive or dead', 'A suspicion level based on how unusual the current silence is', 'The node’s CPU usage', 'A list of partitions'],
        answer: 1,
        explanation: 'It compares the current gap with the learned distribution of gaps and reports how suspicious it is, so callers choose their own threshold.',
      },
    ],
  },
  {
    slug: 'raft',
    moduleSlug: 'coordination',
    title: 'Raft consensus',
    level: 'Advanced',
    minutes: 16,
    summary: 'Elect a single leader by majority vote and replicate a log so a cluster agrees on the same sequence of decisions.',
    analogy: {
      title: 'Choosing a class representative',
      story:
        'The class monitor stops coming to school. Each student waits a different random number of days before nominating themselves, so usually one student speaks first and the others, not having voted yet this term, vote for them. If two nominate on the same day and split the class, nobody gets a majority, and everyone tries again next term with new random waits. Whoever gets more than half the votes is monitor for that term, and the term number goes up each election.',
      mapping: [
        ['Class monitor', 'Leader'],
        ['Students', 'Follower nodes'],
        ['Random wait before self-nominating', 'Randomised election timeout'],
        ['“Term” number', 'Raft term (logical election clock)'],
        ['More than half the class', 'Majority quorum'],
        ['Two nominees splitting votes', 'Split vote, then a new term'],
      ],
      breaksDown:
        'Students vote by popularity. Raft voters only vote for a candidate whose log is at least as up to date as their own, so a leader can never be missing committed entries.',
    },
    keyPoints: [
      'One leader per term; terms act as a logical clock.',
      'A majority is required to elect and to commit: 2f + 1 nodes tolerate f failures.',
      'Randomised timeouts make split votes rare.',
      'Voters reject candidates with less up-to-date logs.',
      'A minority partition cannot make progress, which keeps the data safe.',
    ],
    tradeoffs: [
      { option: '3 nodes', pros: 'Cheap, fast commits.', cons: 'Tolerates only 1 failure.' },
      { option: '5 nodes', pros: 'Tolerates 2 failures.', cons: 'Each commit waits for 3 nodes; more cross-node traffic.' },
      { option: 'Short election timeout', pros: 'Fast failover.', cons: 'Spurious elections during network blips.' },
    ],
    realWorld: ['etcd (the store behind Kubernetes) and Consul run Raft.', 'CockroachDB and TiKV run a Raft group per data range.'],
    simId: 'raft',
    quiz: [
      {
        question: 'How many node failures can a 5-node Raft cluster survive while still making progress?',
        options: ['1', '2', '3', '4'],
        answer: 1,
        explanation: 'A majority of 5 is 3, so up to 2 nodes can fail and the remaining 3 still form a majority.',
      },
      {
        question: 'Why does Raft randomise election timeouts?',
        options: ['To encrypt votes', 'So one node usually times out first and wins before others start competing', 'To make leaders last longer', 'To balance disk usage'],
        answer: 1,
        explanation: 'If everyone times out together, everyone votes for themselves and nobody wins. Random timeouts break the tie.',
      },
      {
        question: 'A network partition splits a 5-node cluster into groups of 2 and 3. What happens?',
        options: ['Both sides elect leaders and accept writes', 'Only the 3-node side can elect a leader and commit', 'Neither side works', 'The 2-node side wins because it is smaller'],
        answer: 1,
        explanation: 'Only the side with a majority (3 of 5) can elect a leader and commit, which prevents split brain.',
      },
    ],
  },
  {
    slug: 'leases-and-fencing',
    moduleSlug: 'coordination',
    title: 'Locks, leases and fencing',
    level: 'Advanced',
    minutes: 12,
    summary: 'Give a lock an expiry so crashed holders do not block others forever, and use fencing tokens so a paused holder cannot do damage later.',
    analogy: {
      title: 'A hotel key card that expires at checkout',
      story:
        'A hotel key card works until 11 a.m. If a guest oversleeps until noon, the room is given to someone new with a fresh card. The old guest wakes up still thinking the room is theirs. A sensible door lock checks the card’s issue number and refuses any card older than the newest one it has seen, so the old guest cannot walk in on the new one.',
      mapping: [
        ['Key card valid until 11 a.m.', 'Lease with an expiry time'],
        ['Guest oversleeping', 'Process pause (GC, VM freeze, slow network)'],
        ['New guest, new card', 'A new client acquires the lock'],
        ['Card issue number', 'Fencing token (increasing number)'],
        ['Door rejects older cards', 'Storage rejects writes with stale tokens'],
      ],
      breaksDown:
        'Hotel door locks are designed to check card numbers. Many storage systems are not, and fencing only works if the resource being protected checks the token.',
    },
    keyPoints: [
      'Locks in distributed systems need expiry (leases) to survive crashed holders.',
      'A paused process can outlive its lease without knowing it.',
      'Fencing tokens must be checked by the protected resource, not the client.',
      'Use a consensus-backed lock service (etcd, ZooKeeper) for correctness-critical locks.',
    ],
    tradeoffs: [
      { option: 'Short lease', pros: 'Fast takeover after a crash.', cons: 'More renewals; more risk of expiry during a pause.' },
      { option: 'Long lease', pros: 'Fewer renewals.', cons: 'A crashed holder blocks work for longer.' },
      { option: 'Fencing tokens', pros: 'Safe even with pauses.', cons: 'The storage or API must support checking tokens.' },
    ],
    realWorld: ['ZooKeeper’s zxid and etcd’s revision numbers can act as fencing tokens.', 'Leader leases in databases (such as Spanner) rely on bounded clock uncertainty.'],
    simId: 'lease-fencing',
    quiz: [
      {
        question: 'Why does checking “do I still hold the lock?” right before writing not solve the problem?',
        options: ['The check is too slow', 'The process can pause between the check and the write', 'Locks cannot be checked', 'It uses too much memory'],
        answer: 1,
        explanation: 'A pause can occur after the check succeeds, so by the time the write lands the lease may have expired and been given away.',
      },
      {
        question: 'Who must check the fencing token for it to work?',
        options: ['The client holding the lock', 'The lock service only', 'The storage or resource receiving the write', 'The load balancer'],
        answer: 2,
        explanation: 'Only the resource sees every write in order, so only it can reject a write carrying an older token.',
      },
      {
        question: 'A lock holder crashes and never releases its lock. What stops the job being blocked forever?',
        options: ['The lease expires', 'The fencing token', 'A retry', 'Nothing'],
        answer: 0,
        explanation: 'Leases expire, so a crashed holder’s lock is freed automatically after the lease time.',
      },
    ],
  },
];
