import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const failoverLesson: RichLesson = {
  everyday: {
    scenario: [
      'A play has a **lead actor** and an understudy who has learned the same lines.',
      'When the lead falls ill, the director first **checks** that they really cannot go on.',
      'The understudy steps in, and the audience sees the show continue.',
      'The one thing that must never happen is **both** of them playing the part at once.',
    ],
    mapping: [
      ['The lead actor', 'Primary', 1],
      ['The director', 'Failover controller', 2],
      ['The understudy', 'Standby', 3],
      ['Learned lines', 'Replicated data', 4],
      ['Both on stage', 'Split brain', 5],
    ],
    why: 'A spare only helps if someone correctly decides when to use it, and only one plays the part at a time.',
    differs: [
      'A director can see the actor. A controller only sees **missed messages**, so a slow node looks dead.',
      'The understudy knows every line. A standby may be **behind** and miss the latest writes.',
      'The old primary may **wake up** and carry on writing unless it is fenced off.',
    ],
  },

  whatIsIt: [
    '**Failover** moves work from a failed component to a standby.',
    '**Active-passive** keeps the standby idle; **active-active** has all nodes serving.',
    'It needs three things: **detection**, **promotion** and **redirection** of clients.',
    '**Fencing** makes sure the old primary can no longer write.',
  ],

  whyNeed: {
    before: ['Restoring a database from backup takes hours.', 'Someone has to be awake to do it.'],
    atScale: ['With many machines, something is always failing.', 'Every minute of downtime costs users and money.'],
    benefits: ['Outages measured in **seconds**, not hours.', 'Planned maintenance without downtime.', 'Survival of a whole zone with a standby elsewhere.'],
  },

  steps: [
    { title: 'Serve from the primary', detail: 'Clients use one address that points at the primary, which copies its changes to the standby.' },
    { title: 'Watch its health', detail: 'The controller checks it regularly.' },
    { title: 'Decide it has failed', detail: 'Only after several checks in a row fail, so a brief blip does not cause a switch.' },
    { title: 'Fence the old primary', detail: 'Block it first: cut its storage access, revoke its lease or power it off.' },
    { title: 'Promote the standby', detail: 'It becomes the primary and starts accepting writes.' },
    { title: 'Redirect clients', detail: 'Move the address, for example a virtual IP or DNS name. Clients reconnect.' },
  ],

  architecture: {
    caption: 'The order matters: fence the old primary before promoting the standby. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('clients', 90, 330, 'users', 'Clients', { sub: 'one address', size: 'sm' }),
      n('ctl', 400, 90, 'activity', 'Controller', { sub: 'health checks', tone: 'primary', size: 'sm' }),
      n('p', 720, 250, 'server', 'Primary', { sub: 'failed', tone: 'danger', size: 'sm' }),
      n('s', 720, 470, 'server', 'Standby', { sub: 'replica', tone: 'accent', size: 'sm' }),
    ],
    edges: [
      e('clients', 'p', '1 · requests', { step: 1, flow: true }),
      e('p', 's', '1 · copy', { step: 1, flow: true, tone: 'accent' }),
      e('ctl', 'p', '2 · check', { step: 2, dashed: true, tone: 'primary', bend: -70 }),
      e('ctl', 'p', '3 · no reply ✗', { step: 3, dashed: true, tone: 'danger', bend: 70 }),
      e('ctl', 'p', '4 · fence', { step: 4, tone: 'warn', bend: -220 }),
      e('ctl', 's', '5 · promote', { step: 5, tone: 'accent' }),
      e('clients', 's', '6 · reconnect', { step: 6, flow: true, tone: 'accent' }),
    ],
  },

  components: [
    { name: 'Health check', role: 'Detects that the primary is not answering.' },
    { name: 'Failover controller', role: 'Decides, fences and promotes. It must itself be redundant.' },
    { name: 'Replication', role: 'Keeps the standby’s data close to the primary’s.' },
    { name: 'Fencing', role: 'Stops the old primary writing.' },
    { name: 'Virtual IP or DNS name', role: 'Lets clients follow the new primary.' },
  ],

  advantages: ['Much shorter outages.', 'Makes maintenance routine.', 'Automatic, so it works at 3 a.m.'],
  tradeoffPoints: [
    'A standby **costs money** while idle.',
    'Too sensitive detection causes **needless failovers**.',
    'Asynchronous replication can **lose the latest writes**.',
    'Without fencing you risk **split brain**.',
    'Untested failover often fails when needed.',
  ],
  whenToUse: ['Databases, brokers and other single-writer services.', 'Anything users notice within minutes of it stopping.', 'Regions that must survive a data centre loss.'],
  whenNot: ['Stateless servers: put several behind a load balancer instead.', 'A system where an hour’s outage is acceptable and simpler is better.', 'Automatic failover you have never rehearsed: fix that first.'],

  comparison: {
    columns: ['Style', 'Takeover', 'Cost', 'Watch out for'],
    rows: [
      ['Cold standby', 'Minutes to hours', 'Low', 'Data since the last backup is lost'],
      ['Warm standby', 'Seconds to minutes', 'Medium', 'Replication lag'],
      ['Hot standby', 'Seconds', 'High', 'False failovers'],
      ['Active-active', 'No switch needed', 'High', 'Conflicting writes, spare capacity'],
    ],
  },

  example: { title: 'A database outage' },

  takeaways: [
    'Detect carefully: a slow node is not a dead node.',
    'Fence first, then promote.',
    'Know how much data an asynchronous standby can lose.',
    'Clients must be able to reconnect to the new primary.',
    'Rehearse it.',
  ],

  related: [
    { slug: 'failure-detection', why: 'How “it is down” is decided.' },
    { slug: 'leases-and-fencing', why: 'Stopping the old primary.' },
    { slug: 'replication-lag', why: 'What the standby may be missing.' },
    { slug: 'raft', why: 'Electing a replacement safely.' },
  ],

  tryThis: ['Set failed checks to **1** and watch the 2 second blip trigger a failover.', 'Turn **fencing off** and count writes on the old primary.', 'Switch between **asynchronous** and **synchronous** and compare writes lost.'],
  comparisonTitle: 'Comparing standby styles',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'The old primary was only frozen by a long pause and wakes after the standby was promoted. What prevents it from corrupting data?',
      options: ['Fencing: it has lost the right to write before the standby was promoted', 'A faster health check', 'A second standby', 'A shorter DNS TTL alone'],
      answer: 0,
      explanation: 'A paused node does not know time has passed. Something outside it must refuse its writes, for example a fencing token or revoked storage access.',
      feedback: ['Right: the protection cannot rely on the old node behaving.', 'Detecting sooner does not stop a node that wakes later.', 'More copies do not block the old writer.', 'Some clients may still hold the old address.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'A normal day', happens: 'A shop’s database has a primary in one zone and a standby in another.', response: 'The standby applies the primary’s log, usually a fraction of a second behind.' },
      { stage: 'A short network blip', happens: 'Two health checks fail, then all is well.', response: 'Require **three or more** failures before acting, so nothing happens.' },
      { stage: 'The primary is cut off', happens: 'Checks keep failing, though the machine may still be running.', response: 'Fence it, promote the standby and move the address. Writes pause for some seconds.' },
      { stage: 'Count the loss', happens: 'The last writes had not reached the standby.', response: 'With asynchronous replication they are **lost or need manual recovery**. Synchronous replication avoids that, at the cost of slower writes.' },
      { stage: 'The old primary returns', happens: 'It has writes the new primary never saw.', response: 'Do not let it lead again. Rebuild it as a standby and review the stray writes.' },
    ],
    moreTables: [],
    simNote: 'One standby, one scripted blip and one failure. Promotion always takes 2 seconds, and clients reconnect instantly.',
  },
};
