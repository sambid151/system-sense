import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const dnsLesson: RichLesson = {
  everyday: {
    scenario: [
      'A favourite restaurant **moves** across town.',
      'The **directory office** updates its record at once.',
      'People still use the **printed copy** kept at home.',
      'They switch only when the **next edition** arrives.',
    ],
    mapping: [
      ['Diner', 'Client', 1],
      ['Printed copy at home', 'Resolver cache', 2],
      ['Directory office', 'Authoritative DNS server', 3],
      ['The restaurant moving', 'Failover to another region', 4],
      ['Next edition', 'TTL expiry', 5],
    ],
    why: 'Stored answers make lookups cheap, and also make changes take time to reach everyone.',
    differs: [
      'Copies expire at **different** moments, so users move over gradually.',
      'Some programs and devices keep an answer **longer** than they should.',
      'A directory is edited by hand. Managed DNS can change answers **automatically** from health checks.',
    ],
  },

  whatIsIt: [
    '**DNS** turns a name such as app.example.com into an address.',
    'A **resolver** does the lookup for your device and remembers the answer.',
    'The **authoritative server** owns the records for the name.',
    '**Traffic steering** means answering with different addresses by location or health.',
  ],

  whyNeed: {
    before: ['A name points at one fixed address, at one site.'],
    atScale: ['You run several regions, users are far apart, and any region can fail.'],
    benefits: ['Sends users to a **near** region.', 'Moves them away from a **failed** one.', 'Allows gradual rollouts by weight.'],
  },

  steps: [
    { title: 'Ask for the name', detail: 'The user’s device asks a resolver for the address.' },
    { title: 'Resolver asks the authority', detail: 'Only when it has no unexpired answer. It may first ask root and top-level servers where to go.' },
    { title: 'Health informs DNS', detail: 'Health checks mark failed regions so they are left out of answers.' },
    { title: 'Reply with an address and a TTL', detail: 'The resolver caches it for that many seconds.' },
    { title: 'Connect to the region', detail: 'The device connects straight to the address. DNS is not in the request path.' },
  ],

  architecture: {
    caption: 'The resolver asks the authoritative server, which answers with a healthy region. The traffic itself does not pass through DNS. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('usr', 110, 90, 'user', 'User', { sub: 'opens the app', size: 'sm' }),
      n('res', 440, 90, 'search', 'Resolver', { sub: 'caches answers', tone: 'primary', size: 'sm' }),
      n('auth', 850, 90, 'globe', 'Authoritative DNS', { sub: 'owns records', size: 'sm' }),
      n('hc', 850, 300, 'activity', 'Health check', { sub: 'watches regions', tone: 'warn', size: 'sm' }),
      n('rb', 440, 470, 'server', 'Singapore', { sub: 'healthy', tone: 'accent', size: 'sm' }),
      n('ra', 850, 470, 'server', 'Mumbai', { sub: 'failed', tone: 'danger', size: 'sm' }),
    ],
    edges: [
      e('usr', 'res', '1 · name?', { step: 1, flow: true, bend: 40 }),
      e('res', 'auth', '2 · ask', { step: 2, flow: true, tone: 'primary', bend: 40 }),
      e('hc', 'auth', '3 · status', { step: 3, flow: true, tone: 'warn' }),
      e('hc', 'ra', undefined, { step: 3, dashed: true, tone: 'danger' }),
      e('res', 'usr', '4 · IP + TTL', { step: 4, dashed: true, tone: 'primary', bend: 40 }),
      e('usr', 'rb', '5 · connect', { step: 5, flow: true, tone: 'accent' }),
    ],
  },

  components: [
    { name: 'Resolver', role: 'Looks up names and caches the answers.' },
    { name: 'Authoritative server', role: 'Holds the official records.' },
    { name: 'TTL', role: 'How long an answer may be reused.' },
    { name: 'Health check', role: 'Decides whether a region should be offered.' },
    { name: 'Routing policy', role: 'Chooses an answer by location, weight or health.' },
  ],

  advantages: ['Simple way to steer users worldwide.', 'Clients need no changes.', 'Resolver caching keeps lookups fast and cheap.'],
  tradeoffPoints: ['Changes take effect **slowly**.', 'Control is coarse: per resolver, not per request.', 'Short TTLs raise query load and cost.'],
  whenToUse: ['Moving traffic between regions.', 'Sending users to the nearest site.', 'Shifting a small share of traffic to a new setup.'],
  whenNot: ['Switching must take seconds: use anycast or a load balancer.', 'Spreading requests across servers in one region.'],

  comparison: {
    columns: ['Method', 'Speed to shift', 'Granularity', 'Note'],
    rows: [
      ['DNS', 'Minutes', 'Per resolver', 'Answers are cached'],
      ['Anycast', 'Seconds', 'By network path', 'Needs routing infrastructure'],
      ['Load balancer', 'Seconds', 'Per request or connection', 'Usually within a region'],
    ],
  },

  example: { title: 'A regional outage' },

  takeaways: [
    'Failover takes detection time **plus** the TTL.',
    'A short TTL moves users sooner and costs more queries.',
    'Some clients ignore short TTLs.',
    'DNS chooses where to connect; it does not carry the traffic.',
  ],

  related: [
    { slug: 'load-balancing', why: 'Steering inside a region.' },
    { slug: 'failure-detection', why: 'Deciding a region is down.' },
    { slug: 'failover', why: 'What happens to the data.' },
    { slug: 'cdns', why: 'Edges are reached through DNS or anycast.' },
  ],

  tryThis: ['Fail a region with a long TTL.', 'Shorten the TTL and the check interval.', 'Watch the query load rise.'],
  comparisonTitle: 'Ways to steer traffic',

  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['That is only one health check.', 'That is only the time to detect.', 'Right: about 30 s to detect plus up to 300 s of cached answers.', 'Far longer than these settings need.'] },
    { kind: 'Multiple choice', feedback: ['It is allowed.', 'Right: query cost rises and some clients ignore it anyway.', 'It would speed up failover, not slow it.', 'TTL has no bearing on that.'] },
    { kind: 'Multiple choice', feedback: ['A longer TTL slows changes down.', 'Right: the address stays the same and network routing changes.', 'That answer is still cached.', 'It signs records; it does not move users.'] },
  ],

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'DNS has pointed users at the standby region, but the database there is hours behind. What is the lesson?',
      options: ['Lower the TTL further', 'Moving traffic is only useful if the data there is ready', 'Use two DNS providers', 'Stop using health checks'],
      answer: 1,
      explanation: 'DNS moves users, not data. The standby region needs replicated data before it can serve them.',
      feedback: ['Users would reach stale data sooner.', 'Right: plan data replication with traffic steering.', 'That helps if DNS itself fails, not with old data.', 'Then nobody would be moved off a dead region.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Normal day', happens: 'Indian users get the Mumbai address, with a TTL of 60 s.', response: 'Resolvers answer most lookups from their caches.' },
      { stage: 'Mumbai fails', happens: 'The region stops answering.', response: 'Three health checks in a row fail, about **30 s** later.' },
      { stage: 'Answer changes', happens: 'DNS starts returning the Singapore address.', response: 'New lookups get it at once. Cached answers still point at Mumbai.' },
      { stage: 'Users drift over', happens: 'Cached answers expire one by one.', response: 'Within roughly another minute most users have moved.' },
      { stage: 'Stragglers', happens: 'Some old programs keep the address far longer.', response: 'Do not rely on DNS alone where seconds matter.' },
    ],
    moreTables: [
      {
        title: 'Choosing a TTL',
        columns: ['TTL', 'Change reaches users', 'Query load'],
        rows: [
          ['5 s', 'Very fast, if honoured', 'Very high'],
          ['60 s', 'About a minute', 'Moderate'],
          ['1 hour', 'Up to an hour', 'Low'],
        ],
      },
    ],
    simNote: 'Real resolvers differ in how strictly they honour TTLs, and browsers and runtimes add their own caches. The lab assumes a simple, even spread.',
  },
};
