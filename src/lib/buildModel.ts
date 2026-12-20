/** A deliberately simple capacity model for the "Build a system" page. Numbers are illustrative, not vendor benchmarks. */

export interface Design {
  cdn: boolean;
  loadBalancers: number;
  appServers: number;
  cacheGb: number; // 0 = no cache
  dbShards: number;
  readReplicas: number; // per shard
  queue: boolean;
}

export interface Scenario {
  id: string;
  title: string;
  story: string;
  rps: number;
  staticShare: number;
  writeShare: number; // share of dynamic requests that are writes
  writeBurst: number; // peak multiplier on writes without a queue
  goals: { p95Ms: number; budget: number; noSpof: boolean };
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'photo-app',
    title: 'Photo-sharing app launch',
    story: 'Your app is featured in the app store. 20,000 requests/s, most of them images and profile reads.',
    rps: 20_000,
    staticShare: 0.6,
    writeShare: 0.1,
    writeBurst: 1.5,
    goals: { p95Ms: 200, budget: 9_000, noSpof: true },
  },
  {
    id: 'flash-sale',
    title: 'Festival flash sale',
    story: 'A midnight sale: 40,000 requests/s and a flood of orders in the first minute. Orders must not be lost.',
    rps: 40_000,
    staticShare: 0.3,
    writeShare: 0.3,
    writeBurst: 3,
    goals: { p95Ms: 300, budget: 25_000, noSpof: true },
  },
  {
    id: 'news-site',
    title: 'Breaking-news website',
    story: 'An election result goes live. 120,000 requests/s, nearly all of them reads of the same few articles.',
    rps: 120_000,
    staticShare: 0.8,
    writeShare: 0.01,
    writeBurst: 1.2,
    goals: { p95Ms: 150, budget: 12_000, noSpof: true },
  },
];

export const PRICES = { cdn: 600, loadBalancer: 150, appServer: 200, cachePerGb: 12, dbPrimary: 900, replica: 450, queue: 300 };
const CAP = { loadBalancer: 50_000, appServer: 1_200, dbPrimary: 6_000, replica: 6_000 };
const LATENCY = { cdn: 15, loadBalancer: 1, app: 20, cache: 1, db: 6, queue: 2 };

export interface LayerResult {
  id: string;
  label: string;
  load: number;
  capacity: number;
  utilization: number;
}

export interface Evaluation {
  layers: LayerResult[];
  p95Ms: number;
  cost: number;
  spofs: string[];
  bottleneck: LayerResult | null;
  overloaded: boolean;
  cacheHitRatio: number;
  goalsMet: { latency: boolean; budget: boolean; spof: boolean };
  solved: boolean;
}

export function cacheHitRatio(gb: number) {
  return gb <= 0 ? 0 : 0.95 * (1 - Math.exp(-gb / 6));
}

export function evaluate(design: Design, s: Scenario): Evaluation {
  const peak = 1.3;
  const staticRps = s.rps * s.staticShare * peak;
  const dynamicRps = s.rps * (1 - s.staticShare) * peak;
  const writes = dynamicRps * s.writeShare;
  const reads = dynamicRps - writes;
  const cdnServed = design.cdn ? staticRps * 0.97 : 0;
  const atLb = s.rps * peak - cdnServed;
  const hit = cacheHitRatio(design.cacheGb);
  const dbReads = reads * (1 - hit);
  const dbWrites = writes * (design.queue ? 1.1 : s.writeBurst);

  const primaryCap = CAP.dbPrimary * design.dbShards;
  const replicaCap = CAP.replica * design.readReplicas * design.dbShards;
  // Reads go to replicas first; whatever they cannot take falls back to the primary.
  const replicaLoad = Math.min(dbReads, replicaCap * 0.9);
  const primaryLoad = dbWrites + (dbReads - replicaLoad);

  const layer = (id: string, label: string, load: number, capacity: number): LayerResult => ({ id, label, load, capacity, utilization: capacity > 0 ? load / capacity : load > 0 ? Infinity : 0 });
  const layers: LayerResult[] = [
    layer('lb', `Load balancer ×${design.loadBalancers}`, atLb, CAP.loadBalancer * design.loadBalancers),
    layer('app', `App servers ×${design.appServers}`, atLb, CAP.appServer * design.appServers),
    layer('db', `DB primary ×${design.dbShards}`, primaryLoad, primaryCap),
  ];
  if (design.readReplicas > 0) layers.push(layer('replicas', `Read replicas ×${design.readReplicas * design.dbShards}`, replicaLoad, replicaCap));

  const overloaded = layers.some((l) => l.utilization >= 1);
  const wait = (u: number) => 1 / Math.max(0.05, 1 - Math.min(u, 0.95));
  const get = (id: string) => layers.find((l) => l.id === id)!;
  const dynamicPath =
    LATENCY.loadBalancer * wait(get('lb').utilization) +
    LATENCY.app * wait(get('app').utilization) +
    (design.cacheGb > 0 ? LATENCY.cache : 0) +
    (1 - hit) * LATENCY.db * wait(Math.max(get('db').utilization, get('replicas')?.utilization ?? 0)) +
    (design.queue ? s.writeShare * LATENCY.queue : s.writeShare * LATENCY.db * wait(get('db').utilization));
  const staticPath = design.cdn ? LATENCY.cdn : dynamicPath * 0.6 + 40; // no CDN: images cross the world to the origin
  const blended = s.staticShare * staticPath + (1 - s.staticShare) * dynamicPath;
  const p95Ms = overloaded ? Infinity : Math.round(Math.max(blended, dynamicPath) * 2.2);

  const cost =
    (design.cdn ? PRICES.cdn : 0) +
    design.loadBalancers * PRICES.loadBalancer +
    design.appServers * PRICES.appServer +
    design.cacheGb * PRICES.cachePerGb +
    design.dbShards * PRICES.dbPrimary +
    design.readReplicas * design.dbShards * PRICES.replica +
    (design.queue ? PRICES.queue : 0);

  const spofs: string[] = [];
  if (design.loadBalancers < 2) spofs.push('Only one load balancer');
  if (design.appServers < 2) spofs.push('Only one app server');
  if (design.readReplicas < 1) spofs.push('Database has no replica to fail over to');

  const finite = layers.filter((l) => Number.isFinite(l.utilization));
  const bottleneck = finite.length ? finite.reduce((a, b) => (b.utilization > a.utilization ? b : a)) : null;
  const goalsMet = { latency: p95Ms <= s.goals.p95Ms, budget: cost <= s.goals.budget, spof: !s.goals.noSpof || spofs.length === 0 };
  return { layers, p95Ms, cost, spofs, bottleneck, overloaded, cacheHitRatio: hit, goalsMet, solved: goalsMet.latency && goalsMet.budget && goalsMet.spof };
}

export const STARTER_DESIGN: Design = { cdn: false, loadBalancers: 1, appServers: 4, cacheGb: 0, dbShards: 1, readReplicas: 0, queue: false };
