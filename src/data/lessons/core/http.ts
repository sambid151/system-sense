import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const httpLesson: RichLesson = {
  everyday: {
    scenario: [
      'At a counter you say what you **want done** and to **which item**.',
      'You add notes such as “no sugar”.',
      'The staff reply with a **result** and, if it worked, the goods.',
      'On your next visit they **do not remember** you.',
    ],
    mapping: [
      ['Customer', 'Client', 1],
      ['“One coffee, please”', 'Method and path', 2],
      ['“No sugar”', 'Headers', 3],
      ['Counter staff', 'Server', 4],
      ['“Here you are” or “Sold out”', 'Status code and body', 5],
    ],
    why: 'A small shared way of asking and answering lets strangers work together.',
    differs: [
      'Staff may recognise a regular. A server knows you only from a **cookie or token** sent each time.',
      'One connection can carry **many** requests, not one visit each.',
      'A counter serves one person at a time. Servers handle **thousands** at once.',
    ],
  },

  whatIsIt: [
    '**HTTP** is a request and response protocol.',
    'A request has a **method**, a **path**, **headers** and sometimes a **body**.',
    'A response has a **status code**, headers and a body.',
    'It is **stateless**: each request carries what the server needs.',
  ],

  whyNeed: {
    before: ['Each application invents its own way to ask and answer.'],
    atScale: ['Browsers, apps, proxies and caches from different makers must all understand each other.'],
    benefits: ['One **shared language**.', 'Ready-made caching, security and tools.', 'Any server can handle any request.'],
  },

  steps: [
    { title: 'Build a request', detail: 'Method, path, headers and, for some methods, a body.' },
    { title: 'Pass through intermediaries', detail: 'A proxy or cache may answer a GET itself, or forward it.' },
    { title: 'Handle it', detail: 'The server routes by method and path and does the work.' },
    { title: 'Respond', detail: 'A status code says how it went; headers describe the body.' },
    { title: 'Act on the result', detail: 'The client shows it, caches it, follows a redirect or retries.' },
  ],

  architecture: {
    caption: 'A request travels through a proxy or cache to the server, and the response comes back the same way. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('cl', 90, 280, 'user', 'Client', { sub: 'browser or app', size: 'sm' }),
      n('px', 500, 280, 'filter', 'Proxy / cache', { sub: 'may answer', tone: 'primary', size: 'sm' }),
      n('srv', 890, 280, 'server', 'Server', { sub: 'routes and works', tone: 'accent', size: 'sm' }),
      n('db', 890, 480, 'database', 'Database', { sub: 'data', size: 'sm' }),
    ],
    edges: [
      e('cl', 'px', '1 · request', { step: 1, flow: true, bend: 100 }),
      e('px', 'srv', '2 · forward', { step: 2, flow: true, tone: 'primary', bend: 100 }),
      e('srv', 'db', '3 · work', { step: 3, flow: true }),
      e('srv', 'px', '4 · status', { step: 4, dashed: true, tone: 'accent', bend: 100 }),
      e('px', 'cl', '5 · reply', { step: 5, dashed: true, tone: 'accent', bend: 100 }),
    ],
  },

  components: [
    { name: 'Method', role: 'The intent: read, create, replace, remove.' },
    { name: 'Path', role: 'Which resource.' },
    { name: 'Headers', role: 'Details such as sign-in token, content type and caching.' },
    { name: 'Status code', role: 'The outcome.' },
    { name: 'Body', role: 'The data itself.' },
  ],

  advantages: ['Simple and supported everywhere.', 'GET replies can be cached.', 'Statelessness makes scaling out easy.'],
  tradeoffPoints: ['Headers repeat on every request.', 'Identity must be sent each time.', 'The server cannot start a conversation by itself.'],
  whenToUse: ['Web pages and most APIs.', 'Anything that benefits from caches and standard tools.'],
  whenNot: ['Constant two-way messaging: use WebSockets.', 'Very chatty internal calls may suit gRPC, which runs on HTTP/2.'],

  comparison: {
    columns: ['Method', 'Use', 'Changes data?', 'Safe to send twice?'],
    rows: [
      ['GET', 'Read', 'No', 'Yes'],
      ['PUT', 'Replace', 'Yes', 'Yes, same result'],
      ['DELETE', 'Remove', 'Yes', 'Yes, same result'],
      ['POST', 'Create or act', 'Yes', 'No, unless you add an idempotency key'],
    ],
  },

  example: { title: 'Placing an order' },

  takeaways: [
    'Methods express intent; status codes express outcome.',
    'GET changes nothing; PUT and DELETE are idempotent.',
    'POST needs care when retried.',
    'HTTP remembers nothing between requests.',
  ],

  related: [
    { slug: 'tcp', why: 'What carries it.' },
    { slug: 'tls', why: 'HTTPS is HTTP inside TLS.' },
    { slug: 'stateless-services', why: 'Where state goes.' },
    { slug: 'idempotency-and-outbox', why: 'Making POST safe to retry.' },
  ],

  tryThis: [],
  comparisonTitle: 'Methods',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'A payment request times out and the app wants to try again. What makes that safe?',
      options: ['Use GET instead of POST', 'Send the same idempotency key with the retry', 'Retry as fast as possible', 'Ignore the status code'],
      answer: 1,
      explanation: 'With the same key the server recognises a repeat and returns the first result instead of charging twice.',
      feedback: ['GET must not change anything.', 'Right: the server can spot the repeat.', 'Speed does not prevent a double charge.', 'The status tells you what happened.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Browse', happens: 'The app sends `GET /products`.', response: '**200** with a list. A cache may serve the next one.' },
      { stage: 'Order', happens: 'It sends `POST /orders` with a token and an idempotency key.', response: '**201 Created** with the new order’s address.' },
      { stage: 'A mistake', happens: 'A request arrives with a negative quantity.', response: '**400**: the client must change it before trying again.' },
      { stage: 'Too eager', happens: 'A script sends hundreds of requests a second.', response: '**429**, with a header saying when to try again.' },
      { stage: 'Trouble inside', happens: 'The database is briefly unavailable.', response: '**503**: retry later, waiting longer each time.' },
    ],
    moreTables: [
      {
        title: 'Status codes by family',
        columns: ['Family', 'Meaning', 'Examples'],
        rows: [
          ['2xx', 'Success', '200 OK, 201 Created, 204 No Content'],
          ['3xx', 'Look elsewhere or use your copy', '301 Moved, 304 Not Modified'],
          ['4xx', 'The request is the problem', '400, 401, 403, 404, 429'],
          ['5xx', 'The server is the problem', '500, 502, 503, 504'],
        ],
      },
    ],
  },
};
