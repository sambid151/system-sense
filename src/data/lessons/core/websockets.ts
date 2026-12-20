import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const websocketsLesson: RichLesson = {
  everyday: {
    scenario: [
      'With letters, you write and **wait for a reply**.',
      'On a phone call the line **stays open**.',
      'Either side can speak **at any moment**.',
      'If the line drops, you **call back** and ask what you missed.',
    ],
    mapping: [
      ['You', 'Client', 1],
      ['The open line', 'WebSocket connection', 2],
      ['Your friend speaks first', 'Server push', 3],
      ['You speak', 'Client message', 4],
      ['Call back after a drop', 'Reconnect and resync', 5],
    ],
    why: 'An open line removes the delay of asking again and again.',
    differs: [
      'You notice a dead phone line quickly. A dead connection can look alive, so **heartbeats** are needed.',
      'A person is on one call. A server holds **many thousands** of open connections.',
      'Nothing replays a missed sentence. Your app must **store and resend** missed messages itself.',
    ],
  },

  whatIsIt: [
    'A **WebSocket** is one connection on which both sides can send at any time.',
    'It starts as an HTTP request that asks to **upgrade**.',
    'The server agrees with status **101 Switching Protocols**.',
    'It runs over TCP, usually inside TLS (`wss://`).',
  ],

  whyNeed: {
    before: ['The client asks every few seconds whether there is anything new.'],
    atScale: ['Most of those requests find nothing, and real news still arrives late.'],
    benefits: ['Updates arrive **at once**.', 'Little overhead per message.', 'Both sides can talk freely.'],
  },

  steps: [
    { title: 'Upgrade the request', detail: 'An ordinary HTTP request becomes a WebSocket connection to one gateway.' },
    { title: 'Send messages up', detail: 'The gateway passes them to the application.' },
    { title: 'Publish events', detail: 'The application publishes to a shared channel.' },
    { title: 'Route to the right gateway', detail: 'The gateway holding that user’s connection receives the event.' },
    { title: 'Push to the client', detail: 'Without the client having to ask.' },
  ],

  architecture: {
    caption: 'Each client is connected to one gateway. A pub/sub layer carries events to whichever gateway holds the user. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('cl', 90, 190, 'user', 'Asha', { sub: 'phone', size: 'sm' }),
      n('g1', 390, 190, 'network', 'Gateway 1', { sub: 'holds Asha', tone: 'primary', size: 'sm' }),
      n('app', 690, 90, 'server', 'App service', { sub: 'logic', tone: 'accent', size: 'sm' }),
      n('bus', 690, 310, 'layers', 'Pub/sub', { sub: 'backplane', tone: 'warn', size: 'sm' }),
      n('g2', 390, 450, 'network', 'Gateway 2', { sub: 'holds Ravi', tone: 'primary', size: 'sm' }),
      n('rv', 90, 450, 'user', 'Ravi', { sub: 'laptop', size: 'sm' }),
    ],
    edges: [
      e('cl', 'g1', '1 · upgrade', { step: 1, flow: true, tone: 'primary' }),
      e('g1', 'app', '2 · message', { step: 2, flow: true }),
      e('app', 'bus', '3 · publish', { step: 3, flow: true, tone: 'warn' }),
      e('bus', 'g2', '4 · deliver', { step: 4, flow: true, tone: 'warn' }),
      e('g2', 'rv', '5 · push', { step: 5, flow: true, tone: 'accent' }),
    ],
  },

  components: [
    { name: 'Gateway', role: 'Holds the open connections.' },
    { name: 'Backplane (pub/sub)', role: 'Routes events between gateways.' },
    { name: 'Heartbeat', role: 'Ping and pong that detect dead connections.' },
    { name: 'Message ID', role: 'Lets a client ask for what it missed.' },
  ],

  advantages: ['Real-time in both directions.', 'No repeated polling.', 'Small messages with little overhead.'],
  tradeoffPoints: ['Each connection holds **memory** on one server.', 'Load balancing and deploys are harder.', 'You must handle reconnection and missed messages.', 'Some proxies close idle connections.'],
  whenToUse: ['Chat, multiplayer and collaborative editing.', 'Live dashboards where the client also sends often.'],
  whenNot: ['Updates only flow one way: server-sent events are simpler.', 'Changes are rare: ordinary requests or polling are enough.'],

  comparison: {
    columns: ['Method', 'Direction', 'Delay', 'Cost'],
    rows: [
      ['Polling', 'Client asks', 'Up to the interval', 'Many empty requests'],
      ['Long polling', 'Server answers when ready', 'Low', 'A request held open each time'],
      ['Server-sent events', 'Server to client', 'Low', 'One open connection'],
      ['WebSocket', 'Both ways', 'Low', 'One stateful connection'],
    ],
  },

  example: { title: 'A group chat' },

  takeaways: [
    'One open, two-way connection.',
    'Connections are state: plan deploys around it.',
    'Use a pub/sub backplane across gateways.',
    'Reconnect with backoff and fetch what was missed.',
  ],

  related: [
    { slug: 'chat-system', why: 'A main user.' },
    { slug: 'pub-sub', why: 'Routing between servers.' },
    { slug: 'load-balancing', why: 'Long connections complicate it.' },
    { slug: 'retries-and-circuit-breakers', why: 'Reconnecting politely.' },
  ],

  tryThis: [],
  comparisonTitle: 'Live update options',

  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'A gateway holding 50,000 connections restarts, and every client reconnects immediately. What is the risk?',
      options: ['Nothing: connections move by themselves', 'A rush of reconnections that overloads the other servers', 'Messages arrive twice as fast', 'The certificate expires'],
      answer: 1,
      explanation: 'Random delays and backoff spread reconnections out.',
      feedback: ['A closed connection has to be opened again.', 'Right: add backoff with jitter and drain gradually.', 'A restart does not speed up delivery.', 'Restarts do not affect certificate dates.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Connect', happens: 'Asha and Ravi open a chat. They land on **different** gateways.', response: 'Each connection is upgraded from HTTP and kept open.' },
      { stage: 'Send', happens: 'Asha writes “lunch?”.', response: 'It is stored with an ID, then published to the channel.' },
      { stage: 'Deliver', happens: 'Gateway 2 is subscribed for Ravi.', response: 'Ravi’s screen updates without asking.' },
      { stage: 'A tunnel', happens: 'Ravi’s connection goes silent.', response: 'The heartbeat gets no reply, so the gateway drops it.' },
      { stage: 'Back again', happens: 'Ravi reconnects after a short, random delay.', response: 'The app asks for messages after the last ID it saw.' },
    ],
    moreTables: [
      {
        title: 'Running them at scale',
        columns: ['Problem', 'Why', 'Answer'],
        rows: [
          ['Uneven load', 'Old connections stay put', 'Cap connections and rebalance slowly'],
          ['Deploys drop users', 'The connection lives on that server', 'Drain gradually'],
          ['Silent dead links', 'No data means no error', 'Heartbeats and time limits'],
        ],
      },
    ],
  },
};
