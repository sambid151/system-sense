import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const lsmLesson: RichLesson = {
  everyday: {
    scenario: [
      'A shopkeeper drops every receipt into a **tray** as it comes.',
      'At closing, the tray is sorted into a dated **envelope**.',
      'At the weekend, envelopes are **merged** into one sorted binder.',
      'A **sticky note** on each envelope says which customers are inside.',
    ],
    mapping: [
      ['A new receipt', 'A write', 1],
      ['The tray', 'Memtable', 2],
      ['A sorted envelope', 'SSTable', 3],
      ['Merging into a binder', 'Compaction', 4],
      ['The sticky note', 'Bloom filter', 5],
    ],
    why: 'Writing is quick because the sorting and merging happen later.',
    differs: [
      'The tray is lost in a fire. A memtable is protected by a **write-ahead log**.',
      'An envelope is never edited: updates and deletes are **new entries**, cleaned up later.',
      'Merging competes with live traffic for **disk and CPU**.',
    ],
  },

  whatIsIt: [
    'A **log-structured merge tree** collects writes in memory and writes them out in sorted batches.',
    'The **memtable** is the sorted structure in memory.',
    'An **SSTable** is a sorted file on disk that is never changed.',
    '**Compaction** merges files and discards replaced or deleted entries.',
  ],

  whyNeed: {
    before: ['Updating pages in place means many small **random** writes.', 'Disks are far faster at writing one long stream.'],
    atScale: ['Metrics, messages and events arrive faster than in-place updates can keep up.', 'Data keeps growing and must compress well.'],
    benefits: ['**High write throughput**.', 'Sequential disk use.', 'Sorted files compress well.'],
  },

  steps: [
    { title: 'Append to the log', detail: 'The write goes to the write-ahead log, so a crash loses nothing.' },
    { title: 'Insert into the memtable', detail: 'A sorted structure in memory.' },
    { title: 'Confirm', detail: 'The writer gets a reply. No data file has been rewritten.' },
    { title: 'Flush', detail: 'A full memtable is written out as a new sorted file.' },
    { title: 'Compact', detail: 'In the background, files are merged and old values dropped.' },
    { title: 'Read', detail: 'Check the memtable, then files from newest to oldest, using Bloom filters to skip those without the key.' },
  ],

  architecture: {
    caption: 'Writes move right and down; a read may have to look in several places. Pick a step number to highlight it.',
    height: 540,
    nodes: [
      n('w', 90, 250, 'server', 'Writer', { sub: 'put key', size: 'sm' }),
      n('wal', 400, 80, 'disk', 'Log', { sub: 'for crashes', size: 'sm' }),
      n('mem', 400, 250, 'layers', 'Memtable', { sub: 'in memory', tone: 'primary', size: 'sm' }),
      n('sst', 720, 250, 'file', 'SSTables', { sub: 'sorted files', tone: 'accent', size: 'sm' }),
      n('big', 720, 450, 'file', 'Merged file', { sub: 'compacted', size: 'sm' }),
      n('r', 90, 450, 'search', 'Reader', { sub: 'get key', size: 'sm' }),
    ],
    edges: [
      e('w', 'wal', '1 · log', { step: 1, flow: true }),
      e('w', 'mem', '2 · insert', { step: 2, flow: true, tone: 'primary' }),
      e('mem', 'w', '3 · OK', { step: 3, dashed: true, tone: 'primary', bend: -110 }),
      e('mem', 'sst', '4 · flush', { step: 4, flow: true, tone: 'accent' }),
      e('sst', 'big', '5 · compact', { step: 5, flow: true }),
      e('r', 'mem', '6 · newest', { step: 6, dashed: true, tone: 'warn', bend: 90 }),
      e('r', 'sst', undefined, { step: 6, dashed: true, tone: 'warn', bend: 110 }),
      e('r', 'big', '6 · then files', { step: 6, dashed: true, tone: 'warn' }),
    ],
  },

  components: [
    { name: 'Write-ahead log', role: 'Protects the memtable.' },
    { name: 'Memtable', role: 'Recent writes, sorted, in memory.' },
    { name: 'SSTable', role: 'An immutable sorted file.' },
    { name: 'Tombstone', role: 'A marker saying a key was deleted.' },
    { name: 'Compaction', role: 'Merges files in the background.' },
    { name: 'Bloom filter', role: 'Says which files cannot hold a key.' },
  ],

  advantages: ['Very fast writes.', 'Little random disk activity.', 'Good compression.'],
  tradeoffPoints: [
    'A read may check **several files**.',
    'Compaction uses disk and CPU, and can cause latency spikes.',
    'Needs spare space while merging.',
    'Deleted data lingers until compaction removes it.',
  ],
  whenToUse: ['Write-heavy data: metrics, logs, messages.', 'Data that expires over time.', 'Key-value and wide-column stores.'],
  whenNot: ['Read-mostly data needing steady latency.', 'Small datasets where write speed is not a concern.', 'Disks with no room to spare for compaction.'],

  comparison: {
    columns: ['Compaction', 'Write cost', 'Read cost', 'Space used'],
    rows: [
      ['None', 'Lowest', 'Grows without limit', 'High'],
      ['Size-tiered', 'Low', 'Medium', 'Higher'],
      ['Leveled', 'High', 'Low', 'Low'],
    ],
  },

  example: { title: 'Sensor readings' },

  takeaways: [
    'Buffer in memory, flush sorted, merge later.',
    'You trade read cost, write cost and space against each other.',
    'Bloom filters skip files that cannot help.',
    'Deletes are markers until compaction.',
    'Watch that compaction keeps up.',
  ],

  related: [
    { slug: 'btrees', why: 'The read-friendly alternative.' },
    { slug: 'bloom-filters', why: 'How files are skipped.' },
    { slug: 'write-ahead-log', why: 'What protects the memtable.' },
    { slug: 'partitioned-logs', why: 'Append-only design elsewhere.' },
  ],

  tryThis: ['Watch files pile up with **no compaction**.', 'Compare **size-tiered** and **leveled**.', 'Turn on **Bloom filters**.'],
  comparisonTitle: 'Comparing compaction',

  quizNotes: [
    { kind: 'Multiple choice', feedback: ['They keep a log for durability.', 'Right: sequential writes are cheap.', 'They are not B-trees.', 'Compression is not the reason.'] },
    { kind: 'Multiple choice', feedback: ['Filters use a little space.', 'Right: skips files that cannot have the key.', 'Compaction is separate.', 'The log is unaffected.'] },
    { kind: 'Scenario', feedback: ['Right: few files per read.', 'Reads would degrade.', 'Many files per read.', 'That makes reads worse.'] },
  ],
  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'You delete a key in an LSM tree. What happens on disk straight away?',
      options: ['A tombstone is written; the old value is removed later by compaction', 'Every file holding the key is edited', 'The space is freed at once', 'Nothing is written'],
      answer: 0,
      explanation: 'Files are never edited. The marker hides older values until a merge drops both.',
      feedback: ['Right: a delete is just another write.', 'SSTables are immutable.', 'Space returns only after compaction.', 'Without a marker the old value would still be found.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Readings pour in', happens: 'Sensors send **50,000 readings a second** of 100 bytes each: 5 MB a second.', response: 'Each is appended to the log and put in the memtable. Nothing is rewritten.' },
      { stage: 'The memtable fills', happens: 'A 64 MB memtable fills about every **13 seconds**.', response: 'It is written out as one sorted file in a single stream.' },
      { stage: 'An hour with no compaction', happens: 'There are now about **280 files**.', response: 'A read for one sensor might have to look in all of them.' },
      { stage: 'Add Bloom filters', happens: 'Each file has a filter with a 1% false-positive rate.', response: 'A lookup opens the files that do hold the key plus about **3** by mistake.' },
      { stage: 'Add compaction', happens: 'Reads must be faster, and old data should go.', response: 'Leveled compaction keeps few files per read at the price of rewriting data several times. Expired readings are dropped as files merge.' },
    ],
    moreTables: [],
    simNote: 'It tracks only the number and size of files. There are no real keys, deletes or log, and no competing disk traffic.',
  },
};
