import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const chatLesson: RichLesson = {
  everyday: {
    scenario: [
      'Two pen friends **number** every letter they send.',
      'The post office **files** each one before delivering it.',
      'While one friend travels, letters wait in a **PO box**.',
      'A reply says “**got up to letter 8**”.',
    ],
    mapping: [
      ['Numbered letter', 'Message with a sequence number', 1],
      ['Post office', 'Chat service', 2],
      ['Delivery at home', 'Push to an online user', 3],
      ['PO box', 'Offline inbox', 4],
      ['“Got up to 8”', 'Acknowledgement', 5],
    ],
    why: 'Numbers give order and reveal repeats; storage covers absence.',
    differs: [
      'Letters take days. Chat must arrive in **under a second**.',
      'Phones switch networks and **drop** connections all the time.',
      'One letter has one reader. A group message must reach **many** devices.',
    ],
  },

  whatIsIt: [
    'A **chat system** delivers messages in near real time between people.',
    'Clients keep a **persistent connection**, usually a WebSocket.',
    'The server **stores, numbers and routes** each message.',
    'Offline users **sync** what they missed when they return.',
  ],

  whyNeed: {
    before: ['The app asks the server every few seconds for new messages.'],
    atScale: ['Millions of open connections, unreliable networks, and users who expect nothing to be lost.'],
    benefits: ['Near-instant delivery.', 'Messages kept while you are away.', 'Each message shown once, in order.'],
  },

  steps: [
    { title: 'Send', detail: 'The app sends the message with its own unique ID.' },
    { title: 'Store and number', detail: 'The service saves it with the next number in that conversation.' },
    { title: 'Confirm to the sender', detail: 'Only now is it safe: the message cannot be lost by a crash.' },
    { title: 'Find the recipient', detail: 'Presence says which gateway holds their connection, if any.' },
    { title: 'Deliver or notify', detail: 'Push it now, or send a phone notification and let them sync later.' },
  ],

  architecture: {
    caption: 'The message is stored before anyone is told it was sent. Presence decides between live delivery and a notification. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('a', 90, 190, 'phone', 'Alice', { sub: 'sender', size: 'sm' }),
      n('gw', 380, 190, 'server', 'Chat service', { sub: 'numbers', tone: 'primary', size: 'sm' }),
      n('db', 380, 470, 'database', 'Message store', { sub: 'by chat', size: 'sm' }),
      n('pr', 670, 90, 'network', 'Presence', { sub: 'who is online', tone: 'warn', size: 'sm' }),
      n('g2', 670, 280, 'network', 'Bob’s gateway', { sub: 'if online', tone: 'accent', size: 'sm' }),
      n('push', 670, 470, 'bell', 'Push service', { sub: 'if offline', size: 'sm' }),
      n('b', 910, 280, 'phone', 'Bob', { sub: 'recipient', size: 'sm' }),
    ],
    edges: [
      e('a', 'gw', '1 · send', { step: 1, flow: true, bend: 45 }),
      e('gw', 'db', '2 · store', { step: 2, flow: true, tone: 'primary' }),
      e('gw', 'a', '3 · sent', { step: 3, dashed: true, tone: 'primary', bend: 45 }),
      e('gw', 'pr', '4 · where?', { step: 4, dashed: true, tone: 'warn' }),
      e('gw', 'g2', '5 · deliver', { step: 5, flow: true, tone: 'accent' }),
      e('g2', 'b', undefined, { step: 5, flow: true, tone: 'accent' }),
      e('gw', 'push', 'notify', { step: 5, dashed: true }),
    ],
  },

  components: [
    { name: 'Gateway', role: 'Holds the live connections.' },
    { name: 'Presence', role: 'Maps each user to a gateway.' },
    { name: 'Sequencer', role: 'Gives each conversation its own numbering.' },
    { name: 'Message store', role: 'History, split by conversation.' },
    { name: 'Push notifications', role: 'Wake a device that is not connected.' },
  ],

  advantages: ['Low delay.', 'Reliable order within a conversation.', 'Works across disconnections and devices.'],
  tradeoffPoints: ['Open connections make deploys and balancing harder.', 'Large groups multiply deliveries.', 'End-to-end encryption limits server features such as search.'],
  whenToUse: ['Messaging and live collaboration.', 'Anything that needs delivery receipts and history.'],
  whenNot: ['Occasional announcements: notifications are enough.', 'Rare updates where polling will do.'],

  comparison: {
    columns: ['Transport', 'Direction', 'Delay', 'Note'],
    rows: [
      ['Polling', 'Client asks', 'High', 'Simple'],
      ['Long polling', 'Server answers when ready', 'Low', 'Plain HTTP'],
      ['WebSocket', 'Both ways', 'Low', 'Stateful'],
    ],
  },

  example: { title: 'Bob in a tunnel' },

  takeaways: [
    'Store before acknowledging.',
    'Number messages per conversation.',
    'Use client message IDs to drop repeats.',
    'Sync from the last number seen.',
  ],

  related: [
    { slug: 'websockets', why: 'The live connection.' },
    { slug: 'delivery-guarantees', why: 'Loss and duplicates.' },
    { slug: 'partitioned-logs', why: 'Ordered streams per key.' },
    { slug: 'partitioning', why: 'Splitting by conversation.' },
  ],

  tryThis: ['Send with everything off.', 'Add acks and sequence numbers.', 'Add the server inbox.'],
  comparisonTitle: 'Delivery transports',

  quizNotes: [
    { kind: 'Multiple choice', feedback: ['A crash would lose it.', 'Right: make it durable first.', 'Too slow for the sender.', 'The sender needs to know.'] },
    { kind: 'Multiple choice', feedback: ['Device clocks are unreliable.', 'Right: the ID identifies the repeat.', 'Users should not have to decide.', 'That is not needed.'] },
    { kind: 'Multiple choice', feedback: ['That is the opposite of the aim.', 'Right: one chat’s history is ordered and kept together.', 'It has nothing to do with that.', 'It has nothing to do with that.'] },
  ],

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'Bob reads on a phone and a laptop. The laptop was off for a day. How does it catch up?',
      options: ['The phone forwards its messages', 'It asks the server for everything after the last number it saw', 'Old messages are lost on the laptop', 'The sender must resend'],
      answer: 1,
      explanation: 'The server keeps the history, and each device remembers its own position.',
      feedback: ['The phone may be off too.', 'Right: each device syncs from its own position.', 'The server still has them.', 'The sender should not be involved.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Both online', happens: 'Alice writes “Dinner at 8?”.', response: 'Stored as number 5, confirmed to Alice, pushed to Bob.' },
      { stage: 'Tunnel', happens: 'Bob loses signal; Alice sends two more.', response: 'They are stored as 6 and 7, and a notification is queued.' },
      { stage: 'A shaky link', happens: 'Alice’s confirmation is lost, so her app resends.', response: 'Same client ID: the server does not store it twice.' },
      { stage: 'Back online', happens: 'Bob reconnects.', response: 'The app asks for everything after 5 and receives 6 and 7.' },
      { stage: 'Read', happens: 'Bob opens the chat.', response: 'The app reports “read up to 7”, and Alice sees it.' },
    ],
    moreTables: [
      {
        title: 'Rough estimate',
        columns: ['Quantity', 'Assumption', 'Result'],
        rows: [
          ['Messages', '50 million users × 40 a day', 'About 23,000 a second'],
          ['Storage', '200 bytes each', 'About 400 GB a day'],
          ['Gateways', '10 million connected, 100,000 each', 'About 100 servers'],
        ],
      },
    ],
    simNote: 'The lab is a one-way, two-person chat with eight messages. It does not model groups, several devices or read receipts.',
  },
};
