import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const verticalLesson: RichLesson = {
  everyday: {
    scenario: [
      'A tea stall has a **queue** that keeps getting longer.',
      'The owner can hire a **stronger helper** with a bigger kettle, and change nothing else.',
      'Or open **several stalls** side by side, and have someone point people to a free one.',
      'Kettles only come so big. Stalls can keep being added.',
    ],
    mapping: [
      ['Customers', 'Requests', 1],
      ['The owner deciding', 'Capacity plan', 2],
      ['A stronger helper', 'Bigger server (scale up)', 3],
      ['More stalls', 'More servers (scale out)', 4],
      ['The biggest kettle made', 'Hardware limit', 5],
    ],
    why: 'Both serve more customers, but one runs out and the other needs organising.',
    differs: [
      'A helper can be swapped between two customers. Upgrading a server usually means a **restart**.',
      'Stalls serve customers who are independent. Servers only help if the **work can be split**.',
      'A bigger machine does not give proportionally more: software may not use every core.',
    ],
  },

  whatIsIt: [
    '**Vertical scaling** (scale up) gives one machine more CPU, memory or disk.',
    '**Horizontal scaling** (scale out) adds more machines that share the work.',
    'Scaling out needs something to **spread requests**, usually a load balancer.',
    'Most systems do both: bigger databases, more web servers.',
  ],

  whyNeed: {
    before: ['One server does everything.', 'When it is full, requests queue and time out.'],
    atScale: ['The largest machine on sale is still finite, and costs far more per unit of work.', 'A single machine is a single point of failure.'],
    benefits: ['**Scale up**: more capacity today with no redesign.', '**Scale out**: room to keep growing.', '**Scale out**: the service survives losing a machine.'],
  },

  steps: [
    { title: 'Traffic grows', detail: 'One small server nears its limit and latency rises.' },
    { title: 'Scale up', detail: 'Move to a bigger machine. No code change, but it usually needs a restart, and there is a largest size.' },
    { title: 'Scale out', detail: 'Run several machines and put a load balancer in front to spread requests.' },
    { title: 'Move shared state out', detail: 'Sessions and files go to a shared store, so any server can serve anyone.' },
    { title: 'A machine fails', detail: 'When scaled out, the others carry on. One big server would take the whole service with it.' },
  ],

  architecture: {
    caption: 'Two separate options, one above the other. Pick a step number to highlight it.',
    height: 640,
    zones: [
      { x: 10, y: 15, w: 750, h: 200, label: 'Scale up: a bigger machine' },
      { x: 10, y: 232, w: 980, h: 395, label: 'Scale out: more machines' },
    ],
    nodes: [
      n('c1', 90, 125, 'users', 'Clients', { sub: 'growing', size: 'sm' }),
      n('small', 350, 125, 'server', 'Small server', { sub: 'nearly full', tone: 'warn', size: 'sm' }),
      n('big', 620, 125, 'cpu', 'Big server', { sub: 'one machine', tone: 'primary', size: 'sm' }),
      n('c2', 90, 430, 'users', 'Clients', { sub: 'growing', size: 'sm' }),
      n('lb', 350, 430, 'scale', 'Load balancer', { sub: 'spreads work', tone: 'primary', size: 'sm' }),
      n('s1', 620, 310, 'server', 'Server 1', { sub: 'ordinary', tone: 'accent', size: 'sm' }),
      n('s2', 620, 430, 'server', 'Server 2', { sub: 'ordinary', tone: 'accent', size: 'sm' }),
      n('s3', 620, 550, 'server', 'Server 3', { sub: 'may fail', tone: 'accent', size: 'sm' }),
      n('store', 900, 430, 'database', 'Shared store', { sub: 'sessions', size: 'sm' }),
    ],
    edges: [
      e('c1', 'small', '1 · load', { step: 1, flow: true }),
      e('small', 'big', '2 · resize', { step: 2, dashed: true, tone: 'primary' }),
      e('c2', 'lb', undefined, { step: 3, flow: true }),
      e('lb', 's1', undefined, { step: 3, flow: true, tone: 'accent' }),
      e('lb', 's2', '3 · spread', { step: 3, flow: true, tone: 'accent' }),
      e('lb', 's3', undefined, { step: 3, flow: true, tone: 'accent' }),
      e('s1', 'store', undefined, { step: 4, dashed: true, tone: 'primary' }),
      e('s2', 'store', '4 · state', { step: 4, dashed: true, tone: 'primary' }),
      e('s3', 'store', undefined, { step: 4, dashed: true, tone: 'primary' }),
      e('lb', 's3', '5 · ✗ down', { step: 5, dashed: true, tone: 'danger', bend: 90 }),
    ],
  },

  components: [
    { name: 'Instance size', role: 'How much CPU and memory one machine has.' },
    { name: 'Load balancer', role: 'Spreads requests across the machines.' },
    { name: 'Shared store', role: 'Holds state so servers stay interchangeable.' },
    { name: 'Health check', role: 'Takes a failed server out of rotation.' },
    { name: 'Replicas and shards', role: 'How databases scale out, which takes more work.' },
  ],

  advantages: ['Scale up: simple, with no code changes.', 'Scale out: no single ceiling.', 'Scale out: survives machine failures and allows rolling deploys.'],
  tradeoffPoints: [
    'Scale up has a **hard ceiling** and usually needs a restart.',
    'One big server is a **single point of failure**.',
    'Scale out needs **stateless** services or partitioned data.',
    'More machines mean more to deploy, monitor and debug.',
  ],
  whenToUse: ['Scale up first for a primary database or a small system.', 'Scale out for stateless web and API servers.', 'Scale out when you need to survive a machine failing.'],
  whenNot: ['Do not split work before one machine is actually short.', 'Do not keep scaling up once price per unit of capacity climbs steeply.', 'Do not scale servers when the database is the bottleneck.'],

  comparison: {
    columns: ['Approach', 'Strength', 'Weakness'],
    rows: [
      ['Vertical', 'Simple, no code change', 'Hard ceiling, one machine'],
      ['Horizontal', 'Grows far, redundant', 'Needs balancing and stateless design'],
      ['Both', 'Balanced cost', 'More to plan'],
    ],
  },

  example: { title: 'A growing shop' },

  takeaways: [
    'Up means bigger, out means more.',
    'Up has a ceiling and one point of failure.',
    'Out needs a way to share work and somewhere to put state.',
    'Use the simpler one until it stops working.',
    'Different parts of one system scale differently.',
  ],

  related: [
    { slug: 'load-balancing', why: 'What scaling out needs.' },
    { slug: 'stateless-services', why: 'What makes servers interchangeable.' },
    { slug: 'autoscaling', why: 'Scaling out automatically.' },
    { slug: 'partitioning', why: 'Scaling data out.' },
  ],

  tryThis: [],
  comparisonTitle: 'Up or out',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'Each server handles 1,000 requests per second and traffic is 3,000. You want to survive one server failing. How many servers is the minimum?',
      options: ['3', '4', '6', '1 very large one'],
      answer: 1,
      explanation: 'Three carry the load and a fourth covers a failure. In practice you add more so they are not running flat out.',
      feedback: ['With three, one failure leaves 2,000 of capacity for 3,000 of traffic.', 'Right: three to carry the load, one to lose.', 'Comfortable, but more than the minimum.', 'One machine cannot survive its own failure.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'The first server', happens: 'A shop runs on one server that can handle about **500 requests a second**, and gets 200.', response: 'Nothing to do. One machine is the simplest thing that works.' },
      { stage: 'Traffic reaches 450', happens: 'The server is 90% busy and pages slow down.', response: '**Scale up** to a machine about twice the size, so roughly 1,000 a second. A short restart, no code change.' },
      { stage: 'Traffic reaches 3,000', happens: 'Ever bigger machines get expensive, and it is still one machine.', response: '**Scale out** to five servers of 1,000 each, about 60% busy, behind a load balancer. Move sessions to a shared store first.' },
      { stage: 'One server crashes', happens: 'Four remain.', response: 'Each takes 750 a second. Shoppers notice little.' },
      { stage: 'The database is next', happens: 'All five servers lean on one database.', response: 'Scale it **up** first, then add read replicas, and partition only when writes demand it.' },
    ],
    moreTables: [
      {
        title: 'How different parts usually scale',
        columns: ['Part', 'First move', 'Later'],
        rows: [
          ['Stateless web server', 'Out', 'Autoscale'],
          ['Primary database', 'Up', 'Read replicas, then partitions'],
          ['Cache', 'Up', 'Out, with consistent hashing'],
          ['Queue workers', 'Out', 'Up to the number of partitions'],
        ],
      },
    ],
  },
};
