/* Pure models behind the stateless, invalidation, failover and write-ahead log labs. */

/* ---------------------------------------------------------------- Sessions */

export type SessionMode = 'memory' | 'sticky' | 'shared' | 'token';
export const USERS = 60;

/** Sixty users log in across three servers, then each makes one request after the chosen changes. */
export function runSessions(mode: SessionMode, removed: boolean, added: boolean) {
  const home = Array.from({ length: USERS }, (_, i) => Math.floor(i / 20));
  const live = [0, 1, 2];
  if (removed) live.pop();
  const survivors = [...live];
  if (added) live.push(3);

  const loads = [0, 0, 0, 0];
  let loggedOut = 0;
  let moved = 0;
  for (let i = 0; i < USERS; i++) {
    let target: number;
    if (mode === 'sticky') {
      // Users stay pinned. Orphans log in again on a survivor; a new server only gets new visitors.
      const orphan = !survivors.includes(home[i]);
      target = orphan ? survivors[moved++ % survivors.length] : home[i];
      if (orphan) loggedOut++;
    } else {
      target = live[i % live.length];
      if (mode === 'memory' && target !== home[i]) loggedOut++;
    }
    loads[target]++;
  }
  return {
    servers: live.map((id) => ({ id, load: loads[id] })),
    loggedOut,
    busiest: Math.max(...live.map((id) => loads[id])) / (USERS / live.length),
    /** A signed token is trusted until it expires; everything else can be deleted. */
    revocable: mode !== 'token',
  };
}

export function sessionsSolved(mode: SessionMode, removed: boolean, added: boolean, revoke: boolean) {
  const r = runSessions(mode, removed, added);
  return removed && added && revoke && r.revocable && r.loggedOut === 0 && r.busiest <= 1.3;
}

/* ---------------------------------------------------------------- Cache invalidation */

export type Invalidation = 'ttl' | 'delete' | 'both';
export const PRICE_CHANGES = [47, 93, 137, 403, 569];
/** The delete message for this change goes missing. */
export const LOST_CHANGE = 403;
export const DURATION = 600;

/** One cached price, read 10 times a second for 10 minutes. */
export function runInvalidation(strategy: Invalidation, ttl: number, lost: boolean) {
  let version = 0;
  let cached: { version: number; expires: number } | null = null;
  let dbReads = 0;
  let staleReads = 0;
  let worst = 0;
  const slow = new Set<number>();
  const staleSeconds: number[] = [];
  for (let t = 0; t < DURATION; t++) {
    if (PRICE_CHANGES.includes(t)) {
      version++;
      if (strategy !== 'ttl' && !(lost && t === LOST_CHANGE)) cached = null;
    }
    if (!cached || t >= cached.expires) {
      cached = { version, expires: strategy === 'delete' ? Infinity : t + ttl };
      dbReads++;
    }
    if (cached.version < version) {
      // How long ago the first change this copy is missing happened.
      const age = t - PRICE_CHANGES[cached.version] + 1;
      worst = Math.max(worst, age);
      if (age > 1) slow.add(cached.version);
      staleReads += 10;
      staleSeconds.push(t);
    }
  }
  return { dbReads, staleReads, worst, slowChanges: slow.size, staleSeconds };
}

export function invalidationSolved(strategy: Invalidation, ttl: number, lost: boolean) {
  const r = runInvalidation(strategy, ttl, lost);
  return lost && r.worst <= 60 && r.slowChanges <= 1 && r.dbReads <= 40;
}

/* ---------------------------------------------------------------- Failover */

export const BLIP = { at: 5, seconds: 2 };
export const FAILS_AT = 20;
export const RUN_SECONDS = 40;
const PROMOTE_SECONDS = 2;
/** Writes a second that can still reach the cut-off primary. */
const STRANDED_RATE = 5;

/**
 * Health checks run once a second. A short blip comes first; later the primary is cut off from the
 * controller and the standby while some clients can still reach it.
 */
export function runFailover(threshold: number, sync: boolean, fencing: boolean) {
  const falseFailover = threshold <= BLIP.seconds;
  const detectedAt = FAILS_AT + threshold;
  const promotedAt = detectedAt + PROMOTE_SECONDS;
  // A synchronous primary cannot confirm anything once it has lost its standby.
  const ackUntil = sync ? FAILS_AT : fencing ? detectedAt : RUN_SECONDS;
  return {
    falseFailover,
    detectedAt,
    promotedAt,
    ackUntil,
    downtime: promotedAt - FAILS_AT,
    lost: STRANDED_RATE * (ackUntil - FAILS_AT),
    splitWrites: STRANDED_RATE * Math.max(0, ackUntil - promotedAt),
  };
}

export function failoverSolved(threshold: number, sync: boolean, fencing: boolean) {
  const r = runFailover(threshold, sync, fencing);
  return !r.falseFailover && r.downtime <= 6 && r.splitWrites === 0;
}

/* ---------------------------------------------------------------- Write-ahead log */

export type WalMode = 'none' | 'every' | 'interval' | 'group';
export const CRASH_AFTER = 157;
const CHECKPOINT_EVERY = 40;

/** 157 payments arrive and then the power fails. */
export function runWal(mode: WalMode, batch: number) {
  const size = mode === 'every' ? 1 : mode === 'none' ? CHECKPOINT_EVERY : batch;
  const flushes = Math.floor(CRASH_AFTER / size);
  const durable = flushes * size;
  // Only group commit holds back the reply until the flush has happened.
  const confirmed = mode === 'group' ? durable : CRASH_AFTER;
  return {
    flushes,
    confirmed,
    durable,
    lost: confirmed - durable,
    unconfirmed: CRASH_AFTER - confirmed,
    replayed: mode === 'none' ? 0 : durable % CHECKPOINT_EVERY,
  };
}

export function walSolved(mode: WalMode, batch: number) {
  const r = runWal(mode, batch);
  return r.lost === 0 && r.flushes <= 40;
}
