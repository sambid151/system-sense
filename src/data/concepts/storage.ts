import type { ConceptBase } from '../../types';

export const storageConcepts: ConceptBase[] = [
  {
    slug: 'btrees',
    moduleSlug: 'storage',
    title: 'B-trees and page writes',
    level: 'Intermediate',
    minutes: 12,
    summary: 'Most relational databases store rows in fixed-size pages arranged as a B-tree. Key order decides how full those pages stay.',
    analogy: {
      title: 'Filing folders in a cabinet',
      story:
        'An office files customer forms alphabetically in folders that each hold four forms. When a folder is full, the clerk splits it into two half-full folders and labels the drawer. If new forms arrive in random order, they land all over the cabinet and folders end up about two-thirds full. If forms arrive already sorted, a clever clerk just starts a fresh folder at the back instead of splitting the last one in half, and every folder ends up full.',
      mapping: [
        ['Folders of four forms', 'Fixed-size pages (often 8–16 KB)'],
        ['Drawer labels', 'Internal B-tree nodes'],
        ['Splitting a full folder', 'Page split'],
        ['Random arrival order', 'Random keys such as UUIDv4'],
        ['Starting a fresh folder at the back', 'Append-optimised (rightmost) split'],
      ],
      breaksDown:
        'A clerk can reorganise folders over a weekend. Databases must rebalance while serving traffic, which is why splits also write the parent page and log every change.',
    },
    keyPoints: [
      'B-trees give O(log n) lookups with very few page reads.',
      'Page splits cost several page writes plus logging.',
      'Random keys scatter writes and leave pages partly empty.',
      'Sequential keys pack pages densely but concentrate inserts on one page.',
      'UUIDv7 or ULID give unique IDs with time-ordered inserts.',
    ],
    tradeoffs: [
      { option: 'Auto-increment keys', pros: 'Dense pages and fast inserts.', cons: 'Predictable IDs; a single hot page under heavy concurrent insert.' },
      { option: 'Random UUIDv4 keys', pros: 'No coordination; IDs reveal nothing.', cons: 'Scattered writes, more splits, bigger indexes.' },
      { option: 'Time-ordered UUIDv7', pros: 'Unique without coordination and mostly sequential.', cons: 'Reveals creation time.' },
    ],
    realWorld: ['PostgreSQL, MySQL InnoDB and SQL Server store tables and indexes as B-trees.', 'InnoDB’s clustered primary key makes key choice especially important.'],
    simId: 'btree',
    quiz: [
      {
        question: 'Why does a B-tree lookup in a billion rows need so few disk reads?',
        options: ['It caches everything', 'Each page holds hundreds of keys, so the tree is only 3–4 levels deep', 'It uses hashing', 'It reads in parallel'],
        answer: 1,
        explanation: 'A high branching factor keeps the tree shallow: 500³ is already over 100 million.',
      },
      {
        question: 'Switching the primary key from UUIDv4 to an auto-increment ID usually…',
        options: ['Makes pages less full', 'Packs pages more densely and makes inserts cheaper', 'Removes the need for indexes', 'Slows lookups'],
        answer: 1,
        explanation: 'Increasing keys append at the right edge, so the database can leave full pages behind instead of half-full split pages.',
      },
      {
        question: 'What is the downside of strictly sequential keys under very high concurrent inserts?',
        options: ['Pages become empty', 'All inserts compete for the same last page', 'Lookups get slower', 'Data is lost'],
        answer: 1,
        explanation: 'Every writer targets the rightmost leaf, which can become a contention hot spot.',
      },
    ],
  },
  {
    slug: 'lsm-trees',
    moduleSlug: 'storage',
    title: 'LSM trees and compaction',
    level: 'Advanced',
    minutes: 14,
    summary: 'Log-structured merge trees buffer writes in memory, flush sorted files, and merge them in the background, trading read cost for write speed.',
    analogy: {
      title: 'A shop’s daily receipts',
      story:
        'A shopkeeper drops every receipt into a tray during the day, then at closing sorts the tray into a dated envelope. Writing is effortless. But to find one customer’s purchases, they might have to open dozens of envelopes. So every weekend they merge envelopes into one sorted binder. Merging is extra work, but searches become quick. A sticky note on each envelope listing which customers are inside lets them skip most envelopes without opening them.',
      mapping: [
        ['Tray of today’s receipts', 'Memtable (in-memory buffer)'],
        ['Sorted dated envelope', 'SSTable flushed to disk'],
        ['Opening many envelopes to search', 'Read amplification'],
        ['Weekend merging into binders', 'Compaction'],
        ['Re-copying receipts while merging', 'Write amplification'],
        ['Sticky note of who’s inside', 'Bloom filter per SSTable'],
      ],
      breaksDown:
        'Receipts are never changed. In an LSM tree updates and deletes are new entries (deletes are “tombstones”), so old versions linger until compaction removes them.',
    },
    keyPoints: [
      'Writes are sequential appends: very fast.',
      'Reads may touch many files; compaction and Bloom filters bring that down.',
      'Size-tiered compaction suits write-heavy loads; leveled suits read-heavy loads.',
      'Read, write and space amplification trade off against each other.',
    ],
    tradeoffs: [
      { option: 'Size-tiered', pros: 'Low write amplification.', cons: 'More files per read; needs spare disk during merges.' },
      { option: 'Leveled', pros: 'Predictable, low read amplification.', cons: 'High write amplification.' },
      { option: 'No compaction', pros: 'Cheapest writes.', cons: 'Reads slow down without limit; deleted data never goes away.' },
    ],
    realWorld: ['RocksDB, LevelDB, Cassandra, ScyllaDB and HBase are LSM-based.', 'Cassandra lets you choose size-tiered, leveled or time-window compaction per table.'],
    simId: 'lsm',
    quiz: [
      {
        question: 'Why are LSM-tree writes fast?',
        options: ['They skip durability', 'They buffer in memory and write sorted files sequentially', 'They use B-trees', 'They compress everything'],
        answer: 1,
        explanation: 'Sequential writes of whole files avoid random in-place page updates. A write-ahead log keeps them durable.',
      },
      {
        question: 'What does a per-file Bloom filter save?',
        options: ['Disk space', 'Reading files that definitely do not contain the key', 'Compaction time', 'Write-ahead log writes'],
        answer: 1,
        explanation: 'A “no” from the Bloom filter is certain, so the lookup skips that file entirely.',
      },
      {
        question: 'A read-heavy workload with strict latency targets usually prefers…',
        options: ['Leveled compaction', 'No compaction', 'Size-tiered compaction with huge tiers', 'Disabling Bloom filters'],
        answer: 0,
        explanation: 'Leveled compaction keeps few sorted runs per level, so reads touch fewer files, at the cost of more rewriting.',
      },
    ],
  },
  {
    slug: 'bloom-filters',
    moduleSlug: 'storage',
    title: 'Indexes and Bloom filters',
    level: 'Intermediate',
    minutes: 10,
    summary: 'Indexes make lookups fast at the cost of slower writes; Bloom filters answer “definitely not here” with a tiny amount of memory.',
    analogy: {
      title: 'A guest list and a quick “no” at the door',
      story:
        'A bouncer has a card with 64 boxes. For each invited guest, three boxes chosen from their name are ticked. When someone arrives, the bouncer checks their three boxes. If any box is empty, that person was definitely not invited. If all three are ticked, they are probably invited, so the bouncer checks the full list inside. As more guests are added, more boxes get ticked and more strangers slip past the first check.',
      mapping: [
        ['Card with 64 boxes', 'Bit array of m bits'],
        ['Three boxes picked from a name', 'k hash functions'],
        ['Any box empty → definitely not invited', 'No false negatives'],
        ['All ticked but not invited', 'False positive'],
        ['Full list inside', 'The real index or data file'],
      ],
      breaksDown:
        'Ticks can never be undone without confusing other guests. Standard Bloom filters do not support deletion; counting Bloom filters or cuckoo filters do.',
    },
    keyPoints: [
      'Indexes speed up reads and slow down writes.',
      'Composite index column order matters: (country, city) helps “country = X” but not “city = Y” alone.',
      'Bloom filters: “no” is certain, “yes” is probable.',
      'About 10 bits per item gives around 1% false positives; best k ≈ 0.7 × m/n.',
    ],
    tradeoffs: [
      { option: 'More indexes', pros: 'Faster varied queries.', cons: 'Slower writes, more storage.' },
      { option: 'Bigger Bloom filter', pros: 'Fewer false positives.', cons: 'More memory.' },
      { option: 'More hash functions', pros: 'Fewer false positives, up to the optimum.', cons: 'Beyond the optimum the filter fills up faster and gets worse.' },
    ],
    realWorld: ['Cassandra, RocksDB and HBase keep a Bloom filter per data file.', 'Browsers have used Bloom-filter-like structures to check URLs against unsafe-site lists.'],
    simId: 'bloom-filter',
    quiz: [
      {
        question: 'A Bloom filter says an item is not present. How sure can you be?',
        options: ['About 99%', 'Completely: Bloom filters have no false negatives', 'It depends on k', '50%'],
        answer: 1,
        explanation: 'An item that was added set all its bits, so if any is 0 the item was never added.',
      },
      {
        question: 'A filter has 100 bits per 10 items. Roughly what k is best?',
        options: ['1', '7', '20', '50'],
        answer: 1,
        explanation: 'Best k ≈ 0.7 × m/n = 0.7 × 10 = 7.',
      },
      {
        question: 'A table has an index on (country, city). Which query cannot use it efficiently?',
        options: ['WHERE country = ‘IN’', 'WHERE country = ‘IN’ AND city = ‘Pune’', 'WHERE city = ‘Pune’', 'ORDER BY country, city'],
        answer: 2,
        explanation: 'A composite index is sorted by its first column first. Filtering only on the second column cannot use the sort order.',
      },
    ],
  },
];
