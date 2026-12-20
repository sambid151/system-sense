import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const videoStreamingLesson: RichLesson = {
  everyday: {
    scenario: [
      'A publisher prints a story in **short instalments**.',
      'Each comes in **large or small** editions.',
      'Readers take the size they can carry, **one at a time**.',
      'Local stalls stock the popular ones.',
    ],
    mapping: [
      ['Manuscript', 'Uploaded video', 1],
      ['Printing several editions', 'Transcoding', 2],
      ['Instalments', 'Segments', 3],
      ['Local stalls', 'CDN', 4],
      ['Reader picking a size', 'Adaptive player', 5],
    ],
    why: 'Small pieces in several sizes let each viewer get what their connection allows.',
    differs: [
      'A reader picks a size once. A player can change quality **every few seconds**.',
      'Printing can wait. **Live** video must be processed in seconds.',
      'Paper is cheap to hold. Video storage and bandwidth are the **main costs**.',
    ],
  },

  whatIsIt: [
    '**Video streaming** plays a video while it is still arriving.',
    '**Transcoding** makes several sizes and bitrates from the original.',
    'Each is cut into short **segments**, listed in a **manifest**.',
    'The player chooses the quality of each next segment.',
  ],

  whyNeed: {
    before: ['Viewers download one large file before or while watching.'],
    atScale: ['Phones and televisions on very different networks, and huge amounts of data.'],
    benefits: ['Playback starts quickly.', 'Fewer pauses to buffer.', 'Most bytes come from nearby caches.'],
  },

  steps: [
    { title: 'Upload the original', detail: 'Straight to object storage.' },
    { title: 'Queue a job', detail: 'So the upload does not wait for processing.' },
    { title: 'Transcode', detail: 'Workers make each quality, cut segments and write the manifest.' },
    { title: 'Publish', detail: 'Segments are stored and pulled into the CDN when requested.' },
    { title: 'Play adaptively', detail: 'The player reads the manifest and picks a quality for each segment.' },
  ],

  architecture: {
    caption: 'Processing happens in the background. Viewers fetch small segments from a nearby cache. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('cr', 90, 90, 'user', 'Creator', { sub: 'uploads', size: 'sm' }),
      n('raw', 380, 90, 'disk', 'Originals', { sub: 'object storage', tone: 'primary', size: 'sm' }),
      n('q', 680, 90, 'queue', 'Job queue', { sub: 'to process', size: 'sm' }),
      n('tc', 680, 280, 'cpu', 'Transcoders', { sub: 'many sizes', tone: 'warn', size: 'sm' }),
      n('seg', 680, 470, 'disk', 'Segments', { sub: '+ manifest', tone: 'accent', size: 'sm' }),
      n('cdn', 380, 470, 'globe', 'CDN', { sub: 'near viewers', tone: 'accent', size: 'sm' }),
      n('v', 90, 470, 'phone', 'Viewer', { sub: 'player', size: 'sm' }),
    ],
    edges: [
      e('cr', 'raw', '1 · upload', { step: 1, flow: true, tone: 'primary' }),
      e('raw', 'q', '2 · job', { step: 2, flow: true }),
      e('q', 'tc', '3 · encode', { step: 3, flow: true, tone: 'warn' }),
      e('raw', 'tc', undefined, { step: 3, dashed: true }),
      e('tc', 'seg', '4 · publish', { step: 4, flow: true, tone: 'accent' }),
      e('seg', 'cdn', undefined, { step: 4, flow: true, tone: 'accent' }),
      e('cdn', 'v', '5 · play', { step: 5, flow: true, tone: 'accent' }),
    ],
  },

  components: [
    { name: 'Object storage', role: 'Originals and finished segments.' },
    { name: 'Transcoder fleet', role: 'Processor-heavy workers that scale with the queue.' },
    { name: 'Manifest', role: 'Lists the qualities and segments.' },
    { name: 'CDN', role: 'Serves segments close to viewers.' },
    { name: 'Player', role: 'Buffers and switches quality.' },
  ],

  advantages: ['Adapts to each viewer’s bandwidth.', 'Segments cache very well.', 'Uploads are not blocked by processing.'],
  tradeoffPoints: ['Transcoding takes a lot of compute.', 'Many versions of each video are stored.', 'CDN bandwidth is expensive.'],
  whenToUse: ['Video platforms and courses.', 'Audiences on mixed networks and devices.'],
  whenNot: ['A short clip on one page can be a plain file.', 'Two-way video calls need a real-time protocol such as WebRTC.'],

  comparison: {
    columns: ['Delivery', 'Strength', 'Weakness'],
    rows: [
      ['Single file', 'Simple', 'Buffers on slow links'],
      ['Adaptive (HLS or DASH)', 'Smooth on any link', 'More processing and storage'],
      ['Low-latency live', 'Seconds behind real time', 'Harder to cache'],
    ],
  },

  example: { title: 'Watching on a train' },

  takeaways: [
    'Process in the background.',
    'Offer several bitrates in short segments.',
    'Serve from a CDN.',
    'Let the player adapt.',
  ],

  related: [
    { slug: 'cdns', why: 'Delivery.' },
    { slug: 'queues-as-buffers', why: 'Transcoding jobs.' },
    { slug: 'file-storage', why: 'Uploading large files.' },
    { slug: 'autoscaling', why: 'Scaling the workers.' },
  ],

  tryThis: [],
  comparisonTitle: 'Delivery styles',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'Most videos are watched a handful of times. How can storage cost be cut?',
      options: ['Delete all originals on upload', 'Make common qualities at once and rarer ones only when a video gets popular', 'Store every quality in server memory', 'Stop using segments'],
      answer: 1,
      explanation: 'Spending compute and storage in proportion to popularity saves a great deal on the long tail.',
      feedback: ['You could never reprocess them.', 'Right: pay for extra versions only when they are used.', 'Memory costs far more.', 'That would not reduce the versions stored.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Upload', happens: 'A creator uploads a 10-minute lesson.', response: 'The file lands in storage and a job is queued.' },
      { stage: 'Processing', happens: 'Workers make 1080p, 720p and 480p in 4-second segments.', response: 'The manifest is published when they are ready.' },
      { stage: 'First viewer', happens: 'Someone presses play.', response: 'The CDN misses, fetches from storage and keeps the segment.' },
      { stage: 'On a train', happens: 'The signal weakens.', response: 'The player asks for 480p segments instead of pausing.' },
      { stage: 'It trends', happens: 'A million people watch.', response: 'Nearly every segment comes from CDN edges.' },
    ],
    moreTables: [
      {
        title: 'Rough size of a 10-minute video',
        columns: ['Quality', 'Bitrate', 'Size'],
        rows: [
          ['1080p', 'About 5 Mbit/s', 'About 375 MB'],
          ['720p', 'About 2.5 Mbit/s', 'About 190 MB'],
          ['480p', 'About 1 Mbit/s', 'About 75 MB'],
        ],
      },
    ],
  },
};
