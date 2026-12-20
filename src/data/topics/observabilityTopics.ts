import { topic } from './builder';

export const observabilityTopics = [
  topic({
    slug: 'logging-and-metrics', module: 'observability', title: 'Logging and metrics', level: 'Beginner',
    summary: 'Logs record what happened; metrics count how much and how often.',
    analogy: 'A car dashboard and a service diary',
    story: ['The **dashboard** shows speed and fuel at a glance.', 'The **service diary** records each repair in detail.', 'A warning light tells you to look.', 'The diary tells you why.'],
    items: [['🚗', 'The car', 'Service', 'server'], ['🧰', 'Sensors', 'Collector', 'activity'], ['⛽', 'Dashboard gauges', 'Metrics', 'gauge'], ['📓', 'Service diary', 'Logs', 'file'], ['💡', 'Warning light', 'Alert', 'bell']],
    differs: ['Systems produce **millions** of log lines.', 'Too many metric labels explode storage.'],
    what: ['**Logs**: timestamped events.', '**Metrics**: numbers over time.', '**Monitoring** watches them and alerts.'],
    steps: [['Instrument the code', 'Count requests, log errors with context.'], ['Store metrics', 'Cheap to keep and graph.'], ['Store logs', 'Structured and searchable.'], ['Raise alerts', 'When symptoms cross limits.'], ['Investigate', 'Dashboards point to logs.']],
    costs: ['Log volume costs money.', 'Noisy alerts get ignored.', 'Sensitive data can leak into logs.'],
    rows: [['Metrics', 'Trends and alerts', 'Little detail'], ['Logs', 'Full context', 'Expensive at volume'], ['Traces', 'Request path', 'Sampled']],
    takeaways: ['Alert on symptoms.', 'Log with structure and IDs.', 'Never log secrets.', 'Metrics to notice, logs to explain.'],
    realWorld: ['Prometheus and Grafana for metrics.', 'Loki, Elasticsearch or cloud logging for logs.'],
    quiz: [
      ['Scenario', 'Which tells you fastest that error rate rose?', ['A metric with an alert', 'numbers are cheap to watch.'], ['Reading every log line', 'Too slow.'], ['Waiting for users', 'Late.'], ['A code review', 'Not runtime.']],
      ['Multiple choice', 'What makes logs searchable across services?', ['Structured fields and a shared request ID', 'they can be joined.'], ['Longer sentences', 'No.'], ['Printing to paper', 'No.'], ['Removing timestamps', 'Worse.']],
      ['Predict the outcome', 'You add user ID as a metric label with millions of users. Result?', ['A huge number of time series and high cost', 'each value creates a series.'], ['Cheaper storage', 'The opposite.'], ['Faster queries', 'Slower.'], ['No change', 'Big change.']],
    ],
  }),
];
