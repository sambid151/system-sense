import { topic } from './builder';

export const queuesTopics = [
  topic({
    slug: 'pub-sub', module: 'queues', title: 'Publish / subscribe', level: 'Beginner',
    summary: 'Announce an event once and let every interested service receive its own copy.',
    analogy: 'A newspaper subscription',
    story: ['A publisher prints a story **once**.', '**Every subscriber** gets a copy.', 'The publisher does not know the readers.', 'New readers can subscribe without changing the paper.'],
    items: [['📰', 'Publisher', 'Producer', 'server'], ['📮', 'Distribution office', 'Topic / broker', 'layers'], ['🏠', 'Reader one', 'Email service', 'mail'], ['🏢', 'Reader two', 'Analytics', 'gauge'], ['🏫', 'New reader', 'New subscriber', 'users']],
    differs: ['Each subscriber needs its **own** buffer to fall behind safely.', 'Messages may arrive twice.'],
    what: ['**Pub/sub** sends each event to **all** subscribers of a topic.', 'A work queue instead gives each message to **one** worker.'],
    steps: [['Publish an event', 'Once, to a topic.'], ['Deliver to email', 'Its own queue.'], ['Deliver to analytics', 'Independently.'], ['Add a subscriber', 'No producer change.'], ['Confirm publish', 'The producer moves on.']],
    costs: ['Hard to see who reacts.', 'Schema changes affect many.', 'Each subscriber adds load.'],
    rows: [['Work queue', 'One worker', 'Sharing tasks'], ['Pub/sub', 'All subscribers', 'Events'], ['Request/reply', 'One service, answers', 'Queries']],
    takeaways: ['One publish, many receivers.', 'Producers stay unaware.', 'Each subscriber has its own progress.', 'Treat events as a contract.'],
    realWorld: ['Google Pub/Sub, AWS SNS, Kafka consumer groups.', 'Redis Pub/Sub does not store messages.'],
    quiz: [
      ['Multiple choice', 'How does pub/sub differ from a work queue?', ['Every subscriber gets each message', 'a queue gives it to one worker.'], ['It is always faster', 'Not necessarily.'], ['It has no broker', 'It usually has one.'], ['It only works with email', 'No.']],
      ['Scenario', 'A new fraud service needs order events. What changes?', ['It subscribes to the topic', 'the producer is untouched.'], ['The order service must call it', 'Not needed.'], ['Orders must stop', 'No.'], ['The database is rewritten', 'No.']],
      ['Predict the outcome', 'One subscriber is down for an hour with a durable subscription. Then?', ['It catches up from its backlog', 'messages were retained for it.'], ['All subscribers stop', 'They are independent.'], ['The producer fails', 'It does not know.'], ['Events are sent twice to all', 'No.']],
    ],
  }),
  topic({
    slug: 'dead-letter-queues', module: 'queues', title: 'Dead-letter queues', level: 'Intermediate', simId: 'dead-letter',
    summary: 'Set aside messages that keep failing so they do not block or get lost.',
    analogy: 'The undeliverable mail tray',
    story: ['A postman cannot deliver a letter.', 'They try a **few more times**.', 'Then it goes to a **special tray** for someone to inspect.', 'The other letters keep moving.'],
    items: [['✉️', 'Letter', 'Message', 'mail'], ['🚴', 'Postman', 'Consumer', 'cpu'], ['🔁', 'Try again', 'Retry', 'refresh'], ['📥', 'Return tray', 'Dead-letter queue', 'inbox'], ['🔎', 'Clerk checks', 'Operator fixes', 'search']],
    differs: ['Someone must **actually look** at the tray.', 'Replaying can break ordering.'],
    what: ['A **DLQ** holds messages that failed too many times.', 'A **max attempts** setting decides when.'],
    steps: [['Take a message', 'The consumer processes it.'], ['Retry', 'Temporary errors often pass.'], ['Move aside', 'After the attempt limit.'], ['Inspect and replay', 'Fix the bug or data, then resend.'], ['Acknowledge success', 'Good messages are removed.']],
    costs: ['Needs monitoring.', 'Replay may reorder.', 'Can hide a systemic bug.'],
    rows: [['Retry forever', 'Nothing lost', 'Blocks the queue'], ['Drop', 'Keeps flowing', 'Data lost'], ['Dead-letter', 'Flows and keeps data', 'Needs someone to act']],
    takeaways: ['Limit attempts.', 'Keep failed messages.', 'Alert on DLQ depth.', 'Make replay safe (idempotent).'],
    realWorld: ['AWS SQS redrive policy.', 'RabbitMQ dead-letter exchanges.'],
    quiz: [
      ['Predict the outcome', 'A bad message is retried forever in an ordered queue. What happens?', ['Everything behind it waits', 'it never leaves the head.'], ['It fixes itself', 'The data is bad.'], ['Others overtake it', 'Order prevents that.'], ['The queue gets faster', 'No.']],
      ['Scenario', 'Failures are mostly temporary network errors. Max attempts should be?', ['More than one, with backoff', 'retries usually succeed.'], ['Exactly one', 'Too many false dead letters.'], ['Zero', 'Nothing would run.'], ['Infinite with no delay', 'Hammers the service.']],
      ['Multiple choice', 'What must accompany a DLQ?', ['Monitoring and a way to replay', 'otherwise messages rot.'], ['A faster CPU', 'Not required.'], ['A second database', 'Not required.'], ['A CDN', 'No.']],
    ],
  }),
];
