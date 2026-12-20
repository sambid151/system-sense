import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const sloLesson: RichLesson = {
  everyday: {
    scenario: [
      'A phone plan gives **30 GB a month**.',
      'A stuck download can burn it **in hours**.',
      'A little too much every day also runs it out, just more slowly.',
      'One heavy evening is **not** worth a warning.',
    ],
    mapping: [
      ['The data plan', 'Service level objective', 1],
      ['The monthly allowance', 'Error budget', 2],
      ['A stuck download', 'Fast burn', 3],
      ['Daily overuse', 'Slow burn', 4],
      ['The warning message', 'Burn-rate alert', 5],
    ],
    why: 'What matters is how fast the allowance is going, not one moment’s use.',
    differs: [
      'A data plan resets on a date. Objectives often use a **rolling** window.',
      'The target should reflect what **users** notice.',
      'A warning only helps if someone can **act** on it.',
    ],
  },

  whatIsIt: [
    'A **service level indicator** (SLI) is a measurement, such as the share of requests that succeed.',
    'A **service level objective** (SLO) is the target for it, such as 99.9%.',
    'The **error budget** is the failure the target allows: 0.1%.',
    '**Burn rate** is how fast the budget is being used; 1 means exactly on budget.',
  ],

  whyNeed: {
    before: ['Alerts fire on any spike or high CPU.', '“Reliable enough” is a matter of opinion.'],
    atScale: ['Constant noise wears out the person on call.', 'Real problems hide among false alarms.'],
    benefits: ['Page only when it **matters**.', 'A shared, numeric view of risk.', 'A rule for when to slow releases and fix reliability.'],
  },

  steps: [
    { title: 'Users make requests', detail: 'Real traffic reaches the service.' },
    { title: 'Measure the indicator', detail: 'Count good requests against all requests.' },
    { title: 'Compare with the objective', detail: 'How much of the error budget is being used?' },
    { title: 'Watch the burn rate', detail: 'Check a long window and a short one together.' },
    { title: 'Page someone', detail: 'Only when the budget is burning fast, or steadily for hours.' },
    { title: 'Apply the budget policy', detail: 'When the budget is spent, pause risky changes and improve reliability.' },
  ],

  architecture: {
    caption: 'From real requests to a decision. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('users', 90, 280, 'users', 'Users', { sub: 'make requests', size: 'sm' }),
      n('svc', 340, 280, 'server', 'Service', { sub: 'serves them', size: 'sm' }),
      n('sli', 600, 280, 'gauge', 'Indicator', { sub: 'good / total', tone: 'primary', size: 'sm' }),
      n('slo', 600, 90, 'check', 'Objective', { sub: '99.9% good', tone: 'accent', size: 'sm' }),
      n('alert', 880, 280, 'bell', 'Alerting', { sub: 'burn rate', tone: 'warn', size: 'sm' }),
      n('oncall', 880, 470, 'phone', 'On call', { sub: 'a person', size: 'sm' }),
      n('policy', 330, 90, 'file', 'Policy', { sub: 'if budget gone', size: 'sm' }),
    ],
    edges: [
      e('users', 'svc', '1 · use', { step: 1, flow: true }),
      e('svc', 'sli', '2 · count', { step: 2, flow: true, tone: 'primary' }),
      e('sli', 'slo', '3 · compare', { step: 3, dashed: true, tone: 'accent' }),
      e('sli', 'alert', '4 · burn', { step: 4, flow: true, tone: 'warn' }),
      e('alert', 'oncall', '5 · page', { step: 5, flow: true, tone: 'danger' }),
      e('slo', 'policy', '6 · decide', { step: 6, dashed: true, tone: 'primary' }),
    ],
  },

  components: [
    { name: 'Indicator', role: 'What you measure, from the user’s point of view.' },
    { name: 'Objective', role: 'The goal over a window, often 28 or 30 days.' },
    { name: 'Error budget', role: 'One minus the objective.' },
    { name: 'Burn-rate alert', role: 'Fires on fast or sustained use.' },
    { name: 'Agreement (SLA)', role: 'A contract with consequences, usually looser than the objective.' },
  ],

  advantages: ['Fewer, more meaningful alerts.', 'A shared language between teams.', 'Balances new features against reliability.'],
  tradeoffPoints: [
    'Choosing a good indicator takes effort.',
    'Targets need regular review.',
    'Low-traffic services give noisy ratios.',
    'Without an agreed policy, a spent budget changes nothing.',
  ],
  whenToUse: ['Services with real users.', 'Teams with someone on call.', 'When features and reliability compete for time.'],
  whenNot: ['Prototypes with no reliability promise.', 'Aiming for 100%: it leaves no budget for any change.', 'Indicators users would never notice.'],

  comparison: {
    columns: ['Alerting style', 'Catches outages', 'Catches slow leaks', 'Noise'],
    rows: [
      ['Fixed threshold', 'Sometimes', 'Often not', 'High'],
      ['Fast burn only', 'Yes', 'No', 'Low'],
      ['Fast and slow burn', 'Yes', 'Yes', 'Low'],
    ],
  },

  example: { title: 'An API with a 99.9% target' },

  takeaways: [
    'Indicator, objective, budget.',
    'Alert on how fast the budget burns.',
    'Pair a long window with a short one.',
    '100% is the wrong target.',
    'Decide in advance what a spent budget means.',
  ],

  related: [
    { slug: 'percentiles', why: 'Latency indicators.' },
    { slug: 'logging-and-metrics', why: 'Where the numbers come from.' },
    { slug: 'distributed-tracing', why: 'Finding the cause.' },
    { slug: 'retries-and-circuit-breakers', why: 'Protecting the budget.' },
  ],

  tryThis: ['Try a simple **error-rate threshold**.', 'Switch to **fast burn only**.', 'Combine **fast and slow** burn.'],
  comparisonTitle: 'Comparing alerting styles',

  quizNotes: [
    { kind: 'Predict the outcome', feedback: ['That is burn rate 1.', 'Right: 1% ÷ 0.1% = 10.', 'That is 100.', 'That is 0.1.'] },
    { kind: 'Multiple choice', feedback: ['Not about quantity.', 'Right: significance plus quick reset.', 'Storage is unrelated.', 'Dashboards are unrelated.'] },
    { kind: 'Scenario', feedback: ['The budget still drains.', 'Right: a slow burn worth knowing.', 'CPU is not the SLO.', 'Too late by then.'] },
  ],
  extraQuiz: [
    {
      kind: 'Predict the outcome',
      question: 'With a 99.9% objective over 30 days, about how long can the service be completely down before the budget is gone?',
      options: ['43 minutes', '4 minutes', '7 hours', '3 days'],
      answer: 0,
      explanation: '30 days is 43,200 minutes, and 0.1% of that is about 43.',
      feedback: ['Right: three nines allow less than an hour.', 'That is roughly four nines.', 'That is roughly two nines.', 'That would be 90%.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'Set the target', happens: 'An API serves **10 million requests** a month with a 99.9% objective.', response: 'The budget is **10,000 failed requests** a month.' },
      { stage: 'A five-minute blip', happens: '2% of requests fail, then recover.', response: 'It uses well under 1% of the budget. **No page**: nobody needs waking.' },
      { stage: 'A bad release', happens: '**10%** of requests fail: a burn rate of 100.', response: 'The month’s budget would be gone in about 7 hours. **Page at once** and roll back.' },
      { stage: 'A slow leak', happens: '**0.8%** fail for hours: a burn rate of 8.', response: 'No spike to see, but the budget would be gone in under four days. The slow-burn alert catches it.' },
      { stage: 'The budget is spent', happens: 'It is only the third week.', response: 'Follow the agreed policy: pause risky releases and work on reliability.' },
    ],
    moreTables: [
      {
        title: 'What each target allows in 30 days',
        columns: ['Objective', 'Total downtime allowed', 'Typical use'],
        rows: [
          ['99%', 'About 7 hours', 'Internal tools'],
          ['99.9%', 'About 43 minutes', 'Many user-facing services'],
          ['99.99%', 'About 4 minutes', 'Payments and core infrastructure'],
        ],
      },
    ],
    simNote: 'One scripted day with steady traffic. A real alert weighs windows by the number of requests in them.',
  },
};
