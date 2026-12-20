import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const btreeLesson: RichLesson = {
  everyday: {
    scenario: [
      'An office files forms alphabetically in **folders of four**.',
      'Labels on the drawers point straight to the right folder.',
      'A full folder is **split** into two half-full ones.',
      'Forms that arrive in order just start a **new folder at the back**.',
    ],
    mapping: [
      ['A clerk looking up a form', 'A query', 1],
      ['Drawer labels', 'Internal pages', 2],
      ['A folder', 'Leaf page', 3],
      ['Splitting a full folder', 'Page split', 4],
      ['A fresh folder at the back', 'Append-aware split', 5],
    ],
    why: 'A few levels of labels let you find one item among millions without reading them all.',
    differs: [
      'A real page holds **hundreds** of keys, not four, so trees are very shallow.',
      'A split changes several pages, so it is **logged** to survive a crash.',
      'Many users change pages at once, which needs short locks called **latches**.',
    ],
  },

  whatIsIt: [
    'A **B-tree** keeps keys **sorted** in fixed-size blocks called **pages**.',
    'A search starts at the **root** and follows one branch down to a **leaf**.',
    'The tree stays **balanced**: every leaf is the same distance from the root.',
    'Most relational database indexes are B-trees (usually the B+ tree variant).',
  ],

  whyNeed: {
    before: ['Finding one row means reading **every** row.', 'Keeping one big sorted file means rewriting it on each insert.'],
    atScale: ['Disk reads are slow, and tables reach billions of rows.', 'Range queries such as “orders last week” are common.'],
    benefits: ['A lookup touches only **a few pages**.', '**Range scans** read neighbouring keys together.', 'Inserts change only a small part of the structure.'],
  },

  steps: [
    { title: 'Start at the root', detail: 'To find key 52, read the root page, which holds separator keys.' },
    { title: 'Follow one branch', detail: '52 falls in the range 30–59, so go to that leaf. Bigger trees repeat this through more levels.' },
    { title: 'Read the row', detail: 'The leaf holds the value or a pointer to the row. Upper pages are usually already in memory.' },
    { title: 'Writing: log first', detail: 'Before a page changes, the change is written to the write-ahead log.' },
    { title: 'A full page splits', detail: 'Half the keys move to a new page and a separator key goes up to the parent.' },
  ],

  architecture: {
    caption: 'Steps 1 to 3 are a read; steps 4 and 5 happen on an insert. Pick a step number to highlight it.',
    height: 580,
    nodes: [
      n('q', 90, 100, 'search', 'Query', { sub: 'find key 52', size: 'sm' }),
      n('root', 450, 100, 'layers', 'Root page', { sub: 'keys 30 and 60', tone: 'primary', size: 'sm' }),
      n('wal', 830, 100, 'disk', 'WAL', { sub: 'change log', size: 'sm' }),
      n('l1', 190, 320, 'file', 'Leaf A', { sub: 'keys 1–29', size: 'sm' }),
      n('l2', 450, 320, 'file', 'Leaf B', { sub: 'keys 30–59', tone: 'accent', size: 'sm' }),
      n('l3', 710, 320, 'file', 'Leaf C', { sub: 'keys 60–99', size: 'sm' }),
      n('new', 450, 500, 'file', 'New leaf', { sub: 'after a split', tone: 'warn', size: 'sm' }),
    ],
    edges: [
      e('root', 'l1', undefined, { tone: 'muted' }),
      e('root', 'l3', undefined, { tone: 'muted' }),
      e('q', 'root', '1 · find 52', { step: 1, flow: true }),
      e('root', 'l2', '2 · 30–59', { step: 2, flow: true, tone: 'accent' }),
      e('l2', 'q', '3 · row', { step: 3, dashed: true, tone: 'primary', bend: -60 }),
      e('l2', 'wal', '4 · log', { step: 4, flow: true }),
      e('l2', 'new', '5 · split', { step: 5, flow: true, tone: 'warn' }),
      e('l2', 'root', '5 · key up', { step: 5, dashed: true, tone: 'warn', bend: -190 }),
    ],
  },

  components: [
    { name: 'Page', role: 'A fixed-size block, often 8 or 16 KB.' },
    { name: 'Fanout', role: 'How many children one page points to.' },
    { name: 'Leaf pages', role: 'Hold the keys and values or row pointers, linked in order.' },
    { name: 'Buffer pool', role: 'Keeps busy pages in memory.' },
    { name: 'Write-ahead log', role: 'Makes page changes crash-safe.' },
  ],

  advantages: ['Predictable, fast reads.', 'Good at range and sorted queries.', 'Mature and well understood.'],
  tradeoffPoints: [
    '**Random** inserts scatter writes across the tree.',
    'Splits cost extra writes and leave pages partly empty.',
    'Every extra index **slows writes**.',
    'Very heavy write loads can favour LSM trees.',
  ],
  whenToUse: ['General transactional databases.', 'Lookups by key and range queries.', 'Read-heavy or mixed workloads.'],
  whenNot: ['Extremely write-heavy ingestion such as metrics.', 'Columns you never filter or sort by: do not index them.', 'Tiny tables, where reading everything is just as quick.'],

  comparison: {
    columns: ['Key type', 'Page fill', 'Write pattern', 'Note'],
    rows: [
      ['Auto-increment', 'High', 'Right edge', 'Guessable'],
      ['UUIDv4', 'Lower', 'Random', 'No coordination needed'],
      ['UUIDv7', 'High', 'Mostly right edge', 'Reveals creation time'],
    ],
  },

  example: { title: 'An orders table' },

  takeaways: [
    'A few page reads find any key.',
    'High fanout keeps the tree shallow.',
    'Key order affects both write cost and wasted space.',
    'Indexes speed reads and slow writes.',
    'The log protects pages during changes.',
  ],

  related: [
    { slug: 'lsm-trees', why: 'The write-optimised alternative.' },
    { slug: 'write-ahead-log', why: 'What protects page writes.' },
    { slug: 'bloom-filters', why: 'Another way to avoid disk reads.' },
    { slug: 'partitioning', why: 'When one tree is not enough.' },
  ],

  tryThis: ['Insert **random** keys and watch how full the pages are.', 'Switch to **increasing** keys.', 'Add the **append-aware split**.'],
  comparisonTitle: 'Choosing primary keys',

  quizNotes: [
    { kind: 'Multiple choice', feedback: ['Not everything is cached.', 'Right: high fanout, shallow tree.', 'B-trees do not hash.', 'Not the reason.'] },
    { kind: 'Predict the outcome', feedback: ['Sequential keys fill pages better.', 'Right: appends leave full pages.', 'Indexes are still needed.', 'Lookups are not slower.'] },
    { kind: 'Multiple choice', feedback: ['Pages stay full.', 'Right: the last leaf is contended.', 'Lookups are fine.', 'Nothing is lost.'] },
  ],
  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'A page holds about 500 keys. Roughly how many levels does a tree need for 100 million keys?',
      options: ['3', '27', '500', '100,000'],
      answer: 0,
      explanation: '500 × 500 × 500 is 125 million, so three levels are enough.',
      feedback: ['Right: fanout multiplies at every level.', 'That is about what a binary tree would need.', 'That is the keys per page.', 'Levels grow very slowly with size.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'No index', happens: 'An orders table reaches **100 million rows**, and finding one order reads them all.', response: 'Add a B-tree index on the order ID.' },
      { stage: 'With the index', happens: 'With about 500 keys a page, the tree is **three levels** deep.', response: 'The top levels stay in memory, so a lookup usually costs about one disk read.' },
      { stage: 'Random IDs', happens: 'Orders use random UUIDs, so inserts land all over the tree.', response: 'Pages split everywhere and sit about **two-thirds full**, wasting memory and disk.' },
      { stage: 'Time-ordered IDs', happens: 'Switch to IDs that increase over time.', response: 'Inserts go to the right-hand edge and pages fill. Under very heavy insert rates, that one last page becomes a point of contention.' },
      { stage: 'Too many indexes', happens: 'Five more indexes are added “just in case”.', response: 'Every insert now updates **six trees**. Keep only the indexes your queries use.' },
    ],
    moreTables: [
      {
        title: 'B-tree or LSM tree?',
        columns: ['Question', 'B-tree', 'LSM tree'],
        rows: [
          ['How it writes', 'Changes pages in place', 'Appends, then merges later'],
          ['Reads', 'One path down the tree', 'May check several files'],
          ['Heavy random writes', 'Scattered and slower', 'Sequential and fast'],
          ['Background work', 'Little', 'Compaction'],
        ],
      },
    ],
    simNote: 'It draws 40 keys and only the leaf pages. There are no upper levels, deletes, concurrent writers or log.',
  },
};
