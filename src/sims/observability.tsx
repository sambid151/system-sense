import { useMemo, useState } from 'react';
import type { SimProps } from '../types';
import { createRng, percentile } from '../lib/random';
import { ActionButton, Outcome, Segmented, SimShell, Slider, Toggle, useChallenge } from './kit';

/* ---------------------------------------------------------------- Percentiles and tail latency */

export function runLatencies(fanout: number, slowPct: number, hedge: boolean, samples = 4000, seed = 8) {
  const rng = createRng(seed);
  const backend = () => (rng.chance(slowPct / 100) ? 500 + rng.next() * 1000 : 20 + rng.next() * 40);
  const out: number[] = [];
  for (let i = 0; i < samples; i++) {
    let worst = 0;
    for (let f = 0; f < fanout; f++) {
      let t = backend();
      if (hedge && t > 50) t = Math.min(t, 50 + backend()); // send a backup copy after 50 ms
      worst = Math.max(worst, t);
    }
    out.push(worst);
  }
  out.sort((a, b) => a - b);
  const avg = out.reduce((a, b) => a + b, 0) / out.length;
  return { sorted: out, avg, p50: percentile(out, 50), p95: percentile(out, 95), p99: percentile(out, 99) };
}

export function PercentilesSim({ onSolve }: SimProps) {
  const [fanout, setFanout] = useState(1);
  const [slow, setSlow] = useState(2);
  const [hedge, setHedge] = useState(false);
  const r = useMemo(() => runLatencies(fanout, slow, hedge), [fanout, slow, hedge]);
  const solved = useChallenge(fanout >= 10 && slow >= 2 && r.p99 <= 250, onSolve);

  const buckets = useMemo(() => {
    const edges = [0, 50, 100, 150, 200, 300, 500, 800, 1100, 1600];
    return edges.slice(0, -1).map((lo, i) => ({ label: `${lo}`, count: r.sorted.filter((v) => v >= lo && v < edges[i + 1]).length }));
  }, [r.sorted]);
  const maxCount = Math.max(...buckets.map((b) => b.count), 1);

  return (
    <SimShell
      challenge="Each page calls 10 or more backends and 2% or more of backend calls are slow. Get the page's p99 latency to 250 ms or less."
      solved={solved}
      onReset={() => { setFanout(1); setSlow(2); setHedge(false); }}
      controls={
        <>
          <Slider label="Backends per page (fan-out)" value={fanout} min={1} max={50} onChange={setFanout} />
          <Slider label="Slow backend calls" value={slow} min={0} max={10} step={0.5} onChange={setSlow} format={(v) => `${v}%`} />
          <Toggle label="Hedged requests" description="If a call takes over 50 ms, send a copy to another replica and use whichever answers first." checked={hedge} onChange={setHedge} />
        </>
      }
      metrics={[
        { label: 'Average', value: `${r.avg.toFixed(0)} ms` },
        { label: 'p50', value: `${r.p50.toFixed(0)} ms` },
        { label: 'p95', value: `${r.p95.toFixed(0)} ms`, tone: r.p95 > 250 ? 'warn' : 'good' },
        { label: 'p99', value: `${r.p99.toFixed(0)} ms`, tone: r.p99 <= 250 ? 'good' : 'bad' },
      ]}
      hint="A page is only as fast as its slowest backend call. With 20 calls and 2% slow, about one page in three hits at least one slow call."
    >
      <div className="flex h-44 items-end gap-1.5 rounded-xl bg-surface-2 p-3">
        {buckets.map((b) => (
          <div key={b.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="font-mono text-[9px] text-muted">{b.count}</span>
            <div className={`w-full rounded-t ${Number(b.label) >= 300 ? 'bg-danger' : 'bg-primary'}`} style={{ height: `${(b.count / maxCount) * 100}%`, minHeight: b.count ? 3 : 0 }} />
            <span className="text-[9px] text-muted">{b.label}</span>
          </div>
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">Page latency histogram (ms) over 4,000 simulated page loads.</p>
      <Outcome>
        {r.p99 <= 250
          ? hedge
            ? 'Backup requests replace most slow calls, so the tail is short.'
            : 'Few pages hit a slow call, so the p99 stays low.'
          : fanout > 1
            ? `With ${fanout} calls per page, the chance that at least one is slow is high, so slowness shows up in the page p99.`
            : 'More than 1% of calls are slow, so the p99 lands among them.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Distributed tracing */

export interface Span {
  id: string;
  name: string;
  parent: string | null;
  start: number;
  duration: number;
}

const SERVICES = ['auth', 'profile', 'cart', 'pricing', 'inventory', 'recommendations', 'search', 'reviews'];

export function makeTrace(seed: number): { spans: Span[]; culprit: string } {
  const rng = createRng(seed * 97 + 13);
  const pool = [...SERVICES].sort(() => rng.next() - 0.5);
  const spans: Span[] = [];
  const children = [pool[0], pool[1], pool[2], pool[3]];
  const culpritIndex = rng.int(4);
  let culprit = '';
  let cursor = 5;
  let end = 0;
  children.forEach((svc, i) => {
    const sequential = i < 2;
    const start = sequential ? cursor : spans.find((s) => s.name === children[1])!.start + 2;
    const dbDuration = i === culpritIndex ? 380 + rng.int(120) : 10 + rng.int(25);
    const selfTime = 6 + rng.int(10);
    const id = `s${i}`;
    const dbId = `s${i}db`;
    spans.push({ id, name: svc, parent: 'root', start, duration: selfTime + dbDuration + 4 });
    spans.push({ id: dbId, name: `${svc} → database query`, parent: id, start: start + 3, duration: dbDuration });
    if (i === culpritIndex) culprit = dbId;
    if (sequential) cursor = start + selfTime + dbDuration + 6;
    end = Math.max(end, start + selfTime + dbDuration + 4);
  });
  spans.unshift({ id: 'root', name: 'GET /checkout (gateway)', parent: null, start: 0, duration: end + 8 });
  return { spans, culprit };
}

export function TracingSim({ onSolve }: SimProps) {
  const [seed, setSeed] = useState(1);
  const [streak, setStreak] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const { spans, culprit } = useMemo(() => makeTrace(seed), [seed]);
  const total = spans[0].duration;
  const solved = useChallenge(streak >= 3, onSolve);
  const depth = (s: Span): number => (s.parent ? 1 + depth(spans.find((x) => x.id === s.parent)!) : 0);

  const pick = (id: string) => {
    if (picked) return;
    setPicked(id);
    setStreak((st) => (id === culprit ? st + 1 : 0));
  };

  return (
    <SimShell
      challenge="This checkout is slow. Click the single span that is the root cause. Get 3 traces right in a row."
      solved={solved}
      status={`Streak: ${streak} / 3`}
      onReset={() => { setStreak(0); setPicked(null); setSeed((s) => s + 1); }}
      controls={
        <>
          <p className="text-sm text-ink">How to read a trace</p>
          <ul className="list-disc space-y-1 pl-4 text-xs text-muted">
            <li>Each bar is a span: one piece of work, placed on a shared timeline.</li>
            <li>A parent is slow if any child it waits for is slow.</li>
            <li>The root cause is the span whose own work is slow, not one that is just waiting.</li>
          </ul>
          <ActionButton onClick={() => { setPicked(null); setSeed((s) => s + 1); }} disabled={!picked}>Next trace</ActionButton>
        </>
      }
      metrics={[
        { label: 'Request time', value: `${total} ms` },
        { label: 'Spans', value: spans.length },
        { label: 'Streak', value: streak, tone: streak ? 'good' : 'neutral' },
        { label: 'Your answer', value: picked ? (picked === culprit ? 'correct' : 'not it') : '—', tone: picked ? (picked === culprit ? 'good' : 'bad') : 'neutral' },
      ]}
    >
      <div className="space-y-1">
        {spans.map((s) => {
          const isCulprit = picked && s.id === culprit;
          const isWrong = picked === s.id && s.id !== culprit;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => pick(s.id)}
              className={`group flex w-full items-center gap-2 rounded-lg px-1 py-0.5 text-left transition hover:bg-surface-2 ${isWrong ? 'bg-danger/10' : ''}`}
            >
              <span className="w-48 shrink-0 truncate text-xs text-ink" style={{ paddingLeft: depth(s) * 12 }}>
                {s.name}
              </span>
              <span className="relative h-5 flex-1 rounded bg-surface-2">
                <span
                  className={`absolute top-0 h-5 rounded ${isCulprit ? 'bg-danger' : s.parent ? 'bg-primary/70' : 'bg-accent'} group-hover:opacity-90`}
                  style={{ left: `${(s.start / total) * 100}%`, width: `${Math.max(0.8, (s.duration / total) * 100)}%` }}
                />
              </span>
              <span className="w-14 shrink-0 text-right font-mono text-[11px] text-muted">{s.duration} ms</span>
            </button>
          );
        })}
      </div>
      <Outcome>
        {!picked
          ? 'Look for the span that is long by itself, not only because it waits for a child.'
          : picked === culprit
            ? 'Correct: that query does the slow work, and every parent above it is just waiting.'
            : 'That span is not the cause. The red one is where the time is actually spent.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- SLOs and burn-rate alerts */

export type AlertPolicy = 'threshold' | 'single-burn' | 'multi-burn';
const SLO_BUDGET = 0.001; // 99.9%
const MINUTES = 24 * 60;

/** Error rate for each minute of a day: a short blip, a big incident and a slow leak. */
export const DAY_ERRORS: number[] = Array.from({ length: MINUTES }, (_, m) => {
  if (m >= 120 && m < 125) return 0.02; // 5-minute blip at 2%
  if (m >= 480 && m < 540) return 0.1; // 1-hour incident at 10%
  if (m >= 720 && m < 1440) return 0.008; // 12-hour slow leak at 0.8%
  return 0.0003;
});
export const SLO_EVENTS = [
  { name: 'Blip', from: 120, to: 125, shouldPage: false },
  { name: 'Major incident', from: 480, to: 540, shouldPage: true },
  { name: 'Slow leak', from: 720, to: 1440, shouldPage: true },
];

function windowAvg(m: number, len: number) {
  const from = Math.max(0, m - len + 1);
  let sum = 0;
  for (let i = from; i <= m; i++) sum += DAY_ERRORS[i];
  return sum / (m - from + 1);
}

export function evaluateAlerts(policy: AlertPolicy, threshold: number) {
  const firing: boolean[] = DAY_ERRORS.map((_, m) => {
    if (policy === 'threshold') return DAY_ERRORS[m] > threshold / 100;
    const burn = (len: number) => windowAvg(m, len) / SLO_BUDGET;
    const fast = burn(60) > 14.4 && burn(5) > 14.4;
    if (policy === 'single-burn') return fast;
    const slow = burn(360) > 6 && burn(30) > 6;
    return fast || slow;
  });
  const results = SLO_EVENTS.map((e) => {
    // An alert counts for an event if it fires during the event or within 30 minutes after.
    const paged = firing.slice(e.from, Math.min(MINUTES, e.to + 30)).some(Boolean);
    return { ...e, paged, correct: paged === e.shouldPage };
  });
  return { firing, results };
}

export function SloBurnSim({ onSolve }: SimProps) {
  const [policy, setPolicy] = useState<AlertPolicy>('threshold');
  const [threshold, setThreshold] = useState(1);
  const { firing, results } = useMemo(() => evaluateAlerts(policy, threshold), [policy, threshold]);
  const allCorrect = results.every((r) => r.correct);
  const solved = useChallenge(allCorrect, onSolve);
  const maxErr = 0.1;
  const x = (m: number) => (m / MINUTES) * 600;
  const y = (e: number) => 110 - (Math.sqrt(e / maxErr) * 100);

  return (
    <SimShell
      challenge="Page the on-call engineer for the major incident and for the slow leak, but not for the 5-minute blip."
      solved={solved}
      onReset={() => { setPolicy('threshold'); setThreshold(1); }}
      controls={
        <>
          <Segmented
            label="Alert rule"
            value={policy}
            onChange={setPolicy}
            options={[
              { value: 'threshold', label: 'Error rate > X%' },
              { value: 'single-burn', label: 'Fast burn only' },
              { value: 'multi-burn', label: 'Fast + slow burn' },
            ]}
          />
          {policy === 'threshold' && <Slider label="Threshold" value={threshold} min={0.1} max={5} step={0.1} onChange={setThreshold} format={(v) => `${v.toFixed(1)}%`} />}
          <p className="text-xs text-muted">
            SLO: 99.9% of requests succeed. Burn rate = error rate ÷ 0.1%. Fast burn: over 14.4× for both the last hour and last 5 min. Slow burn: over 6× for both the last 6 hours and last 30 min.
          </p>
        </>
      }
      metrics={results.map((r) => ({
        label: r.name,
        value: r.paged ? 'paged' : 'quiet',
        tone: r.correct ? 'good' : 'bad',
      }))}
    >
      <svg viewBox="0 0 600 130" className="w-full rounded-xl bg-surface-2" preserveAspectRatio="none" role="img" aria-label="Error rate over a day">
        {firing.map((f, m) => (f && m % 3 === 0 ? <rect key={m} x={x(m)} y={0} width={1.5} height={115} fill="var(--danger)" opacity={0.35} /> : null))}
        <polyline fill="none" stroke="var(--primary)" strokeWidth={1.5} points={DAY_ERRORS.map((e, m) => `${x(m)},${y(e)}`).join(' ')} />
        {SLO_EVENTS.map((e) => (
          <text key={e.name} x={x(e.from) + 2} y={125} className="fill-[var(--muted)] text-[9px]">{e.name}</text>
        ))}
      </svg>
      <p className="mt-1 text-xs text-muted">Purple: error rate across 24 hours (square-root scale). Red: minutes when the alert is firing.</p>
      <Outcome>
        {allCorrect
          ? 'The rule pages for both real problems and stays quiet for the short blip.'
          : results.filter((x) => !x.correct).map((x) => `${x.name}: ${x.paged ? 'paged although it should not' : 'missed'}`).join('. ') + '.'}
      </Outcome>
    </SimShell>
  );
}
