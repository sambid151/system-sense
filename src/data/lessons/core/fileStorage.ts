import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const fileStorageLesson: RichLesson = {
  everyday: {
    scenario: [
      'A household is packed into **numbered boxes**.',
      'An **inventory list** says what is in each.',
      'A box lost on the way is **sent again**, without repacking the rest.',
      'Something already in the warehouse is **not packed twice**.',
    ],
    mapping: [
      ['Household', 'Large file', 1],
      ['Numbered boxes', 'Chunks', 2],
      ['Inventory list', 'Metadata database', 3],
      ['Warehouse', 'Object storage', 4],
      ['Item left out', 'Deduplication by hash', 5],
    ],
    why: 'Small independent pieces are easier to move, retry and check.',
    differs: [
      'You move house once. Files **change**, and only the changed chunks are sent again.',
      'You recognise your own things. Chunks are recognised by a **hash** of their content.',
      'Shared warehouses need care: skipping “already stored” items across users can **leak** who has what.',
    ],
  },

  whatIsIt: [
    '**File storage** keeps and syncs large files for many users.',
    'Files are split into **chunks**, each identified by a hash.',
    '**Metadata** (names, versions, permissions) lives in a database.',
    'The bytes live in **object storage**.',
  ],

  whyNeed: {
    before: ['The whole file is uploaded in one request.'],
    atScale: ['Large uploads fail part way and start again, and copies of the same data pile up.'],
    benefits: ['**Resumable** uploads.', 'Less data sent and stored.', 'Cheap, durable storage.'],
  },

  steps: [
    { title: 'Send chunk hashes', detail: 'The client splits the file and asks which chunks the server lacks.' },
    { title: 'Return upload links', detail: 'Short-lived signed URLs, only for missing chunks.' },
    { title: 'Upload the chunks', detail: 'Directly to object storage, several at a time.' },
    { title: 'Commit the version', detail: 'Once all chunks are there, the metadata records the new file version.' },
    { title: 'Download', detail: 'The client gets the chunk list, fetches the chunks, often through a CDN, and rebuilds the file.' },
  ],

  architecture: {
    caption: 'File bytes go straight to object storage. The API handles only metadata and permission. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('cl', 110, 280, 'monitor', 'Client', { sub: 'chunks + hashes', size: 'sm' }),
      n('api', 500, 90, 'server', 'Upload API', { sub: 'signs URLs', tone: 'primary', size: 'sm' }),
      n('meta', 870, 90, 'database', 'Metadata', { sub: 'files, versions', tone: 'accent', size: 'sm' }),
      n('obj', 500, 470, 'disk', 'Object storage', { sub: 'chunk bytes', tone: 'warn', size: 'sm' }),
      n('cdn', 870, 470, 'globe', 'CDN', { sub: 'downloads', size: 'sm' }),
    ],
    edges: [
      e('cl', 'api', '1 · hashes', { step: 1, flow: true, tone: 'primary', bend: 40 }),
      e('api', 'cl', '2 · URLs', { step: 2, dashed: true, tone: 'primary', bend: 40 }),
      e('cl', 'obj', '3 · upload', { step: 3, flow: true, tone: 'warn' }),
      e('api', 'meta', '4 · commit', { step: 4, flow: true, tone: 'accent' }),
      e('obj', 'cdn', undefined, { step: 5, flow: true }),
      e('cdn', 'cl', '5 · download', { step: 5, dashed: true, bend: 70 }),
    ],
  },

  components: [
    { name: 'Chunker', role: 'Splits the file and hashes each piece.' },
    { name: 'Metadata store', role: 'Names, versions, permissions and chunk lists.' },
    { name: 'Object storage', role: 'Durable chunk bytes.' },
    { name: 'Signed URL', role: 'Temporary permission to upload or download.' },
    { name: 'Cleanup job', role: 'Removes chunks that no file uses.' },
  ],

  advantages: ['Uploads resume where they stopped.', 'Only changed chunks are sent.', 'Storage scales separately from the API.'],
  tradeoffPoints: ['More bookkeeping.', 'Abandoned and unused chunks need cleaning up.', 'Encrypting on the client makes deduplication hard.'],
  whenToUse: ['Drive, backup and media upload services.', 'Large files over unreliable networks.'],
  whenNot: ['A few small attachments: a single upload is simpler.', 'Data you need to query by its contents: use a database.'],

  comparison: {
    columns: ['Where bytes live', 'Strength', 'Weakness'],
    rows: [
      ['Database blobs', 'Transactional', 'Expensive and slow at size'],
      ['Server disk', 'Simple', 'Not shared, easily lost'],
      ['Object storage', 'Durable and cheap', 'Higher delay, no in-place edit'],
    ],
  },

  example: { title: 'Uploading a 2 GB video' },

  takeaways: [
    'Separate metadata from bytes.',
    'Chunk and hash.',
    'Upload directly to object storage.',
    'Commit the file only when every chunk is there.',
    'Clean up unfinished uploads.',
  ],

  related: [
    { slug: 'cdns', why: 'Delivering files.' },
    { slug: 'sql-vs-nosql', why: 'Choosing the metadata store.' },
    { slug: 'consistent-hashing', why: 'Placing data on nodes.' },
    { slug: 'video-streaming', why: 'Large files served in pieces.' },
  ],

  tryThis: [],
  comparisonTitle: 'Where to keep the bytes',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'Two laptops edit the same file offline and both sync later. What is the safest behaviour?',
      options: ['Keep whichever uploads last and drop the other', 'Keep both as separate versions and tell the user', 'Mix the chunks of the two', 'Refuse all further syncing'],
      answer: 1,
      explanation: 'Nothing is lost, and only a person knows which edit should win.',
      feedback: ['One person’s work disappears silently.', 'Right: detect the conflict and keep both.', 'That usually corrupts the file.', 'That stops unrelated work too.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Start', happens: 'A 2 GB video is split into **256 chunks** of 8 MB.', response: 'The server says all are new and returns upload links.' },
      { stage: 'Network drops', happens: 'The connection fails at 60%.', response: 'Uploaded chunks stay in storage.' },
      { stage: 'Resume', happens: 'The client asks again.', response: 'Only the remaining chunks, about 100, are sent.' },
      { stage: 'Finish', happens: 'All chunks are present.', response: 'The metadata marks the version complete, and it appears on other devices.' },
      { stage: 'Small edit', happens: 'The user trims the title sequence.', response: 'Changed chunks are sent. With fixed-size chunks, an insert near the start can shift **every** chunk; content-defined chunking avoids that.' },
    ],
    moreTables: [
      {
        title: 'Choosing a chunk size',
        columns: ['Chunk', 'Good', 'Bad'],
        rows: [
          ['Small (256 KB)', 'Little resent after a change or failure', 'Much metadata and many requests'],
          ['Medium (4–8 MB)', 'A common balance', ''],
          ['Large (100 MB)', 'Few requests', 'A failure wastes a lot'],
        ],
      },
    ],
  },
};
