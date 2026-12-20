import type { ConceptNotes } from '../../types';
import { e, n } from './dsl';

export const storageNotes: Record<string, ConceptNotes> = {
  btrees: {
    explanation: [
      {
        heading: 'Pages in a tree',
        points: [
          'Rows live in fixed-size **pages** (often 8–16 KB) arranged as a **B-tree**.',
          '**Internal pages** hold separator keys that guide a search; **leaf pages** hold the rows or pointers.',
          'Each page holds hundreds of keys, so a billion rows need only **3–4 page reads**, mostly from memory.',
        ],
      },
      {
        heading: 'Page splits',
        points: [
          'Inserting into a full page **splits** it: half the keys move to a new page and the parent gains a separator.',
          'A split writes **several pages plus the write-ahead log**.',
          'With **random keys** (UUIDv4) inserts land everywhere; pages end up about **70% full**.',
        ],
      },
      {
        heading: 'Key order matters',
        points: [
          '**Increasing keys** (auto-increment, UUIDv7) always insert at the right edge.',
          'Databases notice this and split unevenly, leaving **full pages** behind: dense and cache-friendly.',
          'The cost: every insert competes for the **same last page**.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Drawer labels point you to the right folder. A full folder is split in two; sorted forms just start a fresh folder at the back.',
      height: 540,
      nodes: [
        n('cabinet', 500, 75, '🗄️', 'Drawer labels', { sub: 'A–H | I–P | Q–Z', tone: 'primary' }),
        n('f1', 170, 300, '📁', 'Folder A–H', { size: 'sm', chips: ['Anu', 'Bala', 'Dev', 'Gita'] }),
        n('f2', 500, 300, '📁', 'Folder I–P', { size: 'sm', sub: 'full: split in two', chips: ['Ira', 'Jo', 'Ken', 'Lia', 'Om'], tone: 'warn' }),
        n('f3', 830, 300, '📁', 'Folder Q–Z', { size: 'sm', sub: 'new forms go at the back', chips: ['Raj', 'Sia', 'Tom', 'Zoe'], tone: 'accent' }),
      ],
      edges: [e('cabinet', 'f1'), e('cabinet', 'f2', undefined, { tone: 'warn' }), e('cabinet', 'f3', undefined, { flow: true, tone: 'accent' })],
    },
    conceptScene: {
      caption: 'A search follows separator keys from the root to one leaf. A full leaf splits; sequential inserts only fill the rightmost leaf.',
      height: 540,
      nodes: [
        n('root', 500, 75, 'layers', 'Root page', { sub: 'separators [40 | 80]', tone: 'primary' }),
        n('l1', 170, 300, 'file', 'Leaf < 40', { size: 'sm', chips: ['3', '17', '25', '39'] }),
        n('l2', 500, 300, 'file', 'Leaf 40–79', { size: 'sm', sub: 'full: page split', chips: ['41', '52', '60', '66', '71'], tone: 'warn' }),
        n('l3', 830, 300, 'file', 'Leaf ≥ 80', { size: 'sm', sub: 'appends land here', chips: ['80', '81', '82', '83'], tone: 'accent' }),
      ],
      edges: [e('root', 'l1'), e('root', 'l2', undefined, { tone: 'warn' }), e('root', 'l3', 'next id: 84', { flow: true, tone: 'accent' })],
    },
  },

  'lsm-trees': {
    explanation: [
      {
        heading: 'The write path',
        points: [
          'Writes go to an in-memory **memtable**, plus a **write-ahead log** for durability.',
          'When the memtable fills, it is flushed as an immutable sorted file: an **SSTable**.',
          'Writes are **sequential**, so LSM trees shine for logs, metrics, messaging and time series.',
        ],
      },
      {
        heading: 'Compaction',
        points: [
          'Reads check the memtable then SSTables **newest first**, so many files mean slow reads.',
          '**Compaction** merges SSTables, dropping old versions and deleted entries (tombstones).',
          '**Size-tiered**: merge files of similar size. Low write cost, more files to read.',
          '**Leveled**: each level is one sorted run. Few files to read, more rewriting.',
        ],
      },
      {
        heading: 'Bloom filters and trade-offs',
        points: [
          'A **Bloom filter** per SSTable answers “definitely not here”, so a lookup usually reads **one** file.',
          'You trade **read**, **write** and **space amplification** against each other; nothing minimises all three.',
        ],
      },
    ],
    analogyScene: {
      caption: 'Receipts collect in a tray, get sorted into daily envelopes, and are merged into one binder at the weekend. Sticky notes say who is inside.',
      height: 540,
      nodes: [
        n('receipt', 120, 260, '🧾', 'New receipt', { size: 'sm' }),
        n('tray', 340, 260, '📥', 'Today’s tray', { size: 'sm', sub: 'filed into an envelope at closing' }),
        n('mon', 590, 90, '✉️', 'Mon envelope', { size: 'sm', chips: ['🏷️ Asha, Ben'] }),
        n('tue', 590, 260, '✉️', 'Tue envelope', { size: 'sm', chips: ['🏷️ Chen, Dev'] }),
        n('wed', 590, 430, '✉️', 'Wed envelope', { size: 'sm', chips: ['🏷️ Asha, Ema'] }),
        n('binder', 870, 260, '🗂️', 'Weekend binder', { sub: 'all sorted together', tone: 'accent' }),
      ],
      edges: [
        e('receipt', 'tray', undefined, { flow: true }),
        e('tray', 'wed', undefined, { dashed: true }),
        e('mon', 'binder', undefined, { tone: 'accent' }),
        e('tue', 'binder', 'merge', { tone: 'accent' }),
        e('wed', 'binder', undefined, { tone: 'accent' }),
      ],
    },
    conceptScene: {
      caption: 'Writes hit the memtable, flush to SSTables, and compaction merges SSTables into a larger sorted run. Bloom filters let reads skip files.',
      height: 540,
      nodes: [
        n('write', 120, 260, 'zap', 'Write', { size: 'sm', sub: 'PUT k42' }),
        n('mem', 340, 260, 'cpu', 'Memtable', { size: 'sm', sub: 'in memory, flushed when full' }),
        n('s1', 590, 90, 'file', 'SSTable 1', { size: 'sm', chips: ['bloom: k1..k9'] }),
        n('s2', 590, 260, 'file', 'SSTable 2', { size: 'sm', chips: ['bloom: k10..k30'] }),
        n('s3', 590, 430, 'file', 'SSTable 3', { size: 'sm', chips: ['bloom: k31..k50'] }),
        n('l1', 870, 260, 'layers', 'Level 1 run', { sub: 'one merged sorted run', tone: 'accent' }),
      ],
      edges: [
        e('write', 'mem', undefined, { flow: true }),
        e('mem', 's3', undefined, { dashed: true }),
        e('s1', 'l1', undefined, { tone: 'accent' }),
        e('s2', 'l1', 'compaction', { tone: 'accent' }),
        e('s3', 'l1', undefined, { tone: 'accent' }),
      ],
    },
  },

  'bloom-filters': {
    explanation: [
      {
        heading: 'Indexes',
        points: [
          'An **index** is extra data organised for fast lookup by a column.',
          'It speeds up reads that filter or sort on that column, but **every write must update every index**.',
          '**Composite index order matters**: (country, city) helps “country = X”, not “city = Y” alone.',
          'Check **query plans** instead of guessing.',
        ],
      },
      {
        heading: 'How a Bloom filter works',
        points: [
          'A compact **bit array** with **k hash functions**.',
          'Adding an item sets its k bits. Checking an item looks at the same k bits.',
          '**Any bit is 0 → definitely absent.** All bits 1 → **probably** present (a false positive is possible).',
          'Standard Bloom filters cannot delete; counting or cuckoo filters can.',
        ],
      },
      {
        heading: 'Sizing',
        points: [
          'False-positive rate ≈ **(1 − e^(−kn/m))^k** for n items, m bits, k hashes.',
          'Best **k ≈ 0.7 × m/n**. About **10 bits per item** gives roughly **1%** false positives.',
        ],
      },
    ],
    analogyScene: {
      caption: 'The bouncer checks three boxes on a card. Any empty box means “definitely not invited”; all ticked means “check the full list inside”.',
      height: 520,
      nodes: [
        n('guest', 130, 260, '🧑', 'Guest “Mango”', { sub: 'wants to come in' }),
        n('card', 470, 260, '🃏', 'Bouncer’s card', { sub: 'boxes picked from the name', chips: ['☑', '☐', '☑', '☑', '☐', '☑', '☐', '☑'], tone: 'primary' }),
        n('no', 840, 100, '⛔', 'Turn away', { sub: 'any box empty: not invited', tone: 'danger' }),
        n('list', 840, 420, '📜', 'Check full list', { sub: 'all ticked: probably invited', tone: 'accent' }),
      ],
      edges: [e('guest', 'card', undefined, { flow: true }), e('card', 'no', 'a box is empty', { tone: 'danger' }), e('card', 'list', 'all ticked', { tone: 'accent', flow: true })],
    },
    conceptScene: {
      caption: 'Three hashes of “mango” pick three bits. Any 0 means skip the disk read entirely; all 1s means read the file to be sure.',
      height: 520,
      nodes: [
        n('key', 130, 260, 'key', 'Lookup “mango”', { sub: 'h1, h2, h3' }),
        n('bits', 470, 260, 'filter', 'Bit array (m bits)', { sub: 'k = 3 hash functions', chips: ['1', '0', '1', '1', '0', '1', '0', '1'], tone: 'primary' }),
        n('skip', 840, 100, 'check', 'Definitely absent', { sub: 'skip the disk read', tone: 'danger' }),
        n('read', 840, 420, 'disk', 'Maybe present', { sub: 'read the data file', tone: 'accent' }),
      ],
      edges: [e('key', 'bits', undefined, { flow: true }), e('bits', 'skip', 'a bit is 0', { tone: 'danger' }), e('bits', 'read', 'all bits 1', { tone: 'accent', flow: true })],
    },
  },
};
