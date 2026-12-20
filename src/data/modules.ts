import type { Module } from '../types';

export const MODULES: Module[] = [
  { slug: 'scaling', number: 1, title: 'Scaling a Service', blurb: 'Spread traffic across machines, keep hot data close, and add servers without chaos.', icon: 'Server' },
  { slug: 'databases', number: 2, title: 'Databases and Replication', blurb: 'Copies of data, how many must agree, and how to split data that no longer fits.', icon: 'Database' },
  { slug: 'queues', number: 3, title: 'Queues and Streams', blurb: 'Decouple producers from consumers and decide what “delivered” really means.', icon: 'ListOrdered' },
  { slug: 'resilience', number: 4, title: 'Rate Limiting and Resilience', blurb: 'Protect services from too much traffic, and from their own retries.', icon: 'ShieldCheck' },
  { slug: 'coordination', number: 5, title: 'Consensus and Coordination', blurb: 'Notice failures, agree on a leader, and stop two nodes doing the same job.', icon: 'Users' },
  { slug: 'observability', number: 6, title: 'Observability', blurb: 'Measure what users feel, follow one request across services, and alert sensibly.', icon: 'Activity' },
  { slug: 'storage', number: 7, title: 'Storage Engines', blurb: 'What happens on disk when you write a row, and how lookups stay fast.', icon: 'HardDrive' },
  { slug: 'transactions', number: 8, title: 'Distributed Transactions', blurb: 'Keep several services consistent when any step can fail.', icon: 'GitMerge' },
  { slug: 'edge', number: 9, title: 'Edge and Networking', blurb: 'Serve users from nearby, steer traffic with DNS, and use connections well.', icon: 'Globe' },
  { slug: 'walkthroughs', number: 10, title: 'Design Walkthroughs', blurb: 'Put it all together: a URL shortener, a news feed and a chat system.', icon: 'Blocks' },
];

export const MODULE_BY_SLUG: Record<string, Module> = Object.fromEntries(MODULES.map((m) => [m.slug, m]));
