import type { ConceptBase } from '../../types';

export const walkthroughConcepts: ConceptBase[] = [
  {
    slug: 'url-shortener',
    moduleSlug: 'walkthroughs',
    title: 'Design a URL shortener',
    level: 'Intermediate',
    minutes: 16,
    summary: 'Turn long links into short codes that redirect fast. The interesting parts are generating short IDs without collisions and serving huge read traffic.',
    analogy: {
      title: 'A cloakroom token counter',
      story:
        'At a concert cloakroom, you hand over a bulky coat and get a small numbered token. The attendant gives out numbers in order, so two people never get the same token, and finding a coat from its number is instant. Rows of hooks are numbered in blocks, so several attendants can hand out tokens at once without checking with each other: one uses 1–500, the next 501–1000.',
      mapping: [
        ['The bulky coat', 'The long URL'],
        ['The small numbered token', 'The short code'],
        ['Handing out numbers in order', 'A counter encoded in base62'],
        ['Blocks of numbers per attendant', 'ID ranges pre-allocated to each server'],
        ['Finding the coat from the token', 'Key-value lookup and HTTP redirect'],
      ],
      breaksDown:
        'Cloakroom numbers are not secret. Sequential short codes are guessable, so private links need random codes (with collision checks) or an extra secret.',
    },
    keyPoints: [
      'Estimate first: reads dwarf writes; storage is small.',
      'Random IDs collide far sooner than intuition says (birthday paradox).',
      'Counter + base62 with pre-allocated ranges gives short, collision-free IDs.',
      'Cache the hot codes; serve redirects from the edge where possible.',
      '301 vs 302 is a trade-off between load and analytics.',
    ],
    tradeoffs: [
      { option: 'Counter + base62', pros: 'Short, no collisions, no checks.', cons: 'Guessable and reveals volume; needs a range allocator.' },
      { option: 'Random codes + check', pros: 'Unguessable.', cons: 'A database lookup on every insert; longer codes needed as volume grows.' },
      { option: '301 redirect', pros: 'Browsers cache it, so less load.', cons: 'You stop seeing repeat clicks.' },
    ],
    realWorld: ['Bitly and TinyURL are the classic examples.', 'Snowflake-style IDs and range allocators are common for coordination-free counters.'],
    simId: 'short-ids',
    quiz: [
      {
        question: 'How many distinct 7-character base62 codes are there?',
        options: ['About 62 million', 'About 3.5 trillion', 'About 10 million', 'About 1 billion'],
        answer: 1,
        explanation: '62⁷ ≈ 3.52 × 10¹², around 3.5 trillion.',
      },
      {
        question: 'Why do random short codes need a collision check even when the space is huge?',
        options: ['Because of the birthday paradox: collisions appear after about √N codes', 'Because base62 is not random', 'Because databases require it', 'They do not need one'],
        answer: 0,
        explanation: 'With N possible codes, a collision becomes likely after about √N of them, which is far fewer than N.',
      },
      {
        question: 'You need click analytics on every visit. Which redirect status fits?',
        options: ['301 Moved Permanently', '302 Found (temporary)', '404', '200 with the page content'],
        answer: 1,
        explanation: 'Browsers cache 301s and skip your server next time. 302 sends every click through you.',
      },
    ],
  },
  {
    slug: 'news-feed',
    moduleSlug: 'walkthroughs',
    title: 'Design a news feed',
    level: 'Advanced',
    minutes: 16,
    summary: 'Show each user recent posts from accounts they follow. Choose between pushing posts to followers on write, pulling on read, or a hybrid for celebrities.',
    analogy: {
      title: 'Newspaper delivery versus visiting the library',
      story:
        'A local newsletter is photocopied and dropped in each subscriber’s letterbox, so reading it in the morning is instant. That works for a society newsletter with 200 readers. A national celebrity with 10 million fans cannot photocopy and deliver 10 million letters every time they post. Instead their updates go on one notice board, and fans glance at it when they check their letterbox. Most people get a mix: letterbox delivery from friends, and a quick look at a few famous notice boards.',
      mapping: [
        ['Photocopy into every letterbox', 'Fan-out on write (push)'],
        ['Going to the notice board when you want it', 'Fan-out on read (pull)'],
        ['Society newsletter with 200 readers', 'Normal user’s post'],
        ['Celebrity with 10 million fans', 'High-follower account'],
        ['Letterbox plus a few notice boards', 'Hybrid feed'],
      ],
      breaksDown:
        'Letterboxes hold paper forever. Precomputed timelines are kept in limited cache space, so usually only the last few hundred items per active user are stored.',
    },
    keyPoints: [
      'Push: cheap reads, expensive writes. Pull: cheap writes, expensive reads.',
      'Celebrities make pure push explode; heavy followers make pure pull slow.',
      'Hybrid: push for most accounts, pull for celebrities at read time.',
      'Store post IDs in timelines, fetch the post bodies separately (and cache them).',
      'Only keep precomputed timelines for recently active users.',
    ],
    tradeoffs: [
      { option: 'Push (fan-out on write)', pros: 'Feed opens instantly.', cons: 'Huge write spikes for big accounts; wasted work for inactive followers.' },
      { option: 'Pull (fan-out on read)', pros: 'Writes are trivial.', cons: 'Slow, expensive reads for every feed open.' },
      { option: 'Hybrid', pros: 'Bounded writes and fast reads.', cons: 'Two code paths and a merge step.' },
    ],
    realWorld: ['Twitter/X has described a hybrid timeline design for high-follower accounts.', 'Instagram and Facebook feeds add ML ranking on top of candidate generation.'],
    simId: 'feed-fanout',
    quiz: [
      {
        question: 'A user with 5 million followers posts. With pure fan-out on write, how many timeline inserts does it cause?',
        options: ['1', 'About 5 thousand', 'About 5 million', 'None'],
        answer: 2,
        explanation: 'Push writes the post into every follower’s timeline: one insert per follower.',
      },
      {
        question: 'In a hybrid feed, when are celebrity posts added to a reader’s feed?',
        options: ['When the celebrity posts', 'When the reader opens the feed, merged with their precomputed timeline', 'Never', 'Once a day in a batch'],
        answer: 1,
        explanation: 'Celebrity posts are pulled at read time and merged, avoiding millions of writes per post.',
      },
      {
        question: 'Why store only post IDs in precomputed timelines?',
        options: ['IDs are easier to rank', 'It keeps timelines small, and edits or deletions only change the post in one place', 'Bodies cannot be cached', 'It is required by Redis'],
        answer: 1,
        explanation: 'IDs are tiny and a post’s content lives once, so edits and deletes need no fan-out.',
      },
    ],
  },
  {
    slug: 'chat-system',
    moduleSlug: 'walkthroughs',
    title: 'Design a chat system',
    level: 'Advanced',
    minutes: 16,
    summary: 'Deliver messages in real time, in order, exactly once from the user’s point of view, even when phones go offline or the network drops packets.',
    analogy: {
      title: 'A post office with numbered letters and PO boxes',
      story:
        'Two pen friends number every letter they send. If letter 7 arrives before letter 6, the reader waits and reads them in order. If a duplicate of letter 5 turns up, they recognise the number and bin it. The sender keeps a copy until a reply says “got up to letter 8”. When one friend is travelling, the post office holds their letters in a PO box until they return.',
      mapping: [
        ['Numbered letters', 'Per-conversation sequence numbers'],
        ['“Got up to letter 8”', 'Acknowledgements (acks)'],
        ['Sender keeps a copy until acked', 'Client-side retry / outbox'],
        ['Recognising a duplicate by its number', 'Deduplication on the receiver'],
        ['PO box while travelling', 'Server-side inbox for offline users'],
      ],
      breaksDown:
        'Letters take days, so “real time” is not a concern. Chat needs persistent connections (WebSockets) and push notifications to deliver within a second.',
    },
    keyPoints: [
      'Persistent connections deliver in real time; a presence service routes to the right gateway.',
      'Store first, then ack: an acked message must never be lost.',
      'Per-conversation sequence numbers give ordering and deduplication.',
      'Offline users sync from their last sequence number; push notifications wake them.',
      'Partition by conversation to keep ordering local.',
    ],
    tradeoffs: [
      { option: 'WebSockets', pros: 'Full-duplex, low latency.', cons: 'Stateful connections complicate load balancing and deploys.' },
      { option: 'Long polling', pros: 'Works everywhere over plain HTTP.', cons: 'Higher latency and more overhead.' },
      { option: 'Server-assigned sequence numbers', pros: 'One true order per conversation.', cons: 'The sequencer for a busy group is a hot spot.' },
    ],
    realWorld: ['WhatsApp and Signal show single ✓ (server got it) and double ✓ (device got it): two levels of ack.', 'Discord and Slack partition message storage by channel.'],
    simId: 'chat-delivery',
    quiz: [
      {
        question: 'When should the server acknowledge a message to the sender?',
        options: ['Before saving it', 'After saving it durably', 'After the recipient reads it', 'Never'],
        answer: 1,
        explanation: 'Acking before saving risks losing a message the sender thinks was delivered. Save first, then ack.',
      },
      {
        question: 'A message arrives twice because an ack was lost. How does the client avoid showing it twice?',
        options: ['Compare timestamps', 'Drop any message whose sequence number (or message ID) it has already shown', 'Ask the user', 'Reload the whole chat'],
        answer: 1,
        explanation: 'Sequence numbers or message IDs let the client deduplicate, while retries guarantee nothing is lost.',
      },
      {
        question: 'Why partition message storage by conversation ID?',
        options: ['To spread one conversation across servers', 'To keep each conversation’s messages together and in order', 'To encrypt messages', 'To reduce storage'],
        answer: 1,
        explanation: 'One partition per conversation makes ordered reads and sequence assignment local and cheap.',
      },
    ],
  },
];
