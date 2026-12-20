import { createRng } from '../lib/random';

/* Autoscaling: one tick is a minute; each instance serves 100 requests per second. */
export const TRAFFIC = Array.from({ length: 60 }, (_, t) => (t < 15 ? 200 : t < 25 ? 200 + (t - 14) * 80 : t < 40 ? 1000 : t < 50 ? 1000 - (t - 39) * 80 : 200));

export function runAutoscale(min: number, max: number, targetPct: number, boot: number) {
  let ready = min;
  let booting: number[] = [];
  let dropped = 0;
  let total = 0;
  let instanceMinutes = 0;
  const capacity: number[] = [];
  TRAFFIC.forEach((load, t) => {
    ready += booting.filter((at) => at <= t).length;
    booting = booting.filter((at) => at > t);
    const desired = Math.max(min, Math.min(max, Math.ceil(load / (100 * (targetPct / 100)))));
    const have = ready + booting.length;
    if (desired > have) booting.push(...Array(desired - have).fill(t + boot));
    else if (desired < have) {
      // Cancel instances still booting first, then remove running ones.
      const extra = have - desired;
      const cancelled = Math.min(extra, booting.length);
      booting.splice(booting.length - cancelled, cancelled);
      ready -= extra - cancelled;
    }
    capacity.push(ready * 100);
    dropped += Math.max(0, load - ready * 100);
    total += load;
    instanceMinutes += ready + booting.length;
  });
  return { capacity, droppedShare: dropped / total, avgInstances: instanceMinutes / TRAFFIC.length };
}

/* Cache write policies over ten keys. */
export type WritePolicy = 'cache-aside' | 'write-through' | 'write-back';

export function runWrites(policy: WritePolicy, writePct: number, crash: boolean, seed = 6) {
  const rng = createRng(seed);
  const cache = new Set<number>();
  const dirty = new Set<number>();
  let dbWrites = 0;
  let lost = 0;
  let readMs = 0;
  let reads = 0;
  let writeMs = 0;
  let writes = 0;
  for (let op = 0; op < 400; op++) {
    if (crash && op === 250) {
      lost = dirty.size;
      dirty.clear();
      cache.clear();
    }
    const key = rng.int(10);
    if (rng.chance(writePct / 100)) {
      writes++;
      if (policy === 'write-back') {
        cache.add(key);
        dirty.add(key);
        writeMs += 1;
      } else {
        dbWrites++;
        writeMs += policy === 'write-through' ? 21 : 20;
        if (policy === 'write-through') cache.add(key);
        else cache.delete(key);
      }
    } else {
      reads++;
      readMs += cache.has(key) ? 1 : 20;
      cache.add(key);
    }
    if (policy === 'write-back' && op % 40 === 39) {
      dbWrites += dirty.size;
      dirty.clear();
    }
  }
  return { dbWrites, lost, writes, avgRead: reads ? readMs / reads : 0, avgWrite: writes ? writeMs / writes : 0 };
}

/* Dead-letter queue: messages 4 and 11 are poison; 7 and 15 fail twice then succeed. */
export function runDlq(maxAttempts: number, dlq: boolean) {
  const poison = new Set([4, 11]);
  const flaky = new Set([7, 15]);
  let processed = 0;
  let dead = 0;
  let lost = 0;
  let attempts = 0;
  let blockedAt: number | null = null;
  const status: ('ok' | 'dead' | 'lost' | 'waiting')[] = Array(20).fill('waiting');
  for (let id = 0; id < 20 && blockedAt === null; id++) {
    for (let attempt = 1; ; attempt++) {
      attempts++;
      const ok = !poison.has(id) && (!flaky.has(id) || attempt > 2);
      if (ok) {
        processed++;
        status[id] = 'ok';
        break;
      }
      if (maxAttempts === 0 && attempt >= 50) {
        blockedAt = id;
        break;
      }
      if (maxAttempts > 0 && attempt >= maxAttempts) {
        if (dlq) {
          dead++;
          status[id] = 'dead';
        } else {
          lost++;
          status[id] = 'lost';
        }
        break;
      }
    }
  }
  return { processed, dead, lost, attempts, blockedAt, status };
}

/* Bulkheads: 20 threads; checkout holds one for a tick, reports hold one for ten ticks when slow. */
export function runBulkhead(isolate: boolean, reportThreads: number, slow: boolean) {
  let reportBusy: number[] = [];
  let checkoutOk = 0;
  let checkoutAll = 0;
  let reportOk = 0;
  let reportAll = 0;
  for (let t = 0; t < 100; t++) {
    reportBusy = reportBusy.filter((end) => end > t);
    const reportLimit = isolate ? reportThreads : 20;
    for (let i = 0; i < 4; i++) {
      reportAll++;
      if (reportBusy.length < reportLimit) {
        reportBusy.push(t + (slow ? 10 : 1));
        reportOk++;
      }
    }
    // Checkout threads are released within the tick.
    const free = isolate ? 20 - reportThreads : 20 - reportBusy.length;
    checkoutAll += 8;
    checkoutOk += Math.max(0, Math.min(8, free));
  }
  return { checkout: checkoutOk / checkoutAll, reports: reportOk / reportAll };
}
