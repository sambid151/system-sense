import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const tcpLesson: RichLesson = {
  everyday: {
    scenario: [
      'You post a book **one page per envelope**.',
      'Every envelope is **numbered**, so pages can be put back in order.',
      'The reader writes back **how far** they have got.',
      'A page that never arrives is **posted again**.',
    ],
    mapping: [
      ['The book', 'Data', 1],
      ['Envelopes', 'Segments (packets)', 2],
      ['Page numbers', 'Sequence numbers', 3],
      ['“Got up to page 2”', 'Acknowledgement (ACK)', 4],
      ['Posting page 3 again', 'Retransmission', 5],
    ],
    why: 'Numbering and confirming turn an unreliable post into a reliable delivery.',
    differs: [
      'TCP numbers **bytes**, not pages.',
      'You would post a few pages a day. TCP keeps **many** segments on the way at once.',
      'The post does not slow you down when it is busy. TCP **does** slow itself when the network is congested.',
    ],
  },

  whatIsIt: [
    '**TCP** delivers a stream of bytes, complete and in order.',
    'It runs on **IP**, which may lose, delay, repeat or reorder packets.',
    'A **handshake** opens the connection before data is sent.',
    '**UDP** sends packets with none of these guarantees.',
  ],

  whyNeed: {
    before: ['Each program has to notice lost data and put the rest in order itself.'],
    atScale: ['Networks drop packets all the time, and many senders share the same links.'],
    benefits: ['Applications see a **clean stream**.', 'Lost data is **resent** automatically.', 'Senders **share** the network fairly enough to avoid collapse.'],
  },

  steps: [
    { title: 'Open the connection', detail: 'SYN, SYN-ACK, ACK. It costs one round trip before data can flow.' },
    { title: 'Send numbered segments', detail: 'The sender splits the data and keeps up to a window of bytes unconfirmed.' },
    { title: 'Acknowledge', detail: 'The receiver says which byte it expects next. Everything before it has arrived.' },
    { title: 'Resend what was lost', detail: 'After three repeated ACKs for the same spot, or when a timer runs out.' },
    { title: 'Deliver in order', detail: 'Later data is held until the gap is filled, then handed to the application.' },
  ],

  architecture: {
    caption: 'After a handshake, segments cross a network that can lose them. Acknowledgements show what to resend. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('app1', 90, 90, 'monitor', 'Sending app', { sub: 'writes bytes', size: 'sm' }),
      n('snd', 280, 280, 'layers', 'TCP sender', { sub: 'window + timer', tone: 'primary', size: 'sm' }),
      n('net', 530, 470, 'network', 'Network', { sub: 'may lose packets', tone: 'warn', size: 'sm' }),
      n('rcv', 760, 280, 'layers', 'TCP receiver', { sub: 'reorders', tone: 'accent', size: 'sm' }),
      n('app2', 910, 90, 'server', 'Receiving app', { sub: 'reads in order', size: 'sm' }),
    ],
    edges: [
      e('snd', 'rcv', '1 · handshake', { step: 1, dashed: true, tone: 'primary', bend: -150 }),
      e('app1', 'snd', undefined, { step: 2 }),
      e('snd', 'net', '2 · segments', { step: 2, flow: true, tone: 'primary' }),
      e('net', 'rcv', undefined, { step: 2, flow: true, tone: 'primary' }),
      e('rcv', 'snd', '3 · ACK', { step: 3, flow: true, tone: 'accent' }),
      e('snd', 'net', '4 · resend', { step: 4, flow: true, tone: 'danger', bend: 110 }),
      e('rcv', 'app2', '5 · in order', { step: 5, flow: true, tone: 'accent' }),
    ],
  },

  components: [
    { name: 'Port', role: 'Says which program the data is for.' },
    { name: 'Sequence number', role: 'The position of the data in the stream.' },
    { name: 'Window', role: 'How much may be on the way without an ACK.' },
    { name: 'Retransmission timer', role: 'Resends if no ACK arrives in time.' },
    { name: 'Congestion control', role: 'Slows the sender when the network is overloaded.' },
  ],

  advantages: ['Reliability and ordering are built in.', 'Works everywhere.', 'Protects the network from overload.'],
  tradeoffPoints: ['A handshake adds delay before the first byte.', 'One lost segment holds back everything after it.', 'New connections start slowly and speed up.'],
  whenToUse: ['Web requests, database connections, file transfer.', 'Anything where every byte must arrive.'],
  whenNot: ['Live voice and games, where late data is useless.', 'Tiny one-off questions such as most DNS lookups.'],

  comparison: {
    columns: ['Protocol', 'Delivery', 'Setup', 'Typical use'],
    rows: [
      ['TCP', 'Reliable, in order', 'One round trip', 'Web, databases'],
      ['UDP', 'No guarantees', 'None', 'Calls, games, DNS'],
      ['QUIC', 'Reliable streams over UDP', 'Combined with TLS', 'HTTP/3'],
    ],
  },

  example: { title: 'Loading a page from far away' },

  takeaways: [
    'TCP gives a reliable, ordered byte stream.',
    'ACKs tell the sender what arrived; gaps are resent.',
    'The window decides how fast data can flow.',
    'Reuse connections to avoid repeating the handshake.',
    'UDP trades guarantees for speed.',
  ],

  related: [
    { slug: 'head-of-line-blocking', why: 'The cost of strict ordering.' },
    { slug: 'tls', why: 'Encryption on top of TCP.' },
    { slug: 'http', why: 'What usually runs on it.' },
    { slug: 'retries-and-circuit-breakers', why: 'Resending at the application level.' },
  ],

  tryThis: ['Run with “wait for timeout” and see what each loss costs.', 'Switch on fast retransmit.', 'Make the window very small, then very large.'],
  comparisonTitle: 'Transports',

  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'The window allows only one segment on the way at a time, and a round trip takes 200 ms. What limits the speed?',
      options: ['The sender waits a full round trip for each segment', 'The disk is too slow', 'The handshake repeats for each segment', 'Nothing: TCP sends everything at once'],
      answer: 0,
      explanation: 'Throughput is at most one window per round trip, however fast the link is.',
      feedback: ['Right: about five segments a second.', 'The disk is not involved here.', 'The handshake happens once per connection.', 'The window is exactly what stops that.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Connect', happens: 'A browser in India opens a connection to a server in the US, **200 ms** away and back.', response: 'The handshake costs 200 ms before any request is sent.' },
      { stage: 'Slow start', happens: 'The server begins with a small window, about ten segments.', response: 'The window grows each round trip while ACKs keep coming.' },
      { stage: 'A segment is lost', happens: 'Segments after it still arrive.', response: 'The receiver repeats the same ACK, which tells the sender where the gap is.' },
      { stage: 'Recovery', happens: 'Three repeated ACKs arrive.', response: 'The sender resends at once, without waiting for the timer, and slows down.' },
      { stage: 'The next request', happens: 'The page needs more files.', response: 'The **same connection** is reused: no handshake, and a window already grown.' },
    ],
    moreTables: [
      {
        title: 'Two kinds of slowing down',
        columns: ['Control', 'Protects', 'Signal'],
        rows: [
          ['Flow control', 'The receiver', 'Its advertised free space'],
          ['Congestion control', 'The network', 'Loss or rising delay'],
        ],
      },
    ],
    simNote: 'The lab uses fixed timing and a fixed window. Real TCP grows and shrinks its window as it goes, measures the timeout, and can report several gaps at once (SACK).',
  },
};
