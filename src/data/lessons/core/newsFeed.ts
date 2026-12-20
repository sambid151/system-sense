import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const newsFeedLesson: RichLesson = {
  everyday: {
    scenario: [
      'A friend’s newsletter is **copied into every letterbox**, so reading it is instant.',
      'That works with 200 readers.',
      'A celebrity with 10 million fans cannot deliver 10 million copies each time.',
      'They pin **one notice on a board**, and fans glance at it.',
    ],
    mapping: [
      ['Friend writing', 'A new post', 1],
      ['Copy and deliver', 'Fan-out on write', 2],
      ['Your letterbox', 'Precomputed timeline', 3],
      ['Celebrity’s board', 'Fan-out on read', 4],
      ['Reading both', 'Merged feed', 5],
    ],
    why: 'It shows the choice between doing the work when posting or when reading.',
    differs: [
      'A letterbox keeps everything. Timelines keep only **recent** items.',
      'Letters are read in the order they arrived. Feeds are usually **ranked**.',
      'A letter cannot be taken back. Deleted or private posts must be **filtered** when read.',
    ],
  },

  whatIsIt: [
    'A **news feed** shows recent posts from the accounts you follow.',
    '**Push** copies each new post’s ID into followers’ timelines.',
    '**Pull** gathers posts when the reader opens the feed.',
    'A **hybrid** pushes for most accounts and pulls for huge ones.',
  ],

  whyNeed: {
    before: ['Each visit queries every followed account.'],
    atScale: ['Millions of readers open feeds constantly, and some accounts have millions of followers.'],
    benefits: ['Feeds open quickly.', 'One famous post does not flood the system with writes.'],
  },

  steps: [
    { title: 'Publish a post', detail: 'It reaches the post service.' },
    { title: 'Store it once', detail: 'The body is saved with an ID.' },
    { title: 'Queue the fan-out', detail: 'So posting returns quickly.' },
    { title: 'Update timelines', detail: 'Workers add the ID to each follower’s timeline, skipping very large accounts.' },
    { title: 'Open the feed', detail: 'Read your timeline, merge recent posts from large accounts, rank, and fetch the bodies.' },
  ],

  architecture: {
    caption: 'A post is stored once and its ID is copied to followers’ timelines. Huge accounts are merged in when the feed is read. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('au', 90, 90, 'user', 'Author', { sub: 'posts', size: 'sm' }),
      n('post', 370, 90, 'server', 'Post service', { sub: 'saves', tone: 'primary', size: 'sm' }),
      n('store', 370, 280, 'database', 'Post store', { sub: 'one copy', size: 'sm' }),
      n('q', 640, 90, 'queue', 'Fan-out queue', { sub: 'jobs', size: 'sm' }),
      n('w', 900, 90, 'cpu', 'Workers', { sub: 'copy IDs', tone: 'warn', size: 'sm' }),
      n('tl', 900, 470, 'zap', 'Timelines', { sub: 'per user', tone: 'accent', size: 'sm' }),
      n('feed', 370, 470, 'layers', 'Feed service', { sub: 'merge, rank', tone: 'primary', size: 'sm' }),
      n('rd', 90, 470, 'user', 'Reader', { sub: 'opens app', size: 'sm' }),
    ],
    edges: [
      e('au', 'post', '1 · post', { step: 1, flow: true }),
      e('post', 'store', '2 · save', { step: 2, flow: true, tone: 'primary' }),
      e('post', 'q', '3 · job', { step: 3, flow: true }),
      e('q', 'w', undefined, { step: 4, flow: true, tone: 'warn' }),
      e('w', 'tl', '4 · add ID', { step: 4, flow: true, tone: 'warn' }),
      e('rd', 'feed', '5 · open', { step: 5, flow: true, tone: 'accent' }),
      e('feed', 'tl', 'IDs', { step: 5, dashed: true, tone: 'accent' }),
      e('feed', 'store', undefined, { step: 5, dashed: true, tone: 'primary' }),
    ],
  },

  components: [
    { name: 'Post store', role: 'The one copy of each post.' },
    { name: 'Social graph', role: 'Who follows whom.' },
    { name: 'Fan-out workers', role: 'Fill timelines in the background.' },
    { name: 'Timeline cache', role: 'Recent post IDs for each active user.' },
    { name: 'Ranker', role: 'Orders the merged list.' },
  ],

  advantages: ['Quick reads for most users.', 'Famous posts do not cause write floods.', 'Posting stays fast because copying happens later.'],
  tradeoffPoints: ['Two delivery paths to build and test.', 'Timelines use a lot of memory.', 'Followers see a post after a short delay.'],
  whenToUse: ['Social and activity feeds with many readers.', 'Follower counts that vary enormously.'],
  whenNot: ['Few followers per account: simply query on read.', 'Feeds that must be exact to the second.'],

  comparison: {
    columns: ['Strategy', 'Write cost', 'Read cost', 'Weak spot'],
    rows: [
      ['Push', 'High', 'Low', 'Huge accounts'],
      ['Pull', 'Low', 'High', 'People who follow many'],
      ['Hybrid', 'Bounded', 'Moderate', 'More complex'],
    ],
  },

  example: { title: 'A football star posts' },

  takeaways: [
    'Choose push, pull or both.',
    'Store post IDs in timelines, not bodies.',
    'Fan out in the background.',
    'Precompute only for active users.',
  ],

  related: [
    { slug: 'queues-as-buffers', why: 'Background fan-out.' },
    { slug: 'caching', why: 'Timelines and posts.' },
    { slug: 'partitioning', why: 'Splitting by user.' },
    { slug: 'pub-sub', why: 'One event, many receivers.' },
  ],

  tryThis: ['Use pure push with a celebrity.', 'Use pure pull.', 'Tune the hybrid threshold.'],
  comparisonTitle: 'Fan-out strategies',

  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['Far more than one.', 'Too few.', 'Right: one for each follower.', 'Push inserts into every follower’s timeline.'] },
    { kind: 'Multiple choice', feedback: ['That would be push.', 'Right: they are merged at read time.', 'Fans do see them.', 'That is too slow.'] },
    { kind: 'Multiple choice', feedback: ['Ranking is separate.', 'Right: small to copy, and a post is edited in one place.', 'Bodies can be cached.', 'There is no such rule.'] },
  ],

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'An author deletes a post that is already in a million timelines. What is the cheapest correct handling?',
      options: ['Rewrite a million timelines before replying', 'Mark it deleted in the post store and skip it when feeds are read', 'Leave it visible', 'Delete every timeline'],
      answer: 1,
      explanation: 'Timelines hold only IDs, so the check at read time hides the post everywhere at once.',
      feedback: ['Slow and wasteful.', 'Right: one change hides it everywhere.', 'Deleted posts must not be shown.', 'That destroys other content too.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'An ordinary post', happens: 'Meera, with 200 followers, posts a photo.', response: 'Workers add its ID to 200 timelines.' },
      { stage: 'Open the feed', happens: 'A follower opens the app.', response: 'The timeline is already built, so it appears quickly.' },
      { stage: 'A star posts', happens: 'An account with 10 million followers posts.', response: 'It is stored once and **not** copied.' },
      { stage: 'Merge', happens: 'A fan opens the feed.', response: 'Their timeline and the star’s recent posts are merged and ranked.' },
      { stage: 'Away for months', happens: 'A dormant user returns.', response: 'No timeline was kept; it is built on demand.' },
    ],
    moreTables: [
      {
        title: 'Rough estimate',
        columns: ['Quantity', 'Assumption', 'Result'],
        rows: [
          ['Timeline inserts', '2,000 posts/s × 200 followers', '400,000 a second'],
          ['One star post, pushed', '10 million followers', '10 million inserts'],
          ['Timeline memory', '800 IDs × 8 bytes per user', 'About 6 KB each'],
          ['For 100 million active users', '6 KB each', 'About 640 GB'],
        ],
      },
    ],
    simNote: 'The lab uses fixed follower counts and simple costs. Real systems rank with many signals and remove duplicates when merging.',
  },
};
