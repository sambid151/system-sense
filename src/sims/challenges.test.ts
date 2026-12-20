/**
 * Every simulation challenge must be (a) unsolved with its starting settings and
 * (b) solvable with the intended technique. These tests drive the pure models behind each sim.
 */
import { describe, expect, it } from 'vitest';
import { createRng } from '../lib/random';
import { evaluate, SCENARIOS, STARTER_DESIGN, type Design } from '../lib/buildModel';
import { assignKeys, imbalance, runCache } from './scaling';
import { challengeMet, createLbState, DEFAULT_CONFIG, distribution, lbTick, toggleServer, totalCapacity, type LbConfig } from './lbModel';
import { partitionLoads, quorumTrial } from './databases';
import { createRepl, replRead, replTick, replWrite, toggleFollower } from './replModel';
import { runAutoscale, runBulkhead, runDlq, runWrites } from './topicModels';
import { freshQ, logAssignment, queueStep, runDelivery, runQueue } from './queues';
import { runLimiter, runRetries, shedStep } from './resilience';
import { raftStep, runHeartbeats, runLease } from './coordination';
import { evaluateAlerts, makeTrace, runLatencies } from './observability';
import { bloomStats, BLOOM_WORDS, btreeKeys, insertBTree, runLsm } from './storage';
import { roundVotes, runPayments } from './transactions';
import { dnsFailover, loadPage, runCdn } from './edge';
import { runTcp, tcpSolved, TCP_CAPACITY, TCP_LOST, TCP_PACKETS, type TcpMode } from './tcpModel';
import { feedCost, runChat, shortIdStats } from './walkthroughs';
import { failoverSolved, invalidationSolved, runFailover, runInvalidation, runSessions, runWal, sessionsSolved, walSolved, type SessionMode } from './coreModels';

function runLb(patch: Partial<LbConfig>, ticks = 200, crashAt?: number) {
  const cfg = { ...DEFAULT_CONFIG, ...patch };
  const rng = createRng(7);
  let s = createLbState(cfg.servers);
  for (let t = 0; t < ticks; t++) {
    if (t === crashAt) s = toggleServer(s, 1);
    s = lbTick(s, cfg, rng);
  }
  return { s, cfg };
}

describe('load balancing model', () => {
  const slow = { slowServer: true };

  it('challenge: not met by default or by round robin / random, met by least connections', () => {
    const def = runLb({});
    expect(challengeMet(def.s, def.cfg)).toBe(false);
    for (const algorithm of ['round-robin', 'random'] as const) {
      const r = runLb({ ...slow, algorithm });
      expect(challengeMet(r.s, r.cfg), algorithm).toBe(false);
    }
    const best = runLb({ ...slow, algorithm: 'least-conn' });
    expect(best.cfg.rate).toBeGreaterThanOrEqual(0.7 * totalCapacity(best.cfg));
    expect(challengeMet(best.s, best.cfg)).toBe(true);
  });

  it('conserves requests: completed + failed + waiting equals arrivals', () => {
    const { s } = runLb({ ...slow, algorithm: 'random', rate: 60 }, 200, 50);
    const waiting = s.servers.reduce((a, sv) => a + sv.queue.length, 0);
    expect(s.completed + s.failed + waiting).toBe(1200);
    expect(distribution(s).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });

  it('health checks limit failures after a crash; without them they keep growing', () => {
    const checked = runLb({ algorithm: 'round-robin' }, 200, 50).s;
    const unchecked = runLb({ algorithm: 'round-robin', healthChecks: false }, 200, 50).s;
    expect(checked.failed).toBeGreaterThan(0);
    expect(checked.failed).toBeLessThan(unchecked.failed / 3);
    expect(checked.servers[1].inRotation).toBe(false);
  });

  it('least connections without health checks is drawn to the dead server', () => {
    const lc = runLb({ algorithm: 'least-conn', healthChecks: false }, 200, 50).s;
    const rr = runLb({ algorithm: 'round-robin', healthChecks: false }, 200, 50).s;
    expect(lc.failed).toBeGreaterThan(rr.failed);
  });
});

describe('scaling', () => {
  it('cache: LRU cannot reach 55% with ≤6 slots under scans, LFU can', () => {
    for (const s of [2, 3, 4, 5, 6]) {
      expect(runCache(s, 'lru', true, 300)).toBeLessThan(0.55);
      expect(runCache(s, 'fifo', true, 300)).toBeLessThan(0.55);
    }
    expect(runCache(6, 'lfu', true, 300)).toBeGreaterThanOrEqual(0.55);
  });
  it('consistent hashing: modulo moves most keys, ring with vnodes moves few and balances', () => {
    const nodes = (n: number) => Array.from({ length: n }, (_, i) => `node-${i + 1}`);
    const moved = (method: 'ring' | 'modulo', v: number) => {
      const a = assignKeys(nodes(5), v, method);
      const b = assignKeys(nodes(6), v, method);
      return b.filter((o, i) => o !== a[i]).length / a.length;
    };
    expect(moved('modulo', 1)).toBeGreaterThan(0.5);
    expect(moved('ring', 150)).toBeLessThan(0.25);
    expect(imbalance(assignKeys(nodes(6), 150, 'ring'), nodes(6))).toBeLessThanOrEqual(1.25);
    expect(imbalance(assignKeys(nodes(6), 1, 'ring'), nodes(6))).toBeGreaterThan(1.25);
  });
});

describe('topic labs', () => {
  it('autoscaling: defaults drop requests; headroom solves it', () => {
    expect(runAutoscale(2, 8, 90, 5).droppedShare).toBeGreaterThan(0.01);
    const found = [6, 7, 8, 9, 10].some((min) => [14, 18, 22].some((max) => [40, 50, 60].some((target) => [4, 5].some((boot) => {
      const r = runAutoscale(min, max, target, boot);
      return r.droppedShare <= 0.01 && r.avgInstances <= 12;
    }))));
    expect(found).toBe(true);
  });
  it('write policies: only write-through survives a crash with warm reads', () => {
    const ok = (p: 'cache-aside' | 'write-through' | 'write-back') => {
      const r = runWrites(p, 50, true);
      return r.lost === 0 && r.avgRead <= 4;
    };
    expect(ok('cache-aside')).toBe(false);
    expect(ok('write-back')).toBe(false);
    expect(ok('write-through')).toBe(true);
    expect(runWrites('write-back', 50, false).dbWrites).toBeLessThan(runWrites('write-through', 50, false).dbWrites);
  });
  it('dead letters: unlimited blocks, no DLQ loses, 3 attempts with a DLQ works', () => {
    expect(runDlq(0, false).blockedAt).toBe(4);
    expect(runDlq(3, false).lost).toBe(2);
    expect(runDlq(2, true).processed).toBeLessThan(18);
    expect(runDlq(3, true)).toMatchObject({ processed: 18, dead: 2, lost: 0, blockedAt: null });
  });
  it('bulkheads: a shared pool starves checkout; a bounded report pool does not', () => {
    expect(runBulkhead(false, 16, true).checkout).toBeLessThan(0.99);
    expect(runBulkhead(true, 16, true).checkout).toBeLessThan(0.99);
    expect(runBulkhead(true, 10, true).checkout).toBeGreaterThanOrEqual(0.99);
  });
});

describe('replication model', () => {
  const setup = () => {
    const rng = createRng(11);
    return { rng, s: replWrite(createRepl(2), 1500, rng, true) };
  };

  it('follower reads right after a save are stale; read-your-writes is not', () => {
    const a = setup();
    expect(replRead(a.s, 'followers', a.rng).stale).toBe(1);
    const b = setup();
    expect(replRead(b.s, 'read-your-writes', b.rng).stale).toBe(0);
  });

  it('followers catch up after the lag, and an offline one only after it returns', () => {
    const { rng } = setup();
    let { s } = setup();
    s = toggleFollower(s, 1);
    for (let i = 0; i < 30; i++) s = replTick(s, 'followers', 0, 1500, rng);
    expect(s.followers.map((f) => f.version)).toEqual([2, 1]);
    s = toggleFollower(s, 1);
    for (let i = 0; i < 6; i++) s = replTick(s, 'followers', 0, 1500, rng);
    expect(s.followers[1].version).toBe(2);
  });
});

describe('databases', () => {
  it('quorums: R+W ≤ N is stale, majority quorums survive a failure', () => {
    expect(quorumTrial(3, 1, 1, 0, 100).stale).toBeGreaterThan(0);
    const ok = quorumTrial(3, 2, 2, 1, 100);
    expect(ok.writeOk && ok.readOk && ok.stale === 0).toBe(true);
  });
  it('partitioning: range is skewed, hash + salting balances', () => {
    expect(partitionLoads('range', 6, true, 1).ratio).toBeGreaterThan(1.5);
    expect(partitionLoads('hash', 6, true, 1).ratio).toBeGreaterThan(1.5);
    const best = Math.min(...Array.from({ length: 11 }, (_, i) => partitionLoads('hash', 6, true, i + 2).ratio));
    expect(best).toBeLessThanOrEqual(1.5);
  });
});

describe('queues', () => {
  it('queue buffer: 2 workers drop messages; 4 workers with room survive', () => {
    expect(runQueue(2, 20).drops).toBeGreaterThan(0);
    const ok = runQueue(4, 80);
    expect(ok.drops).toBe(0);
    expect(ok.maxWait).toBeLessThanOrEqual(30);
    expect(runQueue(3, 200).maxWait).toBeGreaterThan(30);
  });
  it('queue buffer: every message is consumed, waiting or dropped; an outage stops consumption', () => {
    let s = freshQ();
    for (let i = 0; i < 150; i++) s = queueStep(s, 3, 30, { producer: 1.5, perWorker: 0.6, down: i > 100 });
    expect(s.consumed + s.queue.length + s.drops).toBe(s.produced);
    const before = s.consumed;
    s = queueStep(s, 3, 30, { producer: 1, perWorker: 0.6, down: true });
    expect(s.consumed).toBe(before);
  });
  it('delivery: at-least-once duplicates, dedupe fixes it', () => {
    const alo = runDelivery('at-least-once', 0.25, 50);
    expect(alo.filter((r) => r === 'dup').length).toBeGreaterThan(0);
    const eo = runDelivery('effectively-once', 0.25, 50);
    expect(eo.every((r) => r === 'ok')).toBe(true);
    expect(runDelivery('at-most-once', 0.25, 50).some((r) => r === 'lost')).toBe(true);
  });
  it('partitioned log: idle consumers at start, 9×9 works', () => {
    expect(logAssignment(4, 6).idle).toBeGreaterThan(0);
    const ok = logAssignment(9, 9);
    expect(ok.idle + ok.lagGrowth).toBe(0);
  });
});

describe('resilience', () => {
  it('rate limiter: fixed window lets the boundary burst through; another setting stops it', () => {
    const fixed = runLimiter('fixed-window', 10, 10, 10);
    expect(fixed.worst).toBeGreaterThan(12);
    const candidates = [
      ...Array.from({ length: 19 }, (_, i) => runLimiter('sliding-log', i + 2, 0, 0)),
      ...Array.from({ length: 400 }, (_, i) => runLimiter('token-bucket', 0, (i % 20) + 1, Math.floor(i / 20) + 1)),
    ];
    expect(candidates.some((r) => r.worst <= 12 && r.steadyShare >= 0.8)).toBe(true);
  });
  it('load shedding: accepting everything collapses, dropping expired work keeps goodput', () => {
    const run = (policy: 'none' | 'deadline' | 'bounded-queue') => {
      let s = { tick: 0, queue: [] as number[], acc: 0, good: [] as number[], rejected: 0 };
      for (let i = 0; i < 150; i++) s = shedStep(s, 200, policy, 100);
      return (s.good.reduce((a, b) => a + b, 0) / s.good.length / 10) * 100;
    };
    expect(run('none')).toBeLessThan(85);
    expect(run('deadline')).toBeGreaterThanOrEqual(85);
    expect(run('bounded-queue')).toBeGreaterThanOrEqual(85);
  });
  it('retries: naive retries hammer the service; a breaker fixes it', () => {
    const naive = runRetries({ retries: 3, backoff: false, jitter: false, breaker: false });
    expect(naive.outageCallRatio).toBeGreaterThan(0.3);
    const good = runRetries({ retries: 3, backoff: true, jitter: true, breaker: true });
    expect(good.outageCallRatio).toBeLessThanOrEqual(0.3);
    expect(good.recoverySeconds).toBeLessThanOrEqual(3);
  });
});

describe('coordination', () => {
  it('failure detection: default raises false alarms, a tuned setting works', () => {
    const def = runHeartbeats(1, 1.5, 3);
    expect(def.falseAlarms.length > 0 || def.detectionSeconds > 4).toBe(true);
    let found = false;
    for (let i = 2; i <= 30 && !found; i++)
      for (let t = 5; t <= 100 && !found; t++) {
        const r = runHeartbeats(i / 10, t / 10, 3);
        if (r.falseAlarms.length === 0 && r.detectionSeconds <= 4) found = true;
      }
    expect(found).toBe(true);
  });
  it('raft: fixed timeouts split forever, randomised timeouts elect quickly', () => {
    const elect = (randomized: boolean) => {
      const rng = createRng(21);
      let s = {
        nodes: Array.from({ length: 5 }, (_, id) => ({ id, role: (id === 0 ? 'down' : 'follower') as 'down' | 'follower', term: 1, votedFor: 0 as number | null, votes: 0, timer: randomized ? 15 + rng.int(16) : 15 })),
        tick: 0,
        crashedTerm: 1,
        log: [],
        inflight: [] as [number, number, number][],
      };
      for (let i = 0; i < 400; i++) {
        s = raftStep(s as never, randomized, rng) as typeof s;
        const leader = s.nodes.find((n) => (n.role as string) === 'leader');
        if (leader) return leader.term;
      }
      return Infinity;
    };
    expect(elect(false)).toBe(Infinity);
    expect(elect(true)).toBeLessThanOrEqual(3);
  });
  it('leases: pause beyond lease corrupts without fencing, safe with it', () => {
    expect(runLease(10, 15, false).corrupted).toBe(true);
    const fenced = runLease(10, 15, true);
    expect(fenced.lockStolen && !fenced.corrupted).toBe(true);
  });
});

describe('observability', () => {
  it('percentiles: fan-out ruins p99, hedging fixes it', () => {
    expect(runLatencies(10, 2, false).p99).toBeGreaterThan(250);
    expect(runLatencies(10, 2, true).p99).toBeLessThanOrEqual(250);
  });
  it('tracing: the culprit is the slowest database span', () => {
    for (let seed = 1; seed < 20; seed++) {
      const { spans, culprit } = makeTrace(seed);
      const dbSpans = spans.filter((s) => s.name.includes('database'));
      const slowest = dbSpans.reduce((a, b) => (b.duration > a.duration ? b : a));
      expect(culprit).toBe(slowest.id);
    }
  });
  it('SLO alerts: no static threshold works, multi-window burn rate does', () => {
    for (let t = 1; t <= 50; t++) expect(evaluateAlerts('threshold', t / 10).results.every((r) => r.correct)).toBe(false);
    expect(evaluateAlerts('single-burn', 1).results.every((r) => r.correct)).toBe(false);
    expect(evaluateAlerts('multi-burn', 1).results.every((r) => r.correct)).toBe(true);
  });
});

describe('storage', () => {
  it('B-tree: random or 50/50 splits leave pages emptier than 85%; sequential + append-aware fills them', () => {
    for (const cap of [3, 4, 5, 6, 7, 8]) {
      expect(insertBTree(btreeKeys('random', 40), cap, 'half').fill).toBeLessThan(0.85);
      expect(insertBTree(btreeKeys('sequential', 40), cap, 'half').fill).toBeLessThan(0.85);
    }
    expect(insertBTree(btreeKeys('sequential', 40), 4, 'rightmost').fill).toBeGreaterThanOrEqual(0.85);
    const r = insertBTree(btreeKeys('random', 40), 4, 'half');
    const flat = r.leaves.flat();
    expect(flat).toEqual([...flat].sort((a, b) => a - b));
    expect(flat.length).toBe(40);
  });
  it('LSM: no compaction fails, compaction + Bloom filters passes', () => {
    const none = runLsm(300, 10, 'none', true);
    expect(none.readAmp <= 1.5 && none.writeAmp <= 4).toBe(false);
    const ok = (['size-tiered', 'leveled'] as const).some((s) => [5, 10, 15, 20, 25, 30, 40, 50].some((m) => {
      const r = runLsm(300, m, s, true);
      return r.readAmp <= 1.5 && r.writeAmp <= 4;
    }));
    expect(ok).toBe(true);
    expect(runLsm(300, 10, 'size-tiered', false).readAmp).toBeGreaterThan(1.5);
  });
  it('Bloom filter: 64 bits with k=4 meets 5%, k=1 does not', () => {
    const items = BLOOM_WORDS.slice(0, 10);
    expect(bloomStats(items, 64, 4).theoretical).toBeLessThanOrEqual(0.05);
    expect(bloomStats(items, 64, 1).theoretical).toBeGreaterThan(0.05);
    expect(bloomStats(items, 32, 1).theoretical).toBeGreaterThan(0.05);
  });
});

describe('transactions', () => {
  it('2PC: early rounds include a failing vote', () => {
    const rounds = [1, 2, 3, 4].map(roundVotes);
    expect(rounds.some((v) => v.some((x) => x !== 'yes'))).toBe(true);
    expect(roundVotes(1).some((x) => x !== 'yes')).toBe(true);
  });
  it('payments: no fixes go wrong, both fixes are clean', () => {
    const bad = runPayments({ idempotencyKey: false, outbox: false, responseLoss: 0.25, crash: 0.15, seed: 2 });
    expect(bad.doubleCharges + bad.lostEvents).toBeGreaterThan(0);
    for (let seed = 1; seed < 10; seed++) {
      const good = runPayments({ idempotencyKey: true, outbox: true, responseLoss: 0.25, crash: 0.15, seed });
      expect(good.doubleCharges + good.lostEvents).toBe(0);
    }
  });
});

describe('edge', () => {
  it('CDN: short TTL misses, long TTL alone is stale, long TTL + purge wins', () => {
    const short = runCdn(30, false);
    expect(short.hitRatio).toBeLessThan(0.95);
    const long = runCdn(300, false);
    expect(long.staleRatio).toBeGreaterThan(0.01);
    const best = runCdn(3600, true);
    expect(best.hitRatio).toBeGreaterThanOrEqual(0.95);
    expect(best.staleRatio).toBeLessThanOrEqual(0.01);
  });
  it('DNS: defaults are too slow; low TTL with quick checks works', () => {
    expect(dnsFailover(300, 30, 3).t95).toBeGreaterThan(90);
    const ok = dnsFailover(30, 10, 3);
    expect(ok.t95).toBeLessThanOrEqual(90);
    expect(ok.queryLoad).toBeLessThanOrEqual(4000);
  });
  it('head-of-line: only HTTP/3 beats 150 ms under loss', () => {
    expect(loadPage('h1-single', 1, true).ready).toBeGreaterThan(150);
    for (let p = 2; p <= 6; p++) expect(loadPage('h1-pool', p, true).ready).toBeGreaterThan(150);
    expect(loadPage('h2', 1, true).ready).toBeGreaterThan(150);
    expect(loadPage('h3', 1, true).ready).toBeLessThanOrEqual(150);
    expect(loadPage('h2', 1, false).ready).toBeLessThanOrEqual(150);
  });
});

describe('lost packet lab', () => {
  const windows = Array.from({ length: 32 }, (_, i) => i + 1);
  const solves = (mode: TcpMode, size: number, loss = true) => tcpSolved(runTcp(mode, size, loss), loss);

  it('starts unsolved, and neither UDP nor waiting for timeouts can solve it', () => {
    expect(solves('timeout', 4)).toBe(false);
    for (const size of windows) {
      expect(solves('udp', size), `udp ${size}`).toBe(false);
      expect(solves('timeout', size), `timeout ${size}`).toBe(false);
    }
  });

  it('is solved by fast retransmit with a suitable window, and only with loss on', () => {
    expect(solves('fast', 16)).toBe(true);
    expect(solves('fast', 2)).toBe(false);
    expect(solves('fast', 32)).toBe(false);
    expect(solves('fast', 16, false)).toBe(false);
  });

  it('TCP delivers everything at every window size, UDP leaves gaps', () => {
    for (const mode of ['timeout', 'fast'] as const)
      for (const size of windows)
        for (const loss of [true, false]) expect(runTcp(mode, size, loss).complete, `${mode} ${size} ${loss}`).toBe(true);
    const udp = runTcp('udp', 16, true);
    expect(udp.packets.filter((p) => p === 'missing')).toHaveLength(TCP_LOST.length);
    expect(udp.resent).toBe(0);
    expect(runTcp('udp', 16, false).complete).toBe(true);
  });

  it('resends exactly the lost packets when the window fits the path', () => {
    const r = runTcp('fast', 16, true);
    expect(r.resent).toBe(TCP_LOST.length);
    expect(r.packets.flatMap((p, i) => (p === 'resent' ? [i + 1] : []))).toEqual(TCP_LOST);
    expect(r.packets).toHaveLength(TCP_PACKETS);
  });

  it('a window larger than the path drops packets even without loss', () => {
    expect(runTcp('fast', TCP_CAPACITY, false).dropped).toBe(0);
    expect(runTcp('fast', 32, false).dropped).toBeGreaterThan(0);
  });

  it('fast retransmit beats the timer', () => {
    expect(runTcp('fast', 8, true).time).toBeLessThan(runTcp('timeout', 8, true).time);
  });
});

describe('walkthroughs', () => {
  it('short IDs: random 7 chars collides, counter is safe', () => {
    expect(shortIdStats('random', 62, 7, 1e8).pAny).toBeGreaterThan(0.5);
    const c = shortIdStats('counter', 62, 7, 1e8);
    expect(c.pAny).toBe(0);
    expect(c.lookups).toBe(0);
    expect(shortIdStats('random-check', 62, 7, 1e8).lookups).toBeGreaterThan(0);
  });
  it('feed: push and pull fail, hybrid passes', () => {
    const ok = (s: ReturnType<typeof feedCost>) => s.peakWrites <= 1e6 && s.readMs <= 50;
    expect(ok(feedCost('push', 1e7, 1e4))).toBe(false);
    expect(ok(feedCost('pull', 1e7, 1e4))).toBe(false);
    expect(ok(feedCost('hybrid', 1e7, 1e4))).toBe(true);
    expect(ok(feedCost('hybrid', 1e7, 1e2))).toBe(false);
  });
  it('chat: plain delivery breaks, acks + sequence + inbox is perfect', () => {
    const plain = runChat({ acks: false, sequence: false, inbox: false, drop: 0.2, seed: 2 });
    expect(plain.lost + plain.duplicates > 0 || plain.outOfOrder).toBe(true);
    for (let seed = 1; seed < 10; seed++) {
      const r = runChat({ acks: true, sequence: true, inbox: true, drop: 0.2, seed });
      expect(r.lost + r.duplicates).toBe(0);
      expect(r.outOfOrder).toBe(false);
    }
  });
});

describe('build a system', () => {
  it('starter design fails every scenario, and each scenario has a solution in range', () => {
    for (const s of SCENARIOS) {
      expect(evaluate(STARTER_DESIGN, s).solved, s.id).toBe(false);
      let solution: Design | null = null;
      search: for (const cdn of [false, true])
        for (const queue of [false, true])
          for (let lb = 2; lb <= 4; lb++)
            for (let app = 2; app <= 60; app += 2)
              for (const cacheGb of [0, 8, 16, 32, 64])
                for (let shards = 1; shards <= 8; shards++)
                  for (let rep = 1; rep <= 4; rep++) {
                    const d = { cdn, queue, loadBalancers: lb, appServers: app, cacheGb, dbShards: shards, readReplicas: rep };
                    if (evaluate(d, s).solved) {
                      solution = d;
                      break search;
                    }
                  }
      expect(solution, s.id).not.toBeNull();
    }
  });
});

describe('sessions lab', () => {
  const modes: SessionMode[] = ['memory', 'sticky', 'shared', 'token'];

  it('only a shared store meets the whole challenge, and it starts unsolved', () => {
    expect(sessionsSolved('memory', false, false, false)).toBe(false);
    expect(modes.filter((m) => sessionsSolved(m, true, true, true))).toEqual(['shared']);
  });

  it('shows why each other choice fails', () => {
    expect(runSessions('memory', false, false).loggedOut).toBeGreaterThan(0);
    expect(runSessions('sticky', true, true).loggedOut).toBe(20);
    expect(runSessions('sticky', true, true).busiest).toBeGreaterThan(1.3);
    expect(runSessions('token', true, true)).toMatchObject({ loggedOut: 0, revocable: false });
  });
});

describe('invalidation lab', () => {
  const ttls = Array.from({ length: 60 }, (_, i) => (i + 1) * 5);

  it('starts unsolved, and neither TTL alone nor delete alone can solve it', () => {
    expect(invalidationSolved('ttl', 60, true)).toBe(false);
    for (const ttl of ttls) {
      expect(invalidationSolved('ttl', ttl, true), `ttl ${ttl}`).toBe(false);
      expect(invalidationSolved('delete', ttl, true)).toBe(false);
    }
  });

  it('delete plus TTL solves it', () => {
    expect(invalidationSolved('both', 60, true)).toBe(true);
    expect(runInvalidation('delete', 60, true).worst).toBeGreaterThan(60);
    expect(runInvalidation('delete', 60, false).staleReads).toBe(0);
  });
});

describe('failover lab', () => {
  it('starts unsolved; it needs a patient enough check and no second writer', () => {
    expect(failoverSolved(1, false, false)).toBe(false);
    expect(failoverSolved(3, false, false)).toBe(false);
    expect(failoverSolved(3, false, true)).toBe(true);
    expect(failoverSolved(4, true, false)).toBe(true);
    expect(failoverSolved(2, true, true)).toBe(false);
    expect(failoverSolved(5, true, true)).toBe(false);
  });

  it('loses writes only when replication is asynchronous', () => {
    expect(runFailover(3, false, true).lost).toBeGreaterThan(0);
    expect(runFailover(3, true, true).lost).toBe(0);
    expect(runFailover(3, false, false).splitWrites).toBeGreaterThan(0);
  });
});

describe('write-ahead log lab', () => {
  const batches = Array.from({ length: 19 }, (_, i) => i + 2);

  it('starts unsolved and only group commit can solve it', () => {
    expect(walSolved('interval', 10)).toBe(false);
    expect(walSolved('none', 10)).toBe(false);
    expect(walSolved('every', 10)).toBe(false);
    for (const b of batches) expect(walSolved('interval', b), `interval ${b}`).toBe(false);
    expect(walSolved('group', 4)).toBe(true);
  });

  it('never loses a confirmed commit when each is flushed first', () => {
    expect(runWal('every', 1).lost).toBe(0);
    for (const b of batches) expect(runWal('group', b).lost).toBe(0);
  });
});
