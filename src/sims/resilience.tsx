import { useMemo, useState } from 'react';
import type { SimProps } from '../types';
import { createRng } from '../lib/random';
import { ActionButton, AxisLabels, Outcome, Segmented, SimShell, Slider, Toggle, useChallenge, useTicker } from './kit';

/* ---------------------------------------------------------------- Rate limiting */

export type LimiterAlgo = 'fixed-window' | 'sliding-log' | 'token-bucket';

export interface LimiterRequest {
  t: number;
  steady: boolean;
}

/** 4 s of steady traffic at 6 req/s plus a 20-request burst straddling the 1 s window boundary. */
export const LIMITER_TRAFFIC: LimiterRequest[] = (() => {
  const reqs: LimiterRequest[] = [];
  for (let i = 0; i < 24; i++) reqs.push({ t: i / 6 + 0.05, steady: true });
  for (let i = 0; i < 10; i++) reqs.push({ t: 0.9 + i * 0.009, steady: false });
  for (let i = 0; i < 10; i++) reqs.push({ t: 1.0 + i * 0.009, steady: false });
  return reqs.sort((a, b) => a.t - b.t);
})();

export function runLimiter(algo: LimiterAlgo, limit: number, capacity: number, refill: number) {
  const admitted: boolean[] = [];
  const log: number[] = [];
  let tokens = capacity;
  let lastT = 0;
  for (const r of LIMITER_TRAFFIC) {
    let ok = false;
    if (algo === 'fixed-window') {
      const w = Math.floor(r.t);
      ok = log.filter((t) => Math.floor(t) === w).length < limit;
    } else if (algo === 'sliding-log') {
      ok = log.filter((t) => t > r.t - 1).length < limit;
    } else {
      tokens = Math.min(capacity, tokens + (r.t - lastT) * refill);
      lastT = r.t;
      if (tokens >= 1) {
        tokens -= 1;
        ok = true;
      }
    }
    if (ok) log.push(r.t);
    admitted.push(ok);
  }
  // Worst 1-second span of admitted requests.
  let worst = 0;
  for (const start of log) worst = Math.max(worst, log.filter((t) => t >= start && t < start + 1).length);
  const steadyTotal = LIMITER_TRAFFIC.filter((r) => r.steady).length;
  const steadyOk = LIMITER_TRAFFIC.filter((r, i) => r.steady && admitted[i]).length;
  return { admitted, worst, steadyShare: steadyOk / steadyTotal };
}

export function RateLimiterSim({ onSolve }: SimProps) {
  const [algo, setAlgo] = useState<LimiterAlgo>('fixed-window');
  const [limit, setLimit] = useState(10);
  const [capacity, setCapacity] = useState(10);
  const [refill, setRefill] = useState(10);
  const { admitted, worst, steadyShare } = useMemo(() => runLimiter(algo, limit, capacity, refill), [algo, limit, capacity, refill]);
  const solved = useChallenge(worst <= 12 && steadyShare >= 0.8, onSolve);

  return (
    <SimShell
      challenge="Never let more than 12 requests through in any 1-second span, while still letting through at least 80% of the normal steady traffic."
      solved={solved}
      onReset={() => { setAlgo('fixed-window'); setLimit(10); setCapacity(10); setRefill(10); }}
      controls={
        <>
          <Segmented
            label="Algorithm"
            value={algo}
            onChange={setAlgo}
            options={[
              { value: 'fixed-window', label: 'Fixed window' },
              { value: 'sliding-log', label: 'Sliding window' },
              { value: 'token-bucket', label: 'Token bucket' },
            ]}
          />
          {algo === 'token-bucket' ? (
            <>
              <Slider label="Bucket size (burst)" value={capacity} min={1} max={20} onChange={setCapacity} />
              <Slider label="Refill rate" value={refill} min={1} max={20} onChange={setRefill} format={(v) => `${v}/s`} />
            </>
          ) : (
            <Slider label="Limit per window" value={limit} min={2} max={20} onChange={setLimit} format={(v) => `${v} / 1 s`} />
          )}
        </>
      }
      metrics={[
        { label: 'Worst 1 s span', value: worst, tone: worst <= 12 ? 'good' : 'bad' },
        { label: 'Steady traffic let in', value: `${(steadyShare * 100).toFixed(0)}%`, tone: steadyShare >= 0.8 ? 'good' : 'bad' },
        { label: 'Allowed', value: admitted.filter(Boolean).length },
        { label: 'Rejected (429)', value: admitted.filter((a) => !a).length },
      ]}
      hint="The burst is two groups of 10 requests at 0.90–0.99 s and 1.00–1.09 s, either side of the fixed window's boundary at 1 s."
    >
      {/* The chart stretches to its box. Non-scaling round-capped lines keep each request a true dot at any width. */}
      <svg viewBox="0 0 600 100" preserveAspectRatio="none" className="h-28 w-full rounded-xl bg-surface-2" role="img" aria-label="Request timeline">
        {[0, 1, 2, 3, 4].map((s) => (
          <line key={s} x1={20 + s * 140} x2={20 + s * 140} y1={10} y2={95} stroke="var(--border)" vectorEffect="non-scaling-stroke" />
        ))}
        {LIMITER_TRAFFIC.map((r, i) => {
          const burstRow = r.steady ? 0 : (i % 5) * 9;
          return (
            <line
              key={i}
              x1={20 + r.t * 140}
              x2={20 + r.t * 140}
              y1={r.steady ? 28 : 52 + burstRow}
              y2={r.steady ? 28 : 52 + burstRow}
              stroke={admitted[i] ? 'var(--accent)' : 'var(--danger)'}
              strokeWidth={8}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              opacity={0.9}
            />
          );
        })}
      </svg>
      <AxisLabels labels={[0, 1, 2, 3, 4].map((s) => ({ at: (20 + s * 140) / 600, text: `${s}s` }))} />
      <p className="mt-1 text-xs text-muted">Top row: steady traffic. Rows below: the burst. Green: allowed. Red: rejected.</p>
      <Outcome>
        {worst > 12
          ? algo === 'fixed-window'
            ? 'The counter resets at each window boundary, so two bursts either side of it both get through.'
            : 'The burst allowance is large enough that more than 12 requests pass within one second.'
          : steadyShare < 0.8
            ? 'The limit is strict enough to stop the burst, but it also rejects too much normal traffic.'
            : 'The burst is held back while ordinary traffic still gets through.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Load shedding */

export type ShedPolicy = 'none' | 'bounded-queue' | 'deadline';
const SHED_CAPACITY = 10; // per 100 ms tick = 100 req/s
const DEADLINE = 10; // ticks = 1 s

interface ShedState {
  tick: number;
  queue: number[];
  acc: number;
  good: number[];
  rejected: number;
}

const freshShed = (): ShedState => ({ tick: 0, queue: [], acc: 0, good: [], rejected: 0 });

export function shedStep(s: ShedState, loadPct: number, policy: ShedPolicy, maxQueue: number): ShedState {
  let queue = [...s.queue];
  let acc = s.acc + (SHED_CAPACITY * loadPct) / 100;
  let rejected = s.rejected;
  while (acc >= 1) {
    acc -= 1;
    if (policy === 'bounded-queue' && queue.length >= maxQueue) rejected++;
    else queue.push(s.tick);
  }
  if (policy === 'deadline') {
    const before = queue.length;
    queue = queue.filter((t) => s.tick - t < DEADLINE);
    rejected += before - queue.length;
  }
  let good = 0;
  for (let i = 0; i < SHED_CAPACITY && queue.length; i++) {
    const t = queue.shift()!;
    if (s.tick - t < DEADLINE) good++;
  }
  return { tick: s.tick + 1, queue, acc, good: [...s.good, good].slice(-50), rejected };
}

export function LoadSheddingSim({ onSolve }: SimProps) {
  const [load, setLoad] = useState(200);
  const [policy, setPolicy] = useState<ShedPolicy>('none');
  const [maxQueue, setMaxQueue] = useState(200);
  const [s, setS] = useState(freshShed);
  const [running, setRunning] = useState(false);

  const advance = () => setS((p) => shedStep(p, load, policy, maxQueue));
  useTicker(advance, 80, running);
  const reset = () => setS(freshShed());

  const goodput = s.good.length ? (s.good.reduce((a, b) => a + b, 0) / s.good.length / SHED_CAPACITY) * 100 : 0;
  const oldest = s.queue.length ? (s.tick - s.queue[0]) / 10 : 0;
  const solved = useChallenge(load >= 200 && s.tick >= 100 && goodput >= 85, onSolve);

  return (
    <SimShell
      challenge="At 2× overload or more, keep goodput (requests answered within the 1-second deadline) at 85% of capacity or better."
      solved={solved}
      running={running}
      onToggle={() => setRunning((r) => !r)}
      onReset={reset}
      status={s.tick < 100 ? 'Warming up… goodput is measured over the last 5 seconds.' : undefined}
      controls={
        <>
          <Slider label="Incoming load" value={load} min={50} max={300} step={10} onChange={setLoad} format={(v) => `${v}% of capacity`} />
          <Segmented
            label="Overload policy"
            value={policy}
            onChange={(v) => { setPolicy(v); reset(); }}
            options={[
              { value: 'none', label: 'Accept everything' },
              { value: 'bounded-queue', label: 'Bounded queue' },
              { value: 'deadline', label: 'Drop expired' },
            ]}
          />
          {policy === 'bounded-queue' && <Slider label="Max queue length" value={maxQueue} min={10} max={500} step={10} onChange={(v) => { setMaxQueue(v); reset(); }} />}
          <ActionButton variant="secondary" onClick={advance} disabled={running}>Step 100 ms</ActionButton>
        </>
      }
      metrics={[
        { label: 'Goodput', value: `${goodput.toFixed(0)}%`, tone: goodput >= 85 ? 'good' : goodput >= 40 ? 'warn' : 'bad' },
        { label: 'Queue length', value: s.queue.length },
        { label: 'Oldest waiting', value: `${oldest.toFixed(1)} s`, tone: oldest > 1 ? 'bad' : 'good' },
        { label: 'Shed (fast fail)', value: s.rejected },
      ]}
      hint="The server can finish 100 requests a second. A response that arrives after 1 s is useless: the user has already given up."
    >
      <div className="flex h-40 items-end gap-0.5 rounded-xl bg-surface-2 p-2">
        {s.good.map((g, i) => (
          <div key={i} className="flex-1 rounded-t bg-accent transition-all" style={{ height: `${(g / SHED_CAPACITY) * 100}%` }} />
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">Green bars: useful responses per 100 ms (full height = all capacity doing useful work).</p>
      <Outcome>
        {s.tick === 0
          ? 'Press Run or Step to send traffic.'
          : oldest > 1
            ? 'Requests wait longer than their 1-second deadline, so the server is finishing work nobody is waiting for.'
            : load <= 100
              ? 'Demand is within capacity, so every request is served on time.'
              : 'Demand exceeds capacity, but the waiting line stays short and the server does useful work.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Retries & circuit breakers */

export interface RetryConfig {
  retries: number;
  backoff: boolean;
  jitter: boolean;
  breaker: boolean;
}

export const RETRY_TICKS = 300; // 30 s at 100 ms
const BASE = 10; // new requests per tick
const CAP = 15; // downstream capacity per tick
const OUTAGE: [number, number] = [50, 100];

export function runRetries(cfg: RetryConfig, seed = 4) {
  const rng = createRng(seed);
  const scheduled = new Map<number, number[]>(); // tick -> attempt numbers due
  const load: number[] = [];
  const success: number[] = [];
  let breaker: 'closed' | 'open' | 'half-open' = 'closed';
  let openUntil = -1;
  let outageCalls = 0;
  const recent: number[] = [];
  for (let t = 0; t < RETRY_TICKS; t++) {
    if (breaker === 'open' && t >= openUntil) breaker = 'half-open';
    const due = scheduled.get(t) ?? [];
    scheduled.delete(t);
    const attempts = [...Array(BASE).fill(0), ...due] as number[];
    // Closed: everything goes through. Half-open: a single probe. Open: nothing (fail fast).
    const sent = breaker === 'closed' ? attempts.length : breaker === 'half-open' ? 1 : 0;
    const outage = t >= OUTAGE[0] && t < OUTAGE[1];
    if (outage) outageCalls += sent;
    const pOk = outage ? 0 : sent <= CAP ? 0.99 : (CAP / sent) * 0.9;
    let ok = 0;
    attempts.forEach((n, idx) => {
      if (idx >= sent) return; // rejected by the open breaker: the caller gets an error, no retry
      if (rng.chance(pOk)) {
        ok++;
        return;
      }
      if (n < cfg.retries) {
        let delay = cfg.backoff ? 2 ** n * 2 : 1;
        if (cfg.jitter) delay = Math.max(1, Math.round(delay * (0.5 + rng.next())));
        const at = t + delay;
        scheduled.set(at, [...(scheduled.get(at) ?? []), n + 1]);
      }
    });
    load.push(sent);
    success.push(attempts.length ? ok / attempts.length : 1);
    if (breaker === 'half-open') {
      if (ok > 0) breaker = 'closed';
      else {
        breaker = 'open';
        openUntil = t + 10;
      }
      recent.length = 0;
    } else if (breaker === 'closed' && sent) {
      recent.push(ok / sent);
      if (recent.length > 5) recent.shift();
      if (cfg.breaker && recent.length === 5 && recent.reduce((a, b) => a + b, 0) / 5 < 0.5) {
        breaker = 'open';
        openUntil = t + 10; // stay open for 1 s, then send one probe
        recent.length = 0;
      }
    }
  }
  const peak = Math.max(...load);
  let recoveredAt = -1;
  for (let t = OUTAGE[1]; t < RETRY_TICKS - 10; t++) {
    if (success.slice(t, t + 10).every((x) => x > 0.95)) {
      recoveredAt = t;
      break;
    }
  }
  return {
    load,
    success,
    peakRatio: peak / BASE,
    outageCallRatio: outageCalls / (BASE * (OUTAGE[1] - OUTAGE[0])),
    recoverySeconds: recoveredAt < 0 ? Infinity : (recoveredAt - OUTAGE[1]) / 10,
  };
}

export function RetriesBreakerSim({ onSolve }: SimProps) {
  const [cfg, setCfg] = useState<RetryConfig>({ retries: 3, backoff: false, jitter: false, breaker: false });
  const [ran, setRan] = useState(false);
  const result = useMemo(() => runRetries(cfg), [cfg]);
  const set = (patch: Partial<RetryConfig>) => { setCfg((c) => ({ ...c, ...patch })); setRan(false); };
  const recovered = Number.isFinite(result.recoverySeconds);
  const solved = useChallenge(ran && cfg.retries >= 1 && result.outageCallRatio <= 0.3 && recovered && result.recoverySeconds <= 3, onSolve);
  const maxLoad = Math.max(...result.load, CAP * 2);

  return (
    <SimShell
      challenge="Keep at least 1 retry, but send no more than 30% of normal traffic to the service while it is down, and recover within 3 s of the outage ending."
      solved={solved}
      onReset={() => { setCfg({ retries: 3, backoff: false, jitter: false, breaker: false }); setRan(false); }}
      controls={
        <>
          <Slider label="Retries per request" value={cfg.retries} min={0} max={5} onChange={(v) => set({ retries: v })} />
          <Toggle label="Exponential backoff" description="Wait 0.2 s, 0.4 s, 0.8 s… between tries." checked={cfg.backoff} onChange={(v) => set({ backoff: v })} />
          <Toggle label="Jitter" description="Randomise each wait so clients don't retry in sync." checked={cfg.jitter} onChange={(v) => set({ jitter: v })} />
          <Toggle label="Circuit breaker" description="Stop calling for 1 s when most calls fail." checked={cfg.breaker} onChange={(v) => set({ breaker: v })} />
          <ActionButton onClick={() => setRan(true)}>Run the 30 s scenario</ActionButton>
        </>
      }
      metrics={[
        { label: 'Calls during outage', value: ran ? `${(result.outageCallRatio * 100).toFixed(0)}%` : '—', tone: result.outageCallRatio <= 0.3 ? 'good' : 'bad' },
        { label: 'Peak load', value: ran ? `${result.peakRatio.toFixed(1)}×` : '—', tone: result.peakRatio <= 1.5 ? 'good' : 'warn' },
        { label: 'Recovery', value: ran ? (recovered ? `${result.recoverySeconds.toFixed(1)} s` : 'never') : '—', tone: recovered && result.recoverySeconds <= 3 ? 'good' : 'bad' },
        { label: 'Downstream cap', value: '150/s' },
      ]}
      hint="The downstream service fails completely from 5 s to 10 s. When more than 150 calls/s arrive it starts failing from overload too."
    >
      {ran ? (
        <svg viewBox="0 0 600 140" className="w-full rounded-xl bg-surface-2" preserveAspectRatio="none" role="img" aria-label="Load on the downstream service">
          <rect x={OUTAGE[0] * 2} y={0} width={(OUTAGE[1] - OUTAGE[0]) * 2} height={140} fill="var(--danger)" opacity={0.1} />
          <line x1={0} x2={600} y1={130 - (CAP / maxLoad) * 120} y2={130 - (CAP / maxLoad) * 120} stroke="var(--warn)" strokeDasharray="4 4" />
          <polyline fill="none" stroke="var(--primary)" strokeWidth={2} points={result.load.map((l, i) => `${i * 2},${130 - (l / maxLoad) * 120}`).join(' ')} />
          <polyline fill="none" stroke="var(--accent)" strokeWidth={2} points={result.success.map((x, i) => `${i * 2},${130 - x * 120}`).join(' ')} />
        </svg>
      ) : (
        <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-line text-sm text-muted">Choose a retry policy, then run the scenario.</div>
      )}
      <p className="mt-1 text-xs text-muted">Purple: calls per tick reaching the service. Green: success rate. Orange dashes: capacity. Red band: outage.</p>
      <Outcome>
        {!ran
          ? 'Choose a policy and run the scenario.'
          : cfg.breaker
            ? 'During the outage the breaker stopped almost all calls, sending only occasional probes, so the service was left alone to recover.'
            : cfg.retries === 0
              ? 'With no retries the load never rose, but every request during the outage failed.'
              : result.outageCallRatio > 1
                ? 'Retries multiplied the calls to a service that was already down.'
                : 'Backoff spread the retries out, but the failing service was still being called.'}
      </Outcome>
    </SimShell>
  );
}
