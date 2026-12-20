import { topic } from './builder';

export const resilienceTopics = [
  topic({
    slug: 'bulkheads', module: 'resilience', title: 'Bulkheads', level: 'Intermediate', simId: 'bulkhead',
    summary: 'Divide resources into separate pools so one failing part cannot drain them all.',
    analogy: 'A ship’s watertight compartments',
    story: ['A ship is divided into **compartments**.', 'A leak floods **one** of them.', 'The doors keep water out of the rest.', 'The ship stays afloat.'],
    items: [['🌊', 'Leak', 'Slow dependency', 'alert'], ['🚢', 'The ship', 'Your service', 'server'], ['🚪', 'Compartment A', 'Checkout pool', 'layers'], ['📦', 'Compartment B', 'Reports pool', 'layers'], ['🛟', 'Still afloat', 'Other features work', 'check']],
    differs: ['Separate pools can sit **idle** while another is full.', 'Choosing sizes needs measurement.'],
    what: ['A **bulkhead** gives each dependency or feature its own limited resources.', 'Threads, connections or instances.'],
    steps: [['Requests arrive', 'Of different kinds.'], ['Checkout runs', 'In its reserved threads.'], ['Reports run', 'In theirs.'], ['A dependency stalls', 'Only the reports pool fills.'], ['Checkout still replies', 'Its threads are free.']],
    costs: ['Less efficient sharing.', 'Sizing effort.', 'More configuration.'],
    rows: [['Thread pool', 'Cheap', 'Same process'], ['Connection pool', 'Protects a database', 'Only that resource'], ['Separate instances', 'Strongest', 'Costly']],
    takeaways: ['Do not let one thing take everything.', 'Give critical work its own pool.', 'Combine with timeouts and breakers.', 'Size from measurements.'],
    realWorld: ['Resilience4j bulkhead.', 'Kubernetes resource limits per workload.'],
    quiz: [
      ['Predict the outcome', 'One pool serves everything and one dependency hangs. What happens?', ['All threads fill and unrelated requests fail', 'there is no separation.'], ['Only that feature fails', 'That needs isolation.'], ['Nothing', 'Threads are held.'], ['It speeds up', 'No.']],
      ['Multiple choice', 'What is the cost of bulkheads?', ['Spare capacity in one pool cannot help another', 'isolation reduces sharing.'], ['Data loss', 'Not inherent.'], ['No timeouts', 'You still need them.'], ['Less safety', 'The opposite.']],
      ['Scenario', 'Protect payments from a slow analytics call. What do you do?', ['Give analytics its own small pool and timeout', 'payments keep their threads.'], ['Share a bigger pool', 'It can still fill.'], ['Retry analytics more', 'Worsens it.'], ['Remove payments', 'No.']],
    ],
  }),
  topic({
    slug: 'failover', module: 'resilience', title: 'Failover', level: 'Intermediate', simId: 'failover',
    summary: 'Switch to a standby when the primary fails, without creating two primaries.',
    analogy: 'An understudy in a play',
    story: ['The lead actor falls ill.', 'The director **confirms** they cannot go on.', 'The **understudy** steps in.', 'The original must not walk on stage halfway through.'],
    items: [['🎭', 'Lead actor', 'Primary', 'server'], ['🎬', 'Director', 'Failover controller', 'activity'], ['🧍', 'Understudy', 'Standby', 'server'], ['📖', 'Learned lines', 'Replicated data', 'database'], ['🚫', 'Both on stage', 'Split brain', 'alert']],
    differs: ['A node may look dead while still **alive** and writing.', 'The standby may be **behind**.'],
    what: ['**Failover** moves work from a failed component to a standby.', '**Active-passive** keeps one idle; **active-active** shares load.'],
    steps: [['Serve from primary', 'The endpoint points at it.'], ['Watch health', 'Several failed checks before acting.'], ['Promote standby', 'It takes over the role.'], ['Fence the old one', 'So it cannot write.'], ['Redirect clients', 'Through DNS or a virtual IP.']],
    costs: ['Idle cost.', 'False failovers.', 'Possible data loss with async replication.'],
    rows: [['Cold', 'Cheap', 'Slow to start'], ['Warm / hot', 'Quick takeover', 'Costs more'], ['Active-active', 'No switch needed', 'Conflicts and capacity planning']],
    takeaways: ['Detect carefully.', 'Fence the old primary.', 'Know your data loss window.', 'Practise failover.'],
    realWorld: ['Managed databases offer automatic failover.', 'DNS or anycast moves regional traffic.'],
    quiz: [
      ['Multiple choice', 'What is split brain?', ['Two nodes both acting as primary', 'data diverges.'], ['A node with two CPUs', 'No.'], ['A slow disk', 'No.'], ['A large log', 'No.']],
      ['Predict the outcome', 'Async standby is promoted after a crash. What may be lost?', ['The last writes not yet copied', 'replication lags.'], ['Nothing ever', 'Lag means some may be.'], ['All data', 'Most was copied.'], ['Only logs', 'Data too.']],
      ['Scenario', 'Failover triggers on every brief network blip. Fix?', ['Require several failed checks before acting', 'it filters noise.'], ['Remove health checks', 'Then no failover.'], ['Failover faster', 'More false ones.'], ['Delete the standby', 'No.']],
    ],
  }),
];
