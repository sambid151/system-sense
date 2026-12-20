import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const searchLesson: RichLesson = {
  everyday: {
    scenario: [
      'Reading a whole book to find one word is **slow**.',
      'The **index** at the back lists each word with its page numbers.',
      'You **jump** straight to those pages.',
      'A new edition needs an **updated index**.',
    ],
    mapping: [
      ['Books', 'Documents', 1],
      ['Person making the index', 'Indexer', 2],
      ['Back-of-book index', 'Inverted index', 3],
      ['Reader’s question', 'Query', 4],
      ['Best pages first', 'Ranking', 5],
    ],
    why: 'Looking up by word is far quicker than scanning every page.',
    differs: [
      'A book index matches exact words. Search also handles **typos, synonyms** and word forms.',
      'An index lists pages in order. Search orders results by **relevance**.',
      'A book is finished when printed. Documents change all day, so the index **lags** slightly.',
    ],
  },

  whatIsIt: [
    'A **search service** finds documents by the words in them.',
    'An **inverted index** maps each term to the documents that contain it.',
    '**Ranking** puts the most useful results first.',
    'Large indexes are split into **shards**.',
  ],

  whyNeed: {
    before: ['A database query with `LIKE` scans row after row.'],
    atScale: ['Millions of documents, many queries, and users who expect good results despite typos.'],
    benefits: ['Fast full-text search.', 'Results in a useful order.', 'Search load kept off the main database.'],
  },

  steps: [
    { title: 'Capture changes', detail: 'New, edited and deleted documents are published as events.' },
    { title: 'Build the index', detail: 'Split text into terms, normalise them and add each document to their lists.' },
    { title: 'Send a query', detail: 'The query service processes the words the same way.' },
    { title: 'Search every shard', detail: 'Each returns its own best matches.' },
    { title: 'Merge and rank', detail: 'Combine the lists and return the top results.' },
  ],

  architecture: {
    caption: 'Changes flow into the index in the background. A query is sent to every shard and the answers are merged. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('db', 90, 90, 'database', 'Source data', { sub: 'documents', size: 'sm' }),
      n('ix', 380, 90, 'cpu', 'Indexer', { sub: 'tokenises', tone: 'warn', size: 'sm' }),
      n('s1', 800, 90, 'search', 'Shard 1', { sub: 'term → docs', tone: 'accent', size: 'sm' }),
      n('s2', 800, 280, 'search', 'Shard 2', { sub: 'term → docs', tone: 'accent', size: 'sm' }),
      n('s3', 800, 470, 'search', 'Shard 3', { sub: 'term → docs', tone: 'accent', size: 'sm' }),
      n('qs', 380, 370, 'server', 'Query service', { sub: 'merge, rank', tone: 'primary', size: 'sm' }),
      n('u', 90, 370, 'user', 'User', { sub: 'types query', size: 'sm' }),
    ],
    edges: [
      e('db', 'ix', '1 · change', { step: 1, flow: true }),
      e('ix', 's1', '2 · index', { step: 2, flow: true, tone: 'warn' }),
      e('ix', 's2', undefined, { step: 2, dashed: true, tone: 'warn' }),
      e('u', 'qs', '3 · query', { step: 3, flow: true, tone: 'primary', bend: 45 }),
      e('qs', 's1', undefined, { step: 4, flow: true, tone: 'primary' }),
      e('qs', 's2', '4 · ask all', { step: 4, flow: true, tone: 'primary' }),
      e('qs', 's3', undefined, { step: 4, flow: true, tone: 'primary' }),
      e('qs', 'u', '5 · results', { step: 5, dashed: true, tone: 'primary', bend: 45 }),
    ],
  },

  components: [
    { name: 'Tokeniser', role: 'Splits and normalises words.' },
    { name: 'Posting list', role: 'The documents for one term.' },
    { name: 'Shard', role: 'A slice of the index, with replicas.' },
    { name: 'Ranker', role: 'Scores and orders matches.' },
    { name: 'Change feed', role: 'Tells the indexer what changed.' },
  ],

  advantages: ['Very fast term lookups.', 'Flexible matching and ranking.', 'Scales by adding shards and replicas.'],
  tradeoffPoints: ['Extra storage for the index.', 'Results lag recent changes.', 'A query waits for its **slowest** shard.', 'Another system to run and keep in step.'],
  whenToUse: ['Searching text across much content.', 'Product, document and log search.'],
  whenNot: ['Looking up by ID or exact value: use the database.', 'A small set of records where a simple query is fast.'],

  comparison: {
    columns: ['Method', 'Strength', 'Weakness'],
    rows: [
      ['Table scan', 'No setup', 'Slow at size'],
      ['Database index', 'Exact and prefix matches', 'Weak for free text'],
      ['Search engine', 'Full text and ranking', 'Another system to run'],
    ],
  },

  example: { title: 'Product search' },

  takeaways: [
    'Invert the data: from term to documents.',
    'Index in the background.',
    'Fan out to shards and merge.',
    'The database stays the source of truth.',
    'Ranking matters as much as matching.',
  ],

  related: [
    { slug: 'partitioning', why: 'Sharding the index.' },
    { slug: 'percentiles', why: 'The slowest shard sets the pace.' },
    { slug: 'idempotency-and-outbox', why: 'Publishing changes reliably.' },
    { slug: 'bloom-filters', why: 'Skipping files that cannot match.' },
  ],

  tryThis: [],
  comparisonTitle: 'Ways to search',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'The search index is found to be corrupted. Why is this recoverable?',
      options: ['The index can be rebuilt from the source database', 'Users remember the documents', 'The CDN holds the index', 'It is not recoverable'],
      answer: 0,
      explanation: 'The index is derived data. Keep the database as the truth and be able to reindex.',
      feedback: ['Right: rebuild it into a new index, then switch over.', 'That is not a recovery plan.', 'A CDN caches responses, not the index.', 'Only if the index were the sole copy.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'An edit', happens: 'A seller renames a product to “wireless headphones”.', response: 'A change event reaches the indexer.' },
      { stage: 'A moment later', happens: 'A buyer searches at once.', response: 'They may still see the old title: the index lags by a few seconds.' },
      { stage: 'A typo', happens: 'Someone types “wireles headphone”.', response: 'Normalising word forms and allowing small spelling errors still finds it.' },
      { stage: 'One slow shard', happens: 'Shard 3 is busy.', response: 'Ask another replica of it, or return partial results after a time limit.' },
      { stage: 'New ranking', happens: 'The team changes how text is analysed.', response: 'Build a new index beside the old one, then switch.' },
    ],
    moreTables: [
      {
        title: 'What happens to the text “The Running Shoes”',
        columns: ['Stage', 'Result', 'Why'],
        rows: [
          ['Split into words', 'The, Running, Shoes', 'Words are the unit of lookup'],
          ['Lower case', 'the, running, shoes', 'Case should not matter'],
          ['Drop very common words', 'running, shoes', 'They match nearly everything'],
          ['Reduce to stems', 'run, shoe', '“Shoe” then finds “shoes”'],
        ],
      },
    ],
  },
};
