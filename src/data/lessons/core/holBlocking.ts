import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const holLesson: RichLesson = {
  everyday: {
    scenario: [
      'Cars share a **single lane**.',
      'One gets a **flat tyre**.',
      'Everyone behind it **stops**, wherever they are going.',
      'With **separate lanes**, the others drive past.',
    ],
    mapping: [
      ['Cars', 'Requests', 1],
      ['Single lane', 'One ordered TCP connection', 2],
      ['Flat tyre', 'Lost packet or slow response', 3],
      ['Everyone waiting', 'Head-of-line blocking', 4],
      ['Separate lanes', 'Independent QUIC streams', 5],
    ],
    why: 'When things must be handled in order, one problem holds up everything behind it.',
    differs: [
      'Building road lanes is costly. Opening another **stream** is cheap.',
      'Each new connection needs a **handshake** before it can carry anything.',
      'QUIC lanes still share the road’s width: all streams share one **congestion limit**.',
    ],
  },

  whatIsIt: [
    '**Head-of-line blocking** is when one stalled item delays all the items queued behind it.',
    '**HTTP/1.1** carries one request at a time on each connection.',
    '**HTTP/2** runs many streams over **one TCP connection**.',
    '**HTTP/3** uses **QUIC**, which delivers each stream independently.',
  ],

  whyNeed: {
    before: ['A page needed only a few files, fetched one after another.'],
    atScale: ['Pages need dozens of files, often over mobile links that lose packets.'],
    benefits: ['Faster pages on poor networks.', 'Fewer handshakes.', 'Less waiting for files that already arrived.'],
  },

  steps: [
    { title: 'Ask for several files', detail: 'The browser sends the requests on one connection without waiting for each reply.' },
    { title: 'Each file gets a stream', detail: 'Data from the streams is mixed into packets.' },
    { title: 'A packet is lost', detail: 'It belonged to one of the files, here the image.' },
    { title: 'Other streams carry on', detail: 'QUIC hands their data to the browser as it arrives. TCP would hold it back.' },
    { title: 'Resend the missing data', detail: 'Only the stream that lost data waits for it.' },
  ],

  architecture: {
    caption: 'Three files share one QUIC connection. A lost packet stalls only its own stream. With HTTP/2 over TCP, all three would wait. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('br', 100, 280, 'monitor', 'Browser', { sub: 'needs files', size: 'sm' }),
      n('conn', 420, 280, 'network', 'QUIC connection', { sub: 'many streams', tone: 'primary', size: 'sm' }),
      n('css', 850, 90, 'file', 'style.css', { sub: 'delivered', tone: 'accent', size: 'sm' }),
      n('js', 850, 280, 'file', 'app.js', { sub: 'delivered', tone: 'accent', size: 'sm' }),
      n('img', 850, 470, 'alert', 'photo.jpg', { sub: 'lost a packet', tone: 'danger', size: 'sm' }),
    ],
    edges: [
      e('br', 'conn', '1 · requests', { step: 1, flow: true }),
      e('conn', 'css', '2 · stream 1', { step: 2, flow: true, tone: 'accent' }),
      e('conn', 'img', '3 · loss', { step: 3, dashed: true, tone: 'danger', bend: -40 }),
      e('conn', 'js', '4 · carries on', { step: 4, flow: true, tone: 'accent' }),
      e('img', 'conn', '5 · resend', { step: 5, flow: true, tone: 'warn', bend: -40 }),
    ],
  },

  components: [
    { name: 'Connection', role: 'Set up once, then reused.' },
    { name: 'Stream', role: 'One request and its response.' },
    { name: 'Packet loss', role: 'Forces data to be sent again.' },
    { name: 'Connection pool', role: 'Keeps warm connections ready to use.' },
  ],

  advantages: ['QUIC: a loss delays only the file it hit.', 'QUIC sets up faster than TCP plus TLS.', 'A QUIC connection can survive a change of network.'],
  tradeoffPoints: ['QUIC costs more CPU.', 'Some networks block or slow UDP, so HTTP/2 is still needed.', 'Encrypted transport is harder to inspect when debugging.'],
  whenToUse: ['Mobile and long-distance users.', 'Pages or apps that fetch many things at once.'],
  whenNot: ['Stable internal networks where HTTP/2 already works well.', 'One large download: there is only one stream to block.'],

  comparison: {
    columns: ['Version', 'Transport', 'Many at once', 'A lost packet stalls'],
    rows: [
      ['HTTP/1.1', 'TCP', 'No, one per connection', 'That connection'],
      ['HTTP/2', 'TCP', 'Yes', 'All streams'],
      ['HTTP/3', 'QUIC over UDP', 'Yes', 'Only its own stream'],
    ],
  },

  example: { title: 'A phone on a train' },

  takeaways: [
    'Shared ordering means shared delay.',
    'HTTP/2 removes the block in HTTP but not in TCP.',
    'QUIC orders each stream separately.',
    'Connection pools avoid repeating setup.',
  ],

  related: [
    { slug: 'tcp', why: 'Why TCP holds data back.' },
    { slug: 'http', why: 'The requests being carried.' },
    { slug: 'cdns', why: 'Where these protocols often end.' },
    { slug: 'percentiles', why: 'Stalls show up in the tail.' },
  ],

  tryThis: ['Load with one HTTP/1.1 connection.', 'Switch to HTTP/2 with loss on.', 'Try HTTP/3.'],
  comparisonTitle: 'Protocol versions',

  quizNotes: [
    { kind: 'Scenario', feedback: ['Both send a similar amount of data.', 'Right: one lost packet holds every stream.', 'Header compression helps rather than hurts.', 'That is not the cause.'] },
    { kind: 'Multiple choice', feedback: ['Packet size does not fix ordering.', 'Right: each stream is delivered on its own.', 'QUIC is encrypted.', 'It can use a single connection.'] },
    { kind: 'Multiple choice', feedback: ['Pools hold connections, not query results.', 'Right: the setup cost is paid once.', 'A pool does not encrypt anything.', 'A pool does not copy data.'] },
  ],

  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'One slow database query holds the only connection in a pool of one. What happens to the fast queries?',
      options: ['They run at the same time', 'They queue behind the slow one', 'They are cancelled', 'The pool splits the slow query'],
      answer: 1,
      explanation: 'This is head-of-line blocking too: the shared thing is busy, so everyone behind waits.',
      feedback: ['One connection runs one query at a time.', 'Right: a larger pool or a time limit helps.', 'Nothing cancels them unless a time limit passes.', 'A pool cannot split a query.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'On good Wi-Fi', happens: 'A page asks for 30 files.', response: 'HTTP/2 and HTTP/3 both load them quickly on one connection.' },
      { stage: 'Boarding a train', happens: 'The signal weakens and packets start to drop.', response: 'With HTTP/2, each loss pauses **every** file until it is resent.' },
      { stage: 'Same trip, HTTP/3', happens: 'A packet of one photo is lost.', response: 'Only that photo waits; scripts and styles keep arriving.' },
      { stage: 'Network changes', happens: 'The phone moves from mobile data to station Wi-Fi.', response: 'QUIC can keep the connection; TCP must connect again.' },
      { stage: 'A blocked network', happens: 'An office firewall drops UDP.', response: 'The browser falls back to HTTP/2, so keep both working.' },
    ],
    moreTables: [
      {
        title: 'The same problem in other places',
        columns: ['Where', 'What blocks', 'Common fix'],
        rows: [
          ['Database pool', 'A slow query holding a connection', 'Time limits, separate pools'],
          ['Message queue', 'A message that keeps failing', 'Dead-letter queue'],
          ['Ordered log partition', 'One slow record', 'More partitions'],
        ],
      },
    ],
    simNote: 'The lab loses one packet and resends it after a fixed delay. Real loss is random, and congestion control also slows every stream after a loss.',
  },
};
