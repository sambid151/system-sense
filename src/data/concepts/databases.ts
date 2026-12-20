import type { ConceptBase } from '../../types';

export const databaseConcepts: ConceptBase[] = [
  {
    slug: 'replication-lag',
    moduleSlug: 'databases',
    title: 'Replication and lag',
    level: 'Beginner',
    minutes: 12,
    summary: 'Copy data from a leader to followers so reads scale and failures are survivable, and handle the moments when copies disagree.',
    analogy: {
      title: 'A head office and its branch notice boards',
      story:
        'A company’s head office updates the official price list and then couriers copies to each branch, where they are pinned on a notice board. The courier takes a while. If you phone head office to change your delivery address and then walk into a branch, the board there may still show your old one. The branch is not wrong, only behind.',
      mapping: [
        ['Head office price list', 'Leader (primary) database'],
        ['Branch notice boards', 'Follower (replica) databases'],
        ['Courier travel time', 'Replication lag'],
        ['Seeing your old address at the branch', 'A stale read'],
        ['“Ask head office for a few minutes after you change something”', 'Read-your-writes routing'],
      ],
      breaksDown:
        'Couriers deliver in order and never lose a page. Real replication can reorder, pause or fall far behind under load, and a follower that is promoted to leader may be missing the newest writes.',
    },
    keyPoints: [
      'Followers scale reads and give failover targets; the leader still takes every write.',
      'Asynchronous replication is fast, but followers can serve stale data.',
      'Read-your-writes and monotonic reads are fixable with smart routing, not bigger servers.',
      'Failover with async replication can lose the last few acknowledged writes.',
    ],
    tradeoffs: [
      { option: 'Asynchronous replication', pros: 'Fast writes; a slow follower does not slow the leader.', cons: 'Stale reads; possible data loss on failover.' },
      { option: 'Synchronous to one follower', pros: 'An acknowledged write exists in two places.', cons: 'Write latency includes a network round trip; a stuck follower stalls writes.' },
      { option: 'Read from the leader only', pros: 'Always fresh.', cons: 'Gives up the read scaling replicas were added for.' },
    ],
    realWorld: ['PostgreSQL streaming replication and MySQL binlog replication are leader–follower.', 'Many apps route “my own profile” reads to the primary and everything else to replicas.'],
    simId: 'replication-lag',
    quiz: [
      {
        question: 'A user updates their bio, refreshes, and sees the old one. What guarantee is broken?',
        options: ['Read-your-writes', 'Durability', 'Partition tolerance', 'Atomicity'],
        answer: 0,
        explanation: 'They read from a follower that had not yet applied their own write. Routing their reads to the leader briefly fixes it.',
      },
      {
        question: 'Why might you lose data when promoting a follower after the leader crashes?',
        options: ['Followers never store data', 'With async replication the follower may not have received the newest writes', 'Promotion deletes the log', 'Leaders write to RAM only'],
        answer: 1,
        explanation: 'The old leader confirmed those writes before sending them. If it dies first, the new leader never had them.',
      },
      {
        question: 'Refreshing a page sometimes shows newer comments and sometimes older ones. Which fix targets this?',
        options: ['Pin each user’s reads to the same follower', 'Add more followers', 'Increase the cache TTL', 'Use a bigger leader'],
        answer: 0,
        explanation: 'Jumping between followers with different lag breaks monotonic reads. Sticking to one follower means time never goes backwards for that user.',
      },
    ],
  },
  {
    slug: 'quorums',
    moduleSlug: 'databases',
    title: 'Quorums',
    level: 'Intermediate',
    minutes: 12,
    summary: 'With N copies, require W to confirm a write and R to answer a read. If R + W > N, every read meets the latest write.',
    analogy: {
      title: 'A group decision on a family chat',
      story:
        'Five siblings share a family plan. A change counts once three of them have acknowledged it. When anyone asks “what’s the plan?”, they ask three siblings and go with the most recent answer. Since any three people and any other three people out of five must share at least one person, the asker always reaches someone who saw the latest change, even if two siblings are on a flight.',
      mapping: [
        ['Five siblings', 'N = 5 replicas'],
        ['Three must acknowledge a change', 'Write quorum W = 3'],
        ['Ask three when you want the plan', 'Read quorum R = 3'],
        ['Two siblings on a flight', 'Two replicas unavailable'],
        ['Go with the newest answer', 'Pick the highest version or timestamp'],
      ],
      breaksDown:
        'Siblings agree on what “most recent” means. Replicas need version numbers or timestamps for that, and clock skew or concurrent writes can still produce conflicts that quorums alone do not resolve.',
    },
    keyPoints: [
      'R + W > N guarantees the read and write groups overlap.',
      'Each operation keeps working while at least W (or R) replicas are reachable.',
      'N = 3, W = 2, R = 2 is the classic balanced setting.',
      'Overlap gives recency, not conflict resolution: you still need versions.',
    ],
    tradeoffs: [
      { option: 'W = N, R = 1', pros: 'Very fast reads.', cons: 'One replica down blocks every write.' },
      { option: 'W = 1, R = 1', pros: 'Fast and highly available.', cons: 'Reads may miss recent writes; data loss if that one node dies.' },
      { option: 'Majority W and R', pros: 'Consistent reads and tolerates a minority of failures.', cons: 'Every operation waits for the slowest node in the majority.' },
    ],
    realWorld: ['Cassandra and ScyllaDB let you pick consistency levels such as ONE, QUORUM and ALL per query.', 'Amazon’s Dynamo paper described N, R, W tuning.'],
    simId: 'quorums',
    quiz: [
      {
        question: 'N = 3, W = 2. What is the smallest R that guarantees reading the latest write?',
        options: ['1', '2', '3', 'It cannot be guaranteed'],
        answer: 1,
        explanation: 'R + W must be greater than N: R + 2 > 3 means R ≥ 2.',
      },
      {
        question: 'With N = 5, W = 5, R = 1, what happens when one replica is down?',
        options: ['Reads fail', 'Writes fail', 'Both keep working', 'Data is lost'],
        answer: 1,
        explanation: 'A write needs all five acknowledgements, so a single down replica blocks every write. Reads only need one replica.',
      },
      {
        question: 'Two clients write different values at the same moment with W = 2, N = 3. Does the quorum decide the winner?',
        options: ['Yes, the quorum always picks one', 'No, you need versions or a conflict rule such as last-write-wins', 'Yes, the first replica wins', 'The writes are merged automatically'],
        answer: 1,
        explanation: 'Overlap ensures a read sees the writes. It does not order concurrent writes; that needs version vectors, timestamps or app-level merging.',
      },
    ],
  },
  {
    slug: 'partitioning',
    moduleSlug: 'databases',
    title: 'Partitioning (sharding)',
    level: 'Intermediate',
    minutes: 12,
    summary: 'Split data across machines by a partition key so each holds a manageable slice, without creating hot spots.',
    analogy: {
      title: 'Exam halls and roll numbers',
      story:
        'A university seats 6,000 students in six halls. Seating by surname (A–E in hall 1 and so on) seems neat until hall 1 overflows because so many surnames start with A or S. Seating by the last digit of the roll number spreads people evenly. But if one star student brings forty relatives, their hall still overflows, unless their guests are spread across several halls.',
      mapping: [
        ['Students', 'Rows or keys'],
        ['Exam halls', 'Partitions (shards)'],
        ['Seat by surname range', 'Range partitioning'],
        ['Seat by roll-number digit', 'Hash partitioning'],
        ['Star student with forty guests', 'A hot key (celebrity account)'],
        ['Spreading their guests across halls', 'Salting the hot key'],
      ],
      breaksDown:
        'Exam seating is planned once. Real data keeps growing, so partitions must be split and moved while the system keeps serving traffic.',
    },
    keyPoints: [
      'The partition key choice decides balance, query patterns and future pain.',
      'Range keys keep order but invite hot spots; hash keys balance load but scatter range queries.',
      'Monotonically increasing keys (timestamps, auto-ids) with range partitioning send all new writes to one shard.',
      'A single hot key needs special handling: salting, caching or a dedicated shard.',
      'Plan for rebalancing: use many small partitions so they can be moved between nodes.',
    ],
    tradeoffs: [
      { option: 'Range partitioning', pros: 'Efficient range scans and ordered reads.', cons: 'Skewed or sequential keys create hot shards.' },
      { option: 'Hash partitioning', pros: 'Even spread of keys and load.', cons: 'Range queries hit every shard.' },
      { option: 'Salting hot keys', pros: 'Spreads a celebrity’s writes.', cons: 'Reads must gather and merge from every bucket.' },
    ],
    realWorld: ['DynamoDB partitions by a hash of the partition key and sorts by the sort key.', 'Vitess and Citus shard MySQL and PostgreSQL respectively.'],
    simId: 'partitioning',
    quiz: [
      {
        question: 'Orders are range-partitioned by created_at timestamp. What goes wrong?',
        options: ['Range queries become slow', 'Every new order lands on the newest partition, making it hot', 'Data is lost', 'Nothing'],
        answer: 1,
        explanation: 'Timestamps only increase, so all current writes hit the partition holding “now”. Hashing a prefix such as customer_id spreads them.',
      },
      {
        question: 'What do you give up by switching from range to hash partitioning?',
        options: ['Even load', 'Efficient range scans over the key', 'Durability', 'Replication'],
        answer: 1,
        explanation: 'Hashing scatters neighbouring keys across partitions, so a range scan has to ask all of them.',
      },
      {
        question: 'A celebrity’s like-counter receives 30% of all writes. Which approach spreads it?',
        options: ['Add more partitions', 'Split the counter into sub-keys and sum them on read', 'Use range partitioning', 'Increase replication factor'],
        answer: 1,
        explanation: 'More partitions do not help a single key. Salting it into several sub-keys spreads writes; reads add the parts together.',
      },
    ],
  },
];
