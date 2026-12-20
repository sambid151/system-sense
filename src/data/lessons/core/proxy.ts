import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const proxyLesson: RichLesson = {
  everyday: {
    scenario: [
      'Visitors to an office never walk straight to an employee.',
      'A **receptionist** meets them, checks their ID and notes why they came.',
      'Common questions are answered **at the desk** with a leaflet.',
      'Everyone else is sent to the right room, and the room numbers stay private.',
    ],
    mapping: [
      ['A visitor', 'Client', 1],
      ['The receptionist', 'Reverse proxy', 2],
      ['A leaflet at the desk', 'Cached response', 3],
      ['An office room', 'Backend server', 4],
      ['The ID check', 'TLS and access rules', 5],
    ],
    why: 'One front door handles the common chores, so the people behind it can get on with their work.',
    differs: [
      'A receptionist handles one visitor at a time. A proxy handles **thousands of connections** at once.',
      'If the only desk closes, **nobody** gets in, so there are usually at least two.',
      'Handing the wrong leaflet to someone is awkward. Caching one user’s page for another is a **data leak**.',
    ],
  },

  whatIsIt: [
    'A **reverse proxy** receives requests on behalf of your servers.',
    'Clients see one address and never learn which server answered.',
    'It commonly **ends TLS**, routes by path or host, caches and compresses.',
    'A **forward proxy** is the opposite: it acts on behalf of clients.',
  ],

  whyNeed: {
    before: ['Clients connect to each server directly.', 'Every server holds its own certificate and repeats the same rules.'],
    atScale: ['Many services would each need TLS, logging and protection.', 'Moving or replacing a server would mean telling every client.'],
    benefits: ['**One place** for TLS, rules and logs.', 'Backends stay **private** and can change freely.', 'Repeated requests answered **without** touching a backend.'],
  },

  steps: [
    { title: 'The client connects', detail: 'It sends an HTTPS request to the one public address, which belongs to the proxy.' },
    { title: 'Terminate TLS and apply rules', detail: 'The proxy decrypts the request. Anything that breaks a rule is refused here and never reaches a server.' },
    { title: 'Check the cache', detail: 'A public, cacheable response such as an image is returned straight away.' },
    { title: 'Route to a backend', detail: 'Otherwise the path or host name decides where it goes, for example /api to the API server.' },
    { title: 'Return the reply', detail: 'The proxy may compress it and add security headers before sending it back.' },
  ],

  architecture: {
    caption: 'Only the proxy is reachable from outside. Pick a step number to highlight it.',
    height: 560,
    zones: [{ x: 600, y: 20, w: 240, h: 470, label: 'Private network' }],
    nodes: [
      n('client', 90, 260, 'user', 'Client', { sub: 'one address', size: 'sm' }),
      n('proxy', 390, 260, 'shield', 'Reverse proxy', { sub: 'front door', tone: 'primary', size: 'sm' }),
      n('cache', 390, 470, 'zap', 'Proxy cache', { sub: 'public files', size: 'sm' }),
      n('web', 720, 120, 'server', 'Web app', { sub: 'pages', tone: 'accent', size: 'sm' }),
      n('api', 720, 400, 'server', 'API server', { sub: '/api', tone: 'accent', size: 'sm' }),
    ],
    edges: [
      e('client', 'proxy', '1 · HTTPS', { step: 1, flow: true }),
      e('proxy', 'client', '2 · refused', { step: 2, dashed: true, tone: 'danger', bend: 130 }),
      e('proxy', 'cache', '3 · cached?', { step: 3, dashed: true, tone: 'warn' }),
      e('proxy', 'web', '4 · route /', { step: 4, flow: true, tone: 'accent' }),
      e('proxy', 'api', '4 · /api', { step: 4, flow: true, tone: 'accent' }),
      e('proxy', 'client', '5 · reply', { step: 5, dashed: true, tone: 'primary', bend: -130 }),
    ],
  },

  components: [
    { name: 'Listener', role: 'The public address and port.' },
    { name: 'TLS certificate', role: 'Kept in one place and renewed once.' },
    { name: 'Routing rules', role: 'Choose a backend by path, host or header.' },
    { name: 'Cache', role: 'Holds public responses for reuse.' },
    { name: 'Health checks', role: 'Stop sending requests to a dead backend.' },
  ],

  advantages: ['Central TLS, rules and logging.', 'Takes work off the backends.', 'Backends can be moved, split or replaced without clients noticing.'],
  tradeoffPoints: [
    'One **more hop** on every request.',
    'A **single point of failure** unless you run two or more.',
    'A wrong cache rule can show one user **another’s data**.',
    'Backends must be told the real client address, usually through a header they trust only from the proxy.',
  ],
  whenToUse: ['Almost any public web service.', 'Several services behind one domain.', 'Backends that should not be exposed to the internet.'],
  whenNot: ['A tiny internal script with one server and no TLS need.', 'A managed platform already provides this for you.', 'You need per-customer API keys, quotas and billing: that is an API gateway’s job.'],

  comparison: {
    columns: ['Component', 'Main job', 'Sits'],
    rows: [
      ['Reverse proxy', 'Front door for servers', 'Before backends'],
      ['Load balancer', 'Spread requests', 'Before a pool'],
      ['API gateway', 'Manage APIs: auth, limits', 'Before services'],
    ],
  },

  example: { title: 'A blog that grows' },

  takeaways: [
    'A reverse proxy acts for the servers; a forward proxy acts for clients.',
    'It centralises TLS, caching and routing.',
    'Load balancing is one of the jobs it can do.',
    'Never cache private responses as if they were public.',
    'Run more than one.',
  ],

  related: [
    { slug: 'load-balancing', why: 'Spreading across a pool.' },
    { slug: 'api-gateway', why: 'A front door with API features.' },
    { slug: 'tls', why: 'What it usually terminates.' },
    { slug: 'cdns', why: 'Reverse proxies near the user.' },
  ],

  tryThis: [],
  comparisonTitle: 'Look-alikes',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'After adding proxy caching, one user sees another user’s account page. What went wrong?',
      options: ['A private, per-user response was cached and served to others', 'The TLS certificate expired', 'The backend ran out of memory', 'DNS returned the wrong address'],
      answer: 0,
      explanation: 'A cache keyed only on the address cannot tell users apart. Cache public responses only, and mark private ones as not cacheable.',
      feedback: ['Right: the most serious caching mistake.', 'An expired certificate blocks access rather than mixing users.', 'That would cause errors, not someone else’s page.', 'The request reached the right site.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Three services, three certificates', happens: 'A blog, a shop and an API each handle HTTPS themselves.', response: 'Put a reverse proxy in front and **end TLS there**. One certificate store, one set of logs.' },
      { stage: 'The same images over and over', happens: 'Backends spend their time sending logos.', response: 'Cache public files at the proxy. Keep anything tied to a logged-in user **out** of the cache.' },
      { stage: 'A scraper hammers the site', happens: 'Thousands of requests a second from one place.', response: 'Limit or block it at the proxy, before it costs the backends anything.' },
      { stage: 'The shop moves to new servers', happens: 'Its internal addresses change.', response: 'Change one routing rule. Visitors notice nothing.' },
      { stage: 'The proxy itself dies', happens: 'Every site is unreachable, though all backends are healthy.', response: 'Run at least two with a floating address or a managed load balancer in front.' },
    ],
    moreTables: [
      {
        title: 'Reverse proxy or forward proxy?',
        columns: ['Question', 'Reverse proxy', 'Forward proxy'],
        rows: [
          ['Acts on behalf of', 'Servers', 'Clients'],
          ['Who chooses to use it', 'The site owner', 'The user or their company'],
          ['What it hides', 'Which server answered', 'Which client asked'],
          ['Typical use', 'TLS, caching, routing', 'Filtering and logging office traffic'],
        ],
      },
    ],
  },
};
