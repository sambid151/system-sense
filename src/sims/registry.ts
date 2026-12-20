import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { SimProps } from '../types';

type SimComponent = LazyExoticComponent<ComponentType<SimProps>>;

/** Lazily load one named export from a sim module so each module's code loads on demand. */
function load<M extends Record<string, unknown>>(importer: () => Promise<M>, name: keyof M): SimComponent {
  return lazy(async () => ({ default: (await importer())[name] as ComponentType<SimProps> }));
}

const scaling = () => import('./scaling');
const databases = () => import('./databases');
const queues = () => import('./queues');
const resilience = () => import('./resilience');
const coordination = () => import('./coordination');
const observability = () => import('./observability');
const storage = () => import('./storage');
const transactions = () => import('./transactions');
const edge = () => import('./edge');
const walkthroughs = () => import('./walkthroughs');
const tcp = () => import('./tcp');
const topics = () => import('./topics');
const coreLabs = () => import('./coreLabs');

export interface SimEntry {
  id: string;
  title: string;
  tagline: string;
  component: SimComponent;
}

export const SIMS: SimEntry[] = [
  { id: 'load-balancing', title: 'Load balancer lab', tagline: 'Crash a server, slow one down, pick an algorithm', component: load(() => import('./LoadBalancing'), 'LoadBalancingSim') },
  { id: 'cache-eviction', title: 'Cache eviction lab', tagline: 'Choose who leaves a full cache', component: load(scaling, 'CacheSim') },
  { id: 'consistent-hashing', title: 'Hash ring lab', tagline: 'Add a node, move few keys', component: load(scaling, 'ConsistentHashingSim') },
  { id: 'replication-lag', title: 'Replication lag lab', tagline: 'Read your own writes', component: load(() => import('./ReplicationLag'), 'ReplicationLagSim') },
  { id: 'quorums', title: 'Quorum lab', tagline: 'Tune N, W and R', component: load(databases, 'QuorumSim') },
  { id: 'partitioning', title: 'Hot partition lab', tagline: 'Spread a celebrity’s traffic', component: load(databases, 'PartitioningSim') },
  { id: 'queue-buffer', title: 'Queue buffer lab', tagline: 'Absorb a traffic burst', component: load(queues, 'QueueBufferSim') },
  { id: 'delivery-guarantees', title: 'Delivery guarantees lab', tagline: 'No lost and no double orders', component: load(queues, 'DeliveryGuaranteesSim') },
  { id: 'partitioned-log', title: 'Partitioned log lab', tagline: 'Match consumers to partitions', component: load(queues, 'PartitionedLogSim') },
  { id: 'rate-limiter', title: 'Rate limiter lab', tagline: 'Stop the boundary burst', component: load(resilience, 'RateLimiterSim') },
  { id: 'load-shedding', title: 'Load shedding lab', tagline: 'Stay useful at 2× overload', component: load(resilience, 'LoadSheddingSim') },
  { id: 'retries-breakers', title: 'Retry storm lab', tagline: 'Retry without making it worse', component: load(resilience, 'RetriesBreakerSim') },
  { id: 'failure-detection', title: 'Heartbeat lab', tagline: 'Fast detection, no false alarms', component: load(coordination, 'FailureDetectionSim') },
  { id: 'raft', title: 'Raft election lab', tagline: 'Elect a new leader quickly', component: load(coordination, 'RaftSim') },
  { id: 'lease-fencing', title: 'Lease and fencing lab', tagline: 'Survive a paused client', component: load(coordination, 'LeaseFencingSim') },
  { id: 'percentiles', title: 'Tail latency lab', tagline: 'Tame the p99', component: load(observability, 'PercentilesSim') },
  { id: 'tracing', title: 'Trace detective lab', tagline: 'Find the slow span', component: load(observability, 'TracingSim') },
  { id: 'slo-burn', title: 'Burn-rate alert lab', tagline: 'Page for what matters', component: load(observability, 'SloBurnSim') },
  { id: 'btree', title: 'B-tree page lab', tagline: 'Fill pages, waste less', component: load(storage, 'BTreeSim') },
  { id: 'lsm', title: 'LSM compaction lab', tagline: 'Balance read and write cost', component: load(storage, 'LsmSim') },
  { id: 'bloom-filter', title: 'Bloom filter lab', tagline: 'Fewer bits, few false alarms', component: load(storage, 'BloomSim') },
  { id: 'two-phase-commit', title: 'Two-phase commit lab', tagline: 'Be the coordinator', component: load(transactions, 'TwoPhaseCommitSim') },
  { id: 'saga', title: 'Saga lab', tagline: 'Undo a half-booked trip', component: load(transactions, 'SagaSim') },
  { id: 'idempotent-outbox', title: 'Payments lab', tagline: 'Retry-safe and event-safe', component: load(transactions, 'IdempotentOutboxSim') },
  { id: 'cdn', title: 'CDN lab', tagline: 'High hit ratio, fresh pages', component: load(edge, 'CdnSim') },
  { id: 'dns-failover', title: 'DNS failover lab', tagline: 'Move users off a dead region', component: load(edge, 'DnsFailoverSim') },
  { id: 'connections-hol', title: 'Head-of-line lab', tagline: 'Load a page through packet loss', component: load(edge, 'ConnectionsHolSim') },
  { id: 'tcp-loss', title: 'Lost packet lab', tagline: 'Resend only what went missing', component: load(tcp, 'TcpLossSim') },
  { id: 'short-ids', title: 'Short ID lab', tagline: 'Short links without collisions', component: load(walkthroughs, 'ShortIdSim') },
  { id: 'feed-fanout', title: 'Feed fan-out lab', tagline: 'Handle celebrity posts', component: load(walkthroughs, 'FeedFanoutSim') },
  { id: 'chat-delivery', title: 'Chat delivery lab', tagline: 'Every message, once, in order', component: load(walkthroughs, 'ChatDeliverySim') },
  { id: 'autoscaling', title: 'Autoscaling lab', tagline: 'Stay ahead of the boot delay', component: load(topics, 'AutoscalingSim') },
  { id: 'write-policies', title: 'Cache write lab', tagline: 'Fast writes or safe writes', component: load(topics, 'WritePoliciesSim') },
  { id: 'cap', title: 'CAP choices lab', tagline: 'Refuse or answer during a split', component: load(topics, 'CapSim') },
  { id: 'dead-letter', title: 'Dead-letter lab', tagline: 'Do not let poison block the queue', component: load(topics, 'DeadLetterSim') },
  { id: 'bulkhead', title: 'Bulkhead lab', tagline: 'Contain a slow dependency', component: load(topics, 'BulkheadSim') },
  { id: 'stateless-sessions', title: 'Sessions lab', tagline: 'Replace servers, log nobody out', component: load(coreLabs, 'SessionsSim') },
  { id: 'cache-invalidation', title: 'Invalidation lab', tagline: 'Fresh prices, quiet database', component: load(coreLabs, 'InvalidationSim') },
  { id: 'failover', title: 'Failover lab', tagline: 'Switch over without two primaries', component: load(coreLabs, 'FailoverSim') },
  { id: 'write-ahead-log', title: 'Write-ahead log lab', tagline: 'Survive a power cut', component: load(coreLabs, 'WalSim') },
];

export const SIM_BY_ID: Record<string, SimEntry> = Object.fromEntries(SIMS.map((s) => [s.id, s]));
