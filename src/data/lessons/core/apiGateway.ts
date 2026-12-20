import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const apiGatewayLesson: RichLesson = {
  everyday: {
    scenario: [
      'Every visitor to a mall passes one **security desk**.',
      'The desk **checks passes** and **limits** how often people enter.',
      'It **points** each visitor to the right shop.',
      'Shops no longer check passes themselves.',
    ],
    mapping: [
      ['Visitor', 'API client', 1],
      ['Security desk', 'API gateway', 2],
      ['Pass check', 'Authentication', 3],
      ['Entry limit', 'Rate limit', 4],
      ['Shops', 'Services', 5],
    ],
    why: 'Shared chores are done once, at the door.',
    differs: [
      'A desk only checks and points. A gateway can also **rewrite** requests and **combine** replies.',
      'A shop still needs its own rules: the gateway cannot know whether **this** user may see **that** order.',
      'One desk can be a queue. Gateways run as **several copies**.',
    ],
  },

  whatIsIt: [
    'An **API gateway** is one entry point in front of many services.',
    'It handles **cross-cutting** work: sign-in checks, rate limits, routing and logging.',
    'It can **translate** or combine calls for a particular client.',
    'Business rules stay in the services.',
  ],

  whyNeed: {
    before: ['Clients call each service directly and must know where each one is.'],
    atScale: ['Ten services repeat the same checks, each a little differently.'],
    benefits: ['**One address** for clients.', '**Consistent** security and limits.', 'Services can be split or moved without changing clients.'],
  },

  steps: [
    { title: 'Call the API', detail: 'The client uses one hostname for everything.' },
    { title: 'Authenticate', detail: 'The gateway checks the token or key and rejects bad ones with 401.' },
    { title: 'Apply limits', detail: 'Count this client’s calls and reject the excess with 429.' },
    { title: 'Route', detail: 'Send the request to the right service, with the verified identity attached.' },
    { title: 'Return the response', detail: 'Possibly reshaped, or combined from several services.' },
  ],

  architecture: {
    caption: 'The gateway verifies and limits each call, then routes it to a service. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('cl', 90, 280, 'user', 'Client', { sub: 'mobile, web', size: 'sm' }),
      n('gw', 410, 280, 'shield', 'API gateway', { sub: 'entry point', tone: 'primary', size: 'sm' }),
      n('auth', 250, 90, 'key', 'Token check', { sub: 'verify identity', tone: 'accent', size: 'sm' }),
      n('lim', 570, 90, 'gauge', 'Limiter', { sub: 'per client', tone: 'warn', size: 'sm' }),
      n('ord', 850, 90, 'server', 'Orders', { sub: 'service', size: 'sm' }),
      n('usr', 850, 280, 'server', 'Users', { sub: 'service', size: 'sm' }),
      n('sea', 850, 470, 'server', 'Search', { sub: 'service', size: 'sm' }),
    ],
    edges: [
      e('cl', 'gw', '1 · call', { step: 1, flow: true, bend: 45 }),
      e('gw', 'auth', '2 · verify', { step: 2, flow: true, tone: 'accent' }),
      e('gw', 'lim', '3 · count', { step: 3, flow: true, tone: 'warn' }),
      e('gw', 'ord', '4 · route', { step: 4, flow: true, tone: 'primary', bend: 60 }),
      e('gw', 'usr', undefined, { step: 4, flow: true, tone: 'primary' }),
      e('gw', 'sea', undefined, { step: 4, flow: true, tone: 'primary' }),
      e('gw', 'cl', '5 · reply', { step: 5, dashed: true, tone: 'primary', bend: 45 }),
    ],
  },

  components: [
    { name: 'Routes', role: 'Which path goes to which service.' },
    { name: 'Authentication', role: 'Checks tokens or keys once.' },
    { name: 'Rate limits and quotas', role: 'Caps each client’s use.' },
    { name: 'Transformation and aggregation', role: 'Reshapes or combines replies.' },
    { name: 'Logs and metrics', role: 'One view of all incoming traffic.' },
  ],

  advantages: ['Central security and limits.', 'Clients are shielded from internal changes.', 'One place to observe traffic.'],
  tradeoffPoints: ['An extra network hop.', 'A **single point of failure** unless run redundantly.', 'It can grow into a place full of business logic.', 'A bad configuration change affects every API.'],
  whenToUse: ['Several services with outside clients.', 'Public APIs that need keys and quotas.'],
  whenNot: ['One small service: a load balancer is enough.', 'Calls between internal services do not all need to pass through it.'],

  comparison: {
    columns: ['Component', 'Main job', 'Knows about APIs?'],
    rows: [
      ['Load balancer', 'Spread traffic over copies', 'Little'],
      ['Reverse proxy', 'TLS, caching, routing', 'Some'],
      ['API gateway', 'Keys, quotas, auth, shaping', 'Yes'],
    ],
  },

  example: { title: 'A shopping app’s front door' },

  takeaways: [
    'One front door for APIs.',
    'Put shared concerns there, not business rules.',
    'Services still check what each user is allowed to do.',
    'Run it in several copies.',
  ],

  related: [
    { slug: 'reverse-proxy', why: 'The simpler relative.' },
    { slug: 'rate-limiting', why: 'A main gateway job.' },
    { slug: 'load-balancing', why: 'Sits behind and in front of it.' },
    { slug: 'tls', why: 'Often ends here.' },
  ],

  tryThis: [],
  comparisonTitle: 'Front doors',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'The gateway has confirmed the user’s token. The request asks for order 42. Who should check that the order is theirs?',
      options: ['Nobody: the token was valid', 'The Orders service', 'The client app', 'The load balancer'],
      answer: 1,
      explanation: 'A valid token says who the caller is, not what they may see. Only the service knows who owns order 42.',
      feedback: ['Then any signed-in user could read any order.', 'Right: it owns the data and the rule.', 'Clients can be altered and cannot be trusted.', 'It knows nothing about orders.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Before', happens: 'The app talks to six services, each with its own address and sign-in check.', response: 'One service forgets to check expiry: a security hole.' },
      { stage: 'One front door', happens: 'A gateway is placed in front.', response: 'Tokens are checked in one place and clients use one address.' },
      { stage: 'A greedy client', happens: 'A buggy app version calls search in a loop.', response: 'The gateway returns **429** to that client; others are unaffected.' },
      { stage: 'A split', happens: 'Orders is divided into Orders and Returns.', response: 'Only the routing rules change. Clients keep working.' },
      { stage: 'The risk', happens: 'A bad gateway rule is deployed.', response: 'Every API suffers, so roll out changes gradually and keep a fast rollback.' },
    ],
    moreTables: [
      {
        title: 'What belongs where',
        columns: ['Concern', 'Gateway', 'Service'],
        rows: [
          ['Is the token valid?', 'Yes', 'May re-check'],
          ['Too many calls?', 'Yes', 'Protects itself too'],
          ['May this user see this item?', 'No', 'Yes'],
          ['Price and tax rules', 'No', 'Yes'],
        ],
      },
    ],
  },
};
