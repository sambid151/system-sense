import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const statelessLesson: RichLesson = {
  everyday: {
    scenario: [
      'At a bank, **any counter** can serve you.',
      'Your account is in a **shared system**, not in one clerk’s memory.',
      'You show your card each time, so whoever you meet knows who you are.',
      'If a clerk goes home, you simply go to the next counter.',
    ],
    mapping: [
      ['A customer with a card', 'Request with a token', 1],
      ['Any counter clerk', 'Any server', 2],
      ['The shared records', 'External store', 3],
      ['A clerk going home', 'Server removed', 4],
      ['Something kept in a clerk’s head', 'In-memory session', 5],
    ],
    why: 'If nothing lives only inside one worker, the workers are interchangeable.',
    differs: [
      'Looking things up in the shared system adds a **network call** to every request.',
      'The shared store is now critical, so it must be **replicated** itself.',
      'A token the customer carries can hold information, but it is **hard to take back**.',
    ],
  },

  whatIsIt: [
    'A **stateless** service keeps no client data between requests.',
    'Each request carries, or points to, everything needed to handle it.',
    'State still exists: it lives in a **database, cache or the client’s token**.',
    'Because servers are identical, a load balancer may choose any of them.',
  ],

  whyNeed: {
    before: ['A user’s session sits in one server’s memory.', 'They must keep returning to that server.'],
    atScale: ['Servers are added, removed and redeployed all the time.', 'Each restart would log out everyone on that machine.'],
    benefits: ['Scale out by simply **adding servers**.', 'Deploy without logging users out.', 'A crashed server loses nothing important.'],
  },

  steps: [
    { title: 'The client sends its identity', detail: 'A session ID or a signed token travels with every request.' },
    { title: 'The balancer picks any server', detail: 'It needs no memory of where this client went before.' },
    { title: 'The server loads the state', detail: 'It reads the session or cart from the shared store.' },
    { title: 'It replies and forgets', detail: 'Nothing important stays in the process.' },
    { title: 'The next request goes elsewhere', detail: 'Another server reads the same store and behaves the same way. Server 3 can be removed without anyone noticing.' },
  ],

  architecture: {
    caption: 'Every server reads the same store, so none of them is special. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('client', 90, 280, 'user', 'Client', { sub: 'sends token', size: 'sm' }),
      n('lb', 350, 280, 'scale', 'Load balancer', { sub: 'picks any', tone: 'primary', size: 'sm' }),
      n('s1', 620, 80, 'server', 'Server 1', { sub: 'keeps nothing', tone: 'accent', size: 'sm' }),
      n('s2', 620, 280, 'server', 'Server 2', { sub: 'keeps nothing', tone: 'accent', size: 'sm' }),
      n('s3', 620, 480, 'server', 'Server 3', { sub: 'being removed', tone: 'muted', size: 'sm' }),
      n('store', 900, 280, 'database', 'Session store', { sub: 'shared', size: 'sm' }),
    ],
    edges: [
      e('client', 'lb', '1 · token', { step: 1, flow: true }),
      e('lb', 's1', '2 · pick', { step: 2, flow: true, tone: 'accent' }),
      e('s1', 'store', '3 · load', { step: 3, flow: true, tone: 'primary' }),
      e('s1', 'lb', undefined, { step: 4, dashed: true, tone: 'primary', bend: -60 }),
      e('lb', 'client', '4 · reply', { step: 4, dashed: true, tone: 'primary', bend: 100 }),
      e('lb', 's2', '5 · next', { step: 5, flow: true, tone: 'accent' }),
      e('s2', 'store', '5 · same', { step: 5, dashed: true, tone: 'primary' }),
    ],
  },

  components: [
    { name: 'Token or session ID', role: 'Says who the request is from.' },
    { name: 'Session store', role: 'Shared, replicated storage such as Redis.' },
    { name: 'Object storage', role: 'Holds uploads that would otherwise sit on local disk.' },
    { name: 'Load balancer', role: 'Sends each request to any healthy server.' },
    { name: 'Signing key', role: 'Lets servers trust a token without looking it up.' },
  ],

  advantages: ['Servers can be added and removed freely.', 'Rolling deploys without logging anyone out.', 'Load spreads evenly, with no sticky routing.'],
  tradeoffPoints: [
    'An extra **lookup** on many requests.',
    'The shared store can become the **bottleneck** or point of failure.',
    'Signed tokens are **hard to revoke** before they expire.',
    'Moving existing in-memory state out takes work.',
  ],
  whenToUse: ['Web and API servers behind a load balancer.', 'Anything that autoscales.', 'Services deployed several times a day.'],
  whenNot: ['Live game or collaboration servers that must hold state in memory.', 'A single small server where simplicity matters more.', 'A cache you can safely lose is not “state” in this sense: keep it local.'],

  comparison: {
    columns: ['Where the session lives', 'Survives a server restart?', 'Can be revoked at once?', 'Cost'],
    rows: [
      ['Server memory', 'No', 'Yes', 'Needs sticky routing'],
      ['Shared store', 'Yes', 'Yes', 'A lookup per request'],
      ['Signed token', 'Yes', 'No, only at expiry', 'Larger requests, no lookup'],
    ],
  },

  example: { title: 'A shopping site during a deploy' },

  takeaways: [
    'Keep client data out of server memory.',
    'Stateless does not mean there is no state: it moved.',
    'A shared store works and can revoke; a signed token avoids lookups but cannot.',
    'Sticky sessions are a workaround with uneven load.',
    'Make the shared store redundant.',
  ],

  related: [
    { slug: 'load-balancing', why: 'Free to choose any server.' },
    { slug: 'autoscaling', why: 'Servers become disposable.' },
    { slug: 'caching', why: 'A common home for sessions.' },
    { slug: 'failover', why: 'Stateful services need more care.' },
  ],

  tryThis: ['With **server memory**, watch who is logged out even before anything changes.', 'Try **sticky sessions**, then remove and add a server.', 'With a **signed token**, try to revoke the stolen session.'],
  comparisonTitle: 'Where to keep sessions',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'Sessions are signed tokens valid for a day. A user’s laptop is stolen. What is the problem?',
      options: ['The token keeps working until it expires, unless servers also check a revocation list', 'Tokens cannot be sent over HTTPS', 'The load balancer must be restarted', 'The user’s data is deleted'],
      answer: 0,
      explanation: 'Servers trust the signature without asking anyone. To cut a session short you need a lookup: a deny list, or a short lifetime with refresh.',
      feedback: ['Right: that is the price of not looking anything up.', 'They normally travel over HTTPS.', 'The balancer holds no sessions.', 'Nothing is deleted.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'One server', happens: 'A new shop keeps carts in the server’s memory.', response: 'It is simple and fast, and fine while there is exactly one server.' },
      { stage: 'A second server', happens: 'Requests alternate, and carts **vanish** on every other click.', response: 'Sticky sessions hide it for now, but load becomes uneven.' },
      { stage: 'A deploy', happens: 'Each server restarts in turn.', response: 'Everyone pinned to a restarting server is **logged out**.' },
      { stage: 'Move the state out', happens: 'Sessions go to a shared, replicated store.', response: 'Any server serves anyone, deploys are invisible, and a session can be deleted at once.' },
      { stage: 'The store becomes busy', happens: 'Every request reads it.', response: 'Scale or partition it, or use short-lived signed tokens for the common case and accept slower revocation.' },
    ],
    moreTables: [],
    simNote: '60 users and three servers, with everyone making a request after each change. It counts who is logged out, not speed or cost.',
  },
};
