import type { GuidedExtras } from '../../../types';

export const replicationGuided: GuidedExtras = {
  scenario: [
    { stage: 'A normal day', happens: 'A profile service gets **5,000 reads** and **200 writes** a second.', response: 'Writes go to the leader. Three followers share the reads, about 1,700 each, and replicate asynchronously.' },
    { stage: 'A user edits their bio', happens: 'They save, reload at once and see the **old** bio from a follower.', response: 'For a few seconds after a save, send that user’s reads to the leader, or to a follower that has reached the position of their write.' },
    { stage: 'A large import runs', happens: 'One follower falls minutes behind.', response: 'Watch lag per follower and take it **out of the read pool** past a limit, rather than serving very old data.' },
    { stage: 'The leader dies', happens: 'Writes fail until something takes over.', response: 'Promote the most up-to-date follower and make sure the old leader **cannot accept writes** if it returns. Writes that had not been copied yet are lost.' },
    { stage: 'Writes keep growing', happens: 'The leader is near its write limit.', response: 'More followers will not help, because each one applies every write. This is the point to **partition** the data.' },
  ],
  moreTables: [
    {
      title: 'Stale-read problems and their fixes',
      columns: ['What the user sees', 'Name of the guarantee', 'A common fix'],
      rows: [
        ['My own change is missing', 'Read-your-writes', 'Read from the leader for a short time after writing'],
        ['Data goes back in time on refresh', 'Monotonic reads', 'Keep each user on the same follower'],
        ['A reply appears before its question', 'Consistent prefix reads', 'Keep related writes on the same partition, in order'],
      ],
    },
  ],
  simNote: 'It has one leader whose followers apply changes after a delay you choose. You can take a follower offline, but the leader never fails, so there is no failover.',
};

export const partitioningGuided: GuidedExtras = {
  scenario: [
    { stage: 'One database is full', happens: 'A chat product writes **20,000 messages a second**, and one leader manages about 5,000.', response: 'Split the data. Four shards would be flat out, so start with **eight**, at about 2,500 writes each.' },
    { stage: 'Choose the key', happens: 'The key decides which queries are cheap.', response: 'Shard by **conversation_id**: opening a chat reads one shard, and its messages stay in order together.' },
    { stage: 'Search all my messages', happens: 'This query has no conversation key.', response: 'It must ask all eight shards and is as slow as the slowest. A separate search index keyed by user avoids that.' },
    { stage: 'One company channel explodes', happens: 'A single conversation makes its shard far hotter than the rest.', response: 'Split that key, for example by adding a bucket number. Reads of the channel then gather from every bucket.' },
    { stage: 'Add more machines', happens: 'Eight shards are no longer enough.', response: 'Create many logical partitions from the start, say 256, and **move whole partitions**: copy, catch up, then switch. Rows are never rehashed.' },
  ],
  moreTables: [
    {
      title: 'Partitioning or replication?',
      columns: ['Question', 'Partitioning', 'Replication'],
      rows: [
        ['What each machine holds', 'A different slice', 'A full copy'],
        ['What it scales', 'Writes, reads and storage', 'Reads only'],
        ['If one machine dies', 'That slice is unavailable without a replica', 'Another copy can take over'],
        ['Main difficulty', 'Queries that span shards', 'Copies lagging behind'],
      ],
    },
  ],
  simNote: 'It shows each shard’s share of traffic for a few dozen made-up users. It does not move data or run queries across shards.',
};
