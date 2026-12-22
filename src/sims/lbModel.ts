import { createRng } from '../lib/random';

/** Discrete load balancer model. One tick = 100 ms of simulated time. Every metric is derived from this state. */
export type LbAlgorithm = 'round-robin' | 'random' | 'least-conn' | 'two-choices';

export interface LbConfig {
  algorithm: LbAlgorithm;
  servers: number;
  /** Incoming requests per second. */
  rate: number;
  /** Requests each server can finish per second. */
  capacity: number;
  /** Server 1 works at a third of the speed. */
  slowServer: boolean;
  healthChecks: boolean;
}

export const TICK_MS = 100;
export const QUEUE_LIMIT = 30;
/** How long a crash (or recovery) takes to be noticed by health checks. */
export const DETECT_TICKS = 10;

export interface LbServer {
  up: boolean;
  /** Tick at which `up` last changed. */
  changedAt: number;
  inRotation: boolean;
  queue: number[];
  credit: number;
  routed: number;
  served: number;
}

export interface Routed {
  id: number;
  server: number;
  ok: boolean;
}

export interface LbState {
  tick: number;
  servers: LbServer[];
  acc: number;
  cursor: number;
  nextId: number;
  completed: number;
  failed: number;
  latencySum: number;
  recent: Routed[];
}

export const DEFAULT_CONFIG: LbConfig = { algorithm: 'round-robin', servers: 4, rate: 28, capacity: 10, slowServer: false, healthChecks: true };

const ALGORITHMS: readonly LbAlgorithm[] = ['round-robin', 'random', 'least-conn', 'two-choices'];
/** The ranges the sliders allow. Saved values outside them are not trusted: servers sizes an array and rate sets how much work a tick does. */
const LIMITS = { servers: [2, 6], rate: [5, 80], capacity: [5, 25] } as const;

/**
 * Read saved lab settings from stored text. Anything missing, of the wrong type or outside what the controls allow
 * falls back to its default, field by field, so one bad value never costs the learner the good ones.
 */
export function parseConfig(text: string | null): LbConfig {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '{}');
  } catch {
    return { ...DEFAULT_CONFIG };
  }
  if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) return { ...DEFAULT_CONFIG };
  const s = saved as Record<string, unknown>;
  const whole = (key: keyof typeof LIMITS): number => {
    const v = s[key];
    const [min, max] = LIMITS[key];
    return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : DEFAULT_CONFIG[key];
  };
  return {
    algorithm: ALGORITHMS.includes(s.algorithm as LbAlgorithm) ? (s.algorithm as LbAlgorithm) : DEFAULT_CONFIG.algorithm,
    servers: whole('servers'),
    rate: whole('rate'),
    capacity: whole('capacity'),
    slowServer: typeof s.slowServer === 'boolean' ? s.slowServer : DEFAULT_CONFIG.slowServer,
    healthChecks: typeof s.healthChecks === 'boolean' ? s.healthChecks : DEFAULT_CONFIG.healthChecks,
  };
}

export function createLbState(count: number): LbState {
  return {
    tick: 0,
    servers: Array.from({ length: count }, () => ({ up: true, changedAt: -DETECT_TICKS, inRotation: true, queue: [], credit: 0, routed: 0, served: 0 })),
    acc: 0,
    cursor: 0,
    nextId: 0,
    completed: 0,
    failed: 0,
    latencySum: 0,
    recent: [],
  };
}

export function serverRate(cfg: LbConfig, index: number) {
  return cfg.slowServer && index === 0 ? cfg.capacity / 3 : cfg.capacity;
}

export function totalCapacity(cfg: LbConfig) {
  return Array.from({ length: cfg.servers }, (_, i) => serverRate(cfg, i)).reduce((a, b) => a + b, 0);
}

/** Crashing a server loses the requests it was holding. */
export function toggleServer(s: LbState, index: number): LbState {
  const servers = s.servers.map((sv, i) => (i === index ? { ...sv, up: !sv.up, changedAt: s.tick, queue: sv.up ? [] : sv.queue, credit: 0 } : sv));
  const lost = s.servers[index].up ? s.servers[index].queue.length : 0;
  return { ...s, servers, failed: s.failed + lost };
}

export function lbTick(prev: LbState, cfg: LbConfig, rng: ReturnType<typeof createRng>): LbState {
  const tick = prev.tick + 1;
  const servers = prev.servers.map((s) => {
    const settled = tick - s.changedAt >= DETECT_TICKS;
    const inRotation = !cfg.healthChecks ? true : settled ? s.up : s.inRotation;
    return { ...s, inRotation, queue: [...s.queue] };
  });
  let { cursor, nextId, completed, failed, latencySum } = prev;
  let acc = prev.acc + (cfg.rate * TICK_MS) / 1000;
  const recent: Routed[] = [];

  while (acc >= 1 - 1e-9) {
    acc -= 1;
    const candidates = servers.map((_, i) => i).filter((i) => servers[i].inRotation);
    if (!candidates.length) {
      failed++;
      continue;
    }
    let target: number;
    if (cfg.algorithm === 'random') target = rng.pick(candidates);
    else if (cfg.algorithm === 'round-robin') target = candidates[cursor++ % candidates.length];
    else if (cfg.algorithm === 'least-conn') {
      // Ties rotate, so equal servers share the work.
      const min = Math.min(...candidates.map((i) => servers[i].queue.length));
      const best = candidates.filter((i) => servers[i].queue.length === min);
      target = best[cursor++ % best.length];
    } else {
      const a = rng.pick(candidates);
      const b = rng.pick(candidates);
      target = servers[a].queue.length <= servers[b].queue.length ? a : b;
    }
    const sv = servers[target];
    sv.routed++;
    const ok = sv.up && sv.queue.length < QUEUE_LIMIT;
    if (ok) sv.queue.push(tick);
    else failed++;
    recent.push({ id: nextId++, server: target, ok });
  }

  servers.forEach((sv, i) => {
    if (!sv.up) return;
    sv.credit += (serverRate(cfg, i) * TICK_MS) / 1000;
    while (sv.credit >= 1 - 1e-9 && sv.queue.length) {
      sv.credit -= 1;
      const arrived = sv.queue.shift()!;
      latencySum += (tick - arrived + 1) * TICK_MS;
      completed++;
      sv.served++;
    }
    if (!sv.queue.length) sv.credit = Math.min(sv.credit, 1);
  });

  return { tick, servers, acc, cursor, nextId, completed, failed, latencySum, recent };
}

export const avgLatency = (s: LbState) => (s.completed ? s.latencySum / s.completed : 0);

export function distribution(s: LbState) {
  const total = s.servers.reduce((a, sv) => a + sv.routed, 0);
  return s.servers.map((sv) => (total ? sv.routed / total : 0));
}

export function challengeMet(s: LbState, cfg: LbConfig) {
  return (
    cfg.slowServer &&
    cfg.healthChecks &&
    s.tick >= 200 &&
    s.servers.every((sv) => sv.up) &&
    cfg.rate >= 0.7 * totalCapacity(cfg) &&
    s.failed === 0 &&
    avgLatency(s) <= 500
  );
}

/** Plain-language reading of the current state. */
export function explainOutcome(s: LbState, cfg: LbConfig): string {
  if (s.tick === 0) return 'Press Run (or Step) and watch where the requests go.';
  if (cfg.rate > totalCapacity(cfg)) return `Requests arrive faster (${cfg.rate}/s) than all servers can finish (${totalCapacity(cfg).toFixed(0)}/s). No algorithm can fix that: add servers or capacity.`;
  const downButRouted = s.servers.findIndex((sv) => !sv.up && sv.inRotation);
  if (downButRouted >= 0)
    return cfg.healthChecks
      ? `Server ${downButRouted + 1} has crashed but the health check has not noticed yet, so some requests are still sent to it and fail.`
      : `Server ${downButRouted + 1} is down and nothing checks it, so requests keep being sent to it and fail.${cfg.algorithm === 'least-conn' ? ' Least connections is drawn to it because its queue looks empty.' : ''}`;
  if (s.servers.some((sv) => !sv.up)) return 'The health check removed the crashed server. The others now share its traffic.';
  const deepest = Math.max(...s.servers.map((sv) => sv.queue.length));
  if (cfg.slowServer && deepest > 8) return 'The slow server is getting the same share as the fast ones, so its queue grows. Try an algorithm that looks at how busy each server is.';
  if (cfg.slowServer) return 'The busier, slower server is being given less work, so no queue builds up.';
  return 'Every server is keeping up and the work is spread fairly evenly.';
}
