import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const leasesLesson: RichLesson = {
  everyday: {
    scenario: [
      'A hotel key card works only **until checkout time**.',
      'A guest **oversleeps**, and the room is given to someone else with a **newer card**.',
      'The first guest wakes and still thinks the room is theirs.',
      'A smart door refuses **older card numbers**.',
    ],
    mapping: [
      ['A guest with a card', 'Client holding a lease', 1],
      ['The front desk', 'Lock service', 2],
      ['The next guest’s newer card', 'Higher fencing token', 3],
      ['Oversleeping', 'Process pause', 4],
      ['The door checking numbers', 'Storage rejecting old tokens', 5],
    ],
    why: 'Expiry cannot stop someone who does not know they have expired. Something at the door must check.',
    differs: [
      'A hotel door is built to check. Many storage systems **cannot** check tokens without extra work.',
      'Hotel clocks agree. Machine clocks **drift**, so leases need a safety margin.',
      'A double-booked room is obvious. Two writers can corrupt data **silently**.',
    ],
  },

  whatIsIt: [
    'A **lock** lets only one client do something at a time.',
    'A **lease** is a lock that **expires** unless renewed.',
    'A **fencing token** is a number that rises with every grant.',
    'The protected resource **rejects** any token older than one it has seen.',
  ],

  whyNeed: {
    before: ['A client that crashes while holding a lock keeps it for ever.', 'Nothing else can ever proceed.'],
    atScale: ['Long pauses and network delays make “I still hold it” unreliable.', 'Two workers can believe they are the only one.'],
    benefits: ['Locks **release themselves**.', 'Stale holders cannot **overwrite** newer work.', 'Takeover needs no human.'],
  },

  steps: [
    { title: 'Client A gets the lease', detail: 'The lock service grants it, with fencing token 33.' },
    { title: 'A pauses and cannot renew', detail: 'No renewal arrives, so the lease expires.' },
    { title: 'Client B gets the lease', detail: 'The new grant carries a higher token, 34.' },
    { title: 'B writes with token 34', detail: 'Storage accepts it and remembers the highest token it has seen.' },
    { title: 'A wakes and writes with 33', detail: 'Storage rejects the older token, so B’s data survives.' },
  ],

  architecture: {
    caption: 'Two clients, one lock service and one store that checks tokens. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('lock', 470, 85, 'lock', 'Lock service', { sub: 'grants leases', tone: 'primary' }),
      n('a', 115, 280, 'server', 'Client A', { sub: 'paused', tone: 'warn' }),
      n('b', 850, 280, 'server', 'Client B', { sub: 'takes over', tone: 'accent' }),
      n('store', 470, 475, 'database', 'Storage', { sub: 'checks token', tone: 'primary' }),
    ],
    edges: [
      e('lock', 'a', '1 · token 33', { step: 1, flow: true }),
      e('a', 'lock', '2 · no renewal', { step: 2, bend: 120, dashed: true, tone: 'warn' }),
      e('lock', 'b', '3 · token 34', { step: 3, flow: true, tone: 'accent' }),
      e('b', 'store', '4 · write 34', { step: 4, flow: true, tone: 'accent' }),
      e('a', 'store', '5 · rejected', { step: 5, dashed: true, tone: 'danger' }),
    ],
  },

  components: [
    { name: 'Lock service', role: 'Grants leases. Usually built on consensus.' },
    { name: 'Lease duration', role: 'How long a grant lasts.' },
    { name: 'Renewal', role: 'Extends the lease of a live holder.' },
    { name: 'Fencing token', role: 'Orders the grants.' },
    { name: 'Token check', role: 'Done by the resource being protected.' },
  ],

  advantages: ['No permanent deadlock.', 'Protects data from stale writers.', 'Takeover is automatic.'],
  tradeoffPoints: [
    'The resource **must check** tokens, or fencing does nothing.',
    'Short leases cause needless takeovers; long ones **delay** recovery.',
    'The lock service must itself be **highly available**.',
    'Clock drift and delays eat into the lease.',
  ],
  whenToUse: ['Only one worker may write or run at a time.', 'A leader must be certain it is still leader.', 'Scheduled jobs that must not run twice at once.'],
  whenNot: ['Work that is safe to repeat: let it run twice.', 'A single database can enforce it with a transaction or unique constraint.', 'The resource cannot check tokens and corruption would be serious: redesign.'],

  comparison: {
    columns: ['Protection', 'Frees a crashed holder?', 'Stops a paused holder?', 'Needs'],
    rows: [
      ['Plain lock', 'No', 'No', 'Nothing'],
      ['Lease', 'Yes', 'No', 'Timers'],
      ['Lease + fencing', 'Yes', 'Yes', 'Resource checks tokens'],
    ],
  },

  example: { title: 'A nightly billing job' },

  takeaways: [
    'Locks in a distributed system need to expire.',
    'Expiry alone is not safe.',
    'Fencing is enforced by the resource, not the client.',
    'Renew well before the lease ends.',
    'Prefer work that is safe to repeat.',
  ],

  related: [
    { slug: 'raft', why: 'What lock services run on.' },
    { slug: 'failure-detection', why: 'Deciding a holder is gone.' },
    { slug: 'idempotency-and-outbox', why: 'Making repeats harmless.' },
    { slug: 'failover', why: 'Fencing an old primary.' },
  ],

  tryThis: ['Pause the client **longer than the lease**.', 'Turn **fencing tokens** on.', 'Find a lease length that avoids takeover.'],
  comparisonTitle: 'Comparing protections',

  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['Speed is not the issue.', 'Right: the check can go stale at once.', 'They can be checked.', 'Memory is unrelated.'] },
    { kind: 'Multiple choice', feedback: ['A stale client thinks it is right.', 'The service never sees the writes.', 'Right: only it sees every write.', 'It does not see lock tokens.'] },
    { kind: 'Scenario', feedback: ['Right: expiry frees it.', 'Tokens order writes; they do not free locks.', 'Retrying would still find it held.', 'Leases exist to prevent this.'] },
  ],
  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'A lease lasts 10 seconds and the holder renews every 3. It then pauses for 15 seconds. What is true when it wakes?',
      options: ['Its lease has expired and another client may hold it, though it does not yet know', 'The lease waited for it', 'Renewals queued during the pause keep it valid', 'The lock service is now broken'],
      answer: 0,
      explanation: 'A paused process sends nothing and notices nothing. Only a check by the resource can catch its late write.',
      feedback: ['Right: exactly the case fencing exists for.', 'Leases expire on time.', 'A paused process cannot renew.', 'It behaved as designed.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'A worker takes the job', happens: 'Worker A gets a **10 second** lease to write the bill run, with token 33.', response: 'It renews every 3 seconds while working.' },
      { stage: 'A 15 second pause', happens: 'A freezes and sends nothing.', response: 'After 10 seconds the lease expires.' },
      { stage: 'Another takes over', happens: 'Worker B is granted token 34.', response: 'B writes, and the store records 34 as the highest seen.' },
      { stage: 'The first one wakes', happens: 'A still believes it holds the lease and writes.', response: 'The store sees **33 is older than 34** and refuses.' },
      { stage: 'The store cannot check tokens', happens: 'It is an outside service that accepts any write.', response: 'A lease alone cannot make this safe. Make the action **idempotent**, for example with a unique bill number.' },
    ],
    moreTables: [
      {
        title: 'Why are you locking?',
        columns: ['Purpose', 'If two hold it at once', 'What is enough'],
        rows: [
          ['Efficiency', 'Some work is done twice', 'A simple lease'],
          ['Correctness', 'Data is wrong or money is lost', 'A lease plus fencing, or a database constraint'],
        ],
      },
    ],
    simNote: 'One scripted pause. The lock service never fails and every clock agrees.',
  },
};
