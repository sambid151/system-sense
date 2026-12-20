import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const failureDetectionLesson: RichLesson = {
  everyday: {
    scenario: [
      'A friend on a trek promises to text **every hour**.',
      'You decide how long to wait before **worrying**.',
      'A valley with no signal delays a text although they are **fine**.',
      'Wait too long, and a real accident gets help **late**.',
    ],
    mapping: [
      ['A friend on the trek', 'Node being watched', 1],
      ['You watching the clock', 'Failure detector', 2],
      ['Calling rescue', 'Failover', 3],
      ['A valley with no signal', 'Network delay or process pause', 4],
      ['Rescue called for nothing', 'False positive', 5],
    ],
    why: 'Silence is the only evidence you have, and silence has many causes.',
    differs: [
      'Machines can report every few hundred milliseconds rather than hourly.',
      'A node can be **half alive**: slow, or reachable by some machines only.',
      'A friend thought lost does no harm on returning. A node may return and **carry on writing**.',
    ],
  },

  whatIsIt: [
    '**Failure detection** decides whether another node has stopped working.',
    'Nodes send **heartbeats**, or are probed, at a regular interval.',
    'Silence longer than a **timeout** raises suspicion.',
    'It is always a **guess**: a dead node and a slow one look alike from outside.',
  ],

  whyNeed: {
    before: ['Requests keep going to a machine that has died.', 'A person has to notice and act.'],
    atScale: ['With hundreds of machines, something is always failing or pausing.', 'Leaders, data and traffic must move automatically.'],
    benefits: ['Dead nodes are removed **automatically**.', 'Recovery can start in **seconds**.', 'Traffic stops going where it cannot be served.'],
  },

  steps: [
    { title: 'Send heartbeats', detail: 'The node reports in at a fixed interval.' },
    { title: 'Notice silence', detail: 'No heartbeat has arrived for longer than the timeout.' },
    { title: 'Ask others', detail: 'Before blaming the node, ask peers to probe it. The fault may be on your own link.' },
    { title: 'Declare it dead and act', detail: 'Move its work elsewhere and record that it is out.' },
    { title: 'Keep the old node out', detail: 'If it comes back, fence it off and make it rejoin as a newcomer.' },
  ],

  architecture: {
    caption: 'One node watched by a detector that can ask peers for a second opinion. Pick a step number to highlight it.',
    height: 520,
    nodes: [
      n('node', 90, 300, 'server', 'Node', { sub: 'sends heartbeats', size: 'sm' }),
      n('det', 420, 300, 'activity', 'Detector', { sub: 'tracks silence', tone: 'primary', size: 'sm' }),
      n('peers', 420, 80, 'users', 'Peers', { sub: 'second opinion', size: 'sm' }),
      n('fo', 780, 300, 'refresh', 'Failover', { sub: 'moves the work', tone: 'accent', size: 'sm' }),
    ],
    edges: [
      e('node', 'det', '1 · heartbeat', { step: 1, flow: true }),
      e('node', 'det', '2 · silence ✗', { step: 2, dashed: true, tone: 'danger', bend: 110 }),
      e('det', 'peers', '3 · ask peers', { step: 3, flow: true, tone: 'primary' }),
      e('peers', 'node', '3 · probe', { step: 3, dashed: true, tone: 'primary' }),
      e('det', 'fo', '4 · declare dead', { step: 4, flow: true, tone: 'accent' }),
      e('fo', 'node', '5 · fence', { step: 5, dashed: true, tone: 'warn', bend: -280 }),
    ],
  },

  components: [
    { name: 'Heartbeat', role: 'A small periodic “I am alive” message.' },
    { name: 'Timeout', role: 'How much silence is tolerated.' },
    { name: 'Indirect probe', role: 'Asking another machine to try to reach the node.' },
    { name: 'Membership list', role: 'The agreed set of live nodes.' },
    { name: 'Fencing', role: 'Stops a node declared dead from acting.' },
  ],

  advantages: ['Recovery without a human.', 'Simple to build and tune.', 'Indirect probes cut false alarms.'],
  tradeoffPoints: [
    'A short timeout causes **false alarms**.',
    'A long timeout **delays recovery**.',
    'Heartbeats add traffic, more so with many nodes.',
    'It **cannot** tell slow from dead.',
    'A wrong verdict can leave **two nodes** doing one job.',
  ],
  whenToUse: ['Clusters that must replace failed members.', 'Load balancers removing dead servers.', 'Leader-based systems that need a new leader.'],
  whenNot: ['To guarantee a single writer on its own: add **fencing**.', 'Where restarting a healthy but busy node would make an overload worse.', 'When a person can decide in the time you have.'],

  comparison: {
    columns: ['Detector', 'Decides by', 'Strength', 'Weakness'],
    rows: [
      ['Fixed timeout', 'Silence longer than T', 'Simple', 'Wrong when network conditions change'],
      ['Phi accrual', 'How unusual the gap is', 'Adapts', 'Needs history'],
      ['SWIM gossip', 'Direct and indirect probes', 'Fewer false alarms, scales well', 'More moving parts'],
    ],
  },

  example: { title: 'A cluster node goes quiet' },

  takeaways: [
    'You only ever know that a node is silent.',
    'The timeout must exceed the interval plus normal delay.',
    'False alarms have real costs.',
    'Get a second opinion where you can.',
    'Fence whatever you declare dead.',
  ],

  related: [
    { slug: 'raft', why: 'Electing a new leader.' },
    { slug: 'failover', why: 'What happens after the verdict.' },
    { slug: 'leases-and-fencing', why: 'Stopping a “dead” node from acting.' },
    { slug: 'load-balancing', why: 'Health checks in practice.' },
  ],

  tryThis: ['Set a timeout **shorter** than the slow heartbeats.', 'Raise it until false alarms stop.', 'Try several **network days** with your setting.'],
  comparisonTitle: 'Comparing detectors',

  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['Every normal gap would raise an alarm.', 'A delayed beat still exceeds this.', 'Right: longer than interval plus the worst delay.', 'Barely more than the interval.'] },
    { kind: 'Multiple choice', feedback: ['Disk is unaffected.', 'Right: a live node may still be acting.', 'Heartbeats continue.', 'Encryption is unrelated.'] },
    { kind: 'Multiple choice', feedback: ['That is a plain timeout.', 'Right: a graded suspicion value.', 'It does not measure CPU.', 'It does not list partitions.'] },
  ],
  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'Under heavy load, servers answer health checks slowly, get restarted, and the rest become even busier. What helps most?',
      options: ['A longer, more tolerant liveness check, and removing busy servers from traffic instead of restarting them', 'Shorter timeouts', 'Restarting all of them at once', 'Removing health checks entirely'],
      answer: 0,
      explanation: 'Restarting a busy but healthy server removes capacity just when it is needed. Separate “stop sending traffic” from “restart”.',
      feedback: ['Right: readiness and liveness answer different questions.', 'That restarts even more.', 'That is a full outage.', 'Then real failures are never noticed.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'A steady cluster', happens: '**50 nodes** each send a heartbeat every second.', response: 'With a 5 second timeout, a few late beats cause no action.' },
      { stage: 'A long pause', happens: 'A healthy node freezes for **3 seconds** during garbage collection.', response: 'A 2 second timeout would declare it dead and start copying its data for nothing. Five seconds rides it out.' },
      { stage: 'A real crash', happens: 'A machine loses power.', response: 'Direct and indirect probes both fail, and after about 5 seconds its work moves.' },
      { stage: 'Only one link is broken', happens: 'The detector cannot reach a node that others can.', response: 'Peers report it alive, so it is **not** declared dead.' },
      { stage: 'The dead node returns', happens: 'It still believes it owns its old work.', response: 'Its old permissions are refused and it rejoins as a new member.' },
    ],
    moreTables: [
      {
        title: 'Two different health questions',
        columns: ['Check', 'Asks', 'On failure'],
        rows: [
          ['Liveness', 'Is the process stuck beyond recovery?', 'Restart it'],
          ['Readiness', 'Can it take traffic right now?', 'Stop sending requests, do not restart'],
        ],
      },
    ],
    simNote: 'One node and one detector with a fixed timeout. There are no peers, indirect probes or adapting thresholds.',
  },
};
