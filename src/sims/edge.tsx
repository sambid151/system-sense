import { useMemo, useState } from 'react';
import type { SimProps } from '../types';
import { createRng } from '../lib/random';
import { AxisLabels, Outcome, Segmented, SimShell, Slider, Toggle, useChallenge } from './kit';

/* ---------------------------------------------------------------- CDN edge cache */

export const CDN_EDGES = ['Mumbai', 'Frankfurt', 'Virginia', 'Singapore'];
const CDN_SECONDS = 3600;
const UPDATE_EVERY = 600;
const RATE_PER_EDGE = 0.2; // requests per second for this page at each edge

export function runCdn(ttl: number, purge: boolean, seed = 2) {
  const rng = createRng(seed);
  let hits = 0;
  let total = 0;
  let stale = 0;
  for (let e = 0; e < CDN_EDGES.length; e++) {
    let cachedAt = -Infinity;
    let cachedVersion = -1;
    let t = rng.exp(1 / RATE_PER_EDGE);
    while (t < CDN_SECONDS) {
      const version = Math.floor(t / UPDATE_EVERY);
      // Purge on publish: the edge copy is invalidated the moment a new version is released.
      if (purge && cachedVersion !== version) cachedAt = -Infinity;
      const fresh = t - cachedAt < ttl;
      total++;
      if (fresh) {
        hits++;
        if (cachedVersion !== version) stale++;
      } else {
        cachedAt = t;
        cachedVersion = version;
      }
      t += rng.exp(1 / RATE_PER_EDGE);
    }
  }
  return { hitRatio: hits / total, staleRatio: stale / total, originPerHour: total - hits, total };
}

export function CdnSim({ onSolve }: SimProps) {
  const [ttl, setTtl] = useState(30);
  const [purge, setPurge] = useState(false);
  const r = useMemo(() => runCdn(ttl, purge), [ttl, purge]);
  const solved = useChallenge(r.hitRatio >= 0.95 && r.staleRatio <= 0.01, onSolve);

  return (
    <SimShell
      challenge="Serve 95% or more of requests from the edge, while 1% or fewer of users see an out-of-date page."
      solved={solved}
      onReset={() => { setTtl(30); setPurge(false); }}
      controls={
        <>
          <Slider label="Cache TTL" value={ttl} min={0} max={3600} step={10} onChange={setTtl} format={(v) => (v >= 60 ? `${(v / 60).toFixed(v % 60 ? 1 : 0)} min` : `${v} s`)} />
          <Toggle label="Purge on publish" description="When the page changes, tell every edge to drop its copy." checked={purge} onChange={setPurge} />
          <p className="text-xs text-muted">The page is republished every 10 minutes. Each edge gets one request every 5 seconds.</p>
        </>
      }
      metrics={[
        { label: 'Edge hit ratio', value: `${(r.hitRatio * 100).toFixed(1)}%`, tone: r.hitRatio >= 0.95 ? 'good' : 'bad' },
        { label: 'Stale responses', value: `${(r.staleRatio * 100).toFixed(1)}%`, tone: r.staleRatio <= 0.01 ? 'good' : 'bad' },
        { label: 'Origin hits / hour', value: r.originPerHour },
        { label: 'Requests / hour', value: r.total },
      ]}
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        <div className="grid grid-cols-2 gap-2">
          {CDN_EDGES.map((e) => (
            <div key={e} className="rounded-xl border border-accent/30 bg-accent-soft p-3 text-center text-xs">
              <p className="font-semibold text-ink">{e}</p>
              <p className="text-muted">edge cache</p>
            </div>
          ))}
        </div>
        <div className="text-center font-mono text-xs text-muted">
          {r.originPerHour} misses/h
          <br />→
        </div>
        <div className="rounded-xl border border-primary/30 bg-primary-soft p-4 text-center text-sm">
          <p className="font-semibold text-ink">Origin server</p>
          <p className="text-xs text-muted">Bengaluru</p>
        </div>
      </div>
      <Outcome>
        {r.staleRatio > 0.01
          ? 'Edges keep serving the old page after it changes, because the copy has not expired.'
          : r.hitRatio < 0.95
            ? 'Copies expire so quickly that many requests travel back to the origin.'
            : 'Most requests are answered at the edge, and the copies are current.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- DNS failover */

export function dnsFailover(ttl: number, checkInterval: number, failuresNeeded: number) {
  const detect = checkInterval * failuresNeeded;
  // Resolver caches expire uniformly over one TTL after the record changes.
  const t95 = detect + 0.95 * ttl;
  const queryLoad = 100000 / Math.max(ttl, 1); // 100k resolvers asking once per TTL
  const curve = Array.from({ length: 61 }, (_, i) => {
    const t = (i / 60) * Math.max(300, t95 * 1.3);
    const moved = t < detect ? 0 : Math.min(1, (t - detect) / Math.max(ttl, 1));
    return { t, moved };
  });
  return { detect, t95, queryLoad, curve };
}

export function DnsFailoverSim({ onSolve }: SimProps) {
  const [ttl, setTtl] = useState(300);
  const [interval, setIntervalS] = useState(30);
  const [failures, setFailures] = useState(3);
  const r = dnsFailover(ttl, interval, failures);
  const solved = useChallenge(r.t95 <= 90 && r.queryLoad <= 4000, onSolve);
  const maxT = r.curve[r.curve.length - 1].t;

  return (
    <SimShell
      challenge="When the Mumbai region dies, move 95% of users to Singapore within 90 s, without DNS traffic going above 4,000 queries/s."
      solved={solved}
      onReset={() => { setTtl(300); setIntervalS(30); setFailures(3); }}
      controls={
        <>
          <Slider label="Record TTL" value={ttl} min={5} max={3600} step={5} onChange={setTtl} format={(v) => `${v} s`} />
          <Slider label="Health check every" value={interval} min={5} max={60} step={5} onChange={setIntervalS} format={(v) => `${v} s`} />
          <Slider label="Failed checks before failover" value={failures} min={1} max={5} onChange={setFailures} />
        </>
      }
      metrics={[
        { label: 'Detection', value: `${r.detect} s` },
        { label: '95% moved', value: `${r.t95.toFixed(0)} s`, tone: r.t95 <= 90 ? 'good' : 'bad' },
        { label: 'DNS load', value: `${Math.round(r.queryLoad).toLocaleString()}/s`, tone: r.queryLoad <= 4000 ? 'good' : 'bad' },
        { label: 'False-failover risk', value: failures === 1 ? 'high' : failures === 2 ? 'medium' : 'low', tone: failures === 1 ? 'warn' : 'neutral' },
      ]}
      hint="Detection = check interval × failures needed. After the record changes, each resolver keeps the old answer until its cached copy expires, which takes up to one TTL."
    >
      <svg viewBox="0 0 600 120" className="h-32 w-full rounded-xl bg-surface-2" preserveAspectRatio="none" role="img" aria-label="Share of users moved over time">
        <line x1={(90 / maxT) * 600} x2={(90 / maxT) * 600} y1={0} y2={120} stroke="var(--accent)" strokeWidth={2} strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        <polyline fill="none" stroke="var(--primary)" strokeWidth={2.5} vectorEffect="non-scaling-stroke" points={r.curve.map((c) => `${(c.t / maxT) * 600},${115 - c.moved * 105}`).join(' ')} />
      </svg>
      <AxisLabels labels={[{ at: 0, text: '0 s' }, { at: 1, text: `${Math.round(maxT)} s` }]} />
      <p className="mt-1 text-xs text-muted">Purple: share of users sent to the healthy region. Green dashed line: the 90 s target.</p>
      <Outcome>
        {r.t95 > 90
          ? 'Detection plus cached answers keep users pointed at the dead region for too long.'
          : r.queryLoad > 4000
            ? 'Users move quickly, but such a short TTL multiplies DNS queries.'
            : 'Users move in time and query load stays reasonable.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Connections and head-of-line blocking */

export type Protocol = 'h1-single' | 'h1-pool' | 'h2' | 'h3';

export interface Fetch {
  name: string;
  start: number;
  end: number;
  critical: boolean;
  stalled: boolean;
}

/** 1 slow analytics script (listed first) + 11 small critical files of 100 ms each. */
export function loadPage(protocol: Protocol, pool: number, loss: boolean): { fetches: Fetch[]; ready: number } {
  const resources = [
    { name: 'analytics.js', ms: 900, critical: false },
    ...Array.from({ length: 11 }, (_, i) => ({ name: `ui-${i + 1}.${i % 3 === 0 ? 'css' : 'js'}`, ms: 100, critical: true })),
  ];
  const RTO = 300; // a lost packet takes 300 ms to be retransmitted
  // The lost packet belongs to the big analytics file, which has the most packets in flight.
  const fetches: Fetch[] = [];
  if (protocol === 'h2' || protocol === 'h3') {
    for (const r of resources) {
      const isLossy = loss && r.name === 'analytics.js';
      // HTTP/2 runs every stream over one TCP connection: TCP holds back *all* data behind the lost packet.
      const stall = loss && (protocol === 'h2' || isLossy) ? RTO : 0;
      fetches.push({ name: r.name, start: 0, end: r.ms + stall, critical: r.critical, stalled: stall > 0 });
    }
  } else {
    const conns = protocol === 'h1-single' ? 1 : pool;
    const freeAt = Array(conns).fill(0) as number[];
    const lossyConn = 0;
    resources.forEach((r, idx) => {
      const c = freeAt.indexOf(Math.min(...freeAt));
      const start = freeAt[c];
      const stall = loss && c === lossyConn && idx === 0 ? RTO : 0;
      const end = start + r.ms + stall;
      freeAt[c] = end;
      fetches.push({ name: r.name, start, end, critical: r.critical, stalled: stall > 0 });
    });
  }
  const ready = Math.max(...fetches.filter((f) => f.critical).map((f) => f.end));
  return { fetches, ready };
}

export function ConnectionsHolSim({ onSolve }: SimProps) {
  const [protocol, setProtocol] = useState<Protocol>('h1-single');
  const [pool, setPool] = useState(6);
  const [loss, setLoss] = useState(true);
  const r = useMemo(() => loadPage(protocol, pool, loss), [protocol, pool, loss]);
  const solved = useChallenge(loss && r.ready <= 150, onSolve);
  const total = Math.max(...r.fetches.map((f) => f.end), 1);

  return (
    <SimShell
      challenge="With packet loss switched on, get the page ready (all 11 critical files loaded) in 150 ms or less."
      solved={solved}
      onReset={() => { setProtocol('h1-single'); setPool(6); setLoss(true); }}
      controls={
        <>
          <Segmented
            label="Protocol"
            value={protocol}
            onChange={setProtocol}
            options={[
              { value: 'h1-single', label: 'HTTP/1.1, 1 connection' },
              { value: 'h1-pool', label: 'HTTP/1.1, pool' },
              { value: 'h2', label: 'HTTP/2' },
              { value: 'h3', label: 'HTTP/3 (QUIC)' },
            ]}
          />
          {protocol === 'h1-pool' && <Slider label="Connections" value={pool} min={2} max={6} onChange={setPool} />}
          <Toggle label="Packet loss" description="One packet of analytics.js is lost and resent after 300 ms." checked={loss} onChange={setLoss} />
        </>
      }
      metrics={[
        { label: 'Page ready', value: `${r.ready} ms`, tone: r.ready <= 150 ? 'good' : 'bad' },
        { label: 'All done', value: `${total} ms` },
        { label: 'Stalled', value: r.fetches.filter((f) => f.stalled).length, tone: r.fetches.some((f) => f.stalled && f.critical) ? 'bad' : 'neutral' },
        { label: 'Connections', value: protocol === 'h1-pool' ? pool : 1 },
      ]}
      hint="Browsers open at most 6 HTTP/1.1 connections per host. HTTP/2 multiplexes streams on one TCP connection. HTTP/3 multiplexes on QUIC, where each stream is delivered independently."
    >
      <div className="space-y-1">
        {r.fetches.map((f) => (
          <div key={f.name} className="flex items-center gap-2">
            <span className={`w-24 shrink-0 truncate font-mono text-xs ${f.critical ? 'text-ink' : 'text-muted'}`}>{f.name}</span>
            <div className="relative h-4 flex-1 rounded bg-surface-2">
              <div
                className={`absolute h-4 rounded ${f.stalled ? 'bg-danger' : f.critical ? 'bg-primary' : 'bg-muted/50'}`}
                style={{ left: `${(f.start / total) * 100}%`, width: `${Math.max(1, ((f.end - f.start) / total) * 100)}%` }}
              />
            </div>
            <span className="w-14 shrink-0 text-right font-mono text-xs text-muted">{f.end} ms</span>
          </div>
        ))}
      </div>
      <Outcome>
        {protocol === 'h1-single'
          ? 'Files queue behind one another, so the slow one delays everything.'
          : protocol === 'h1-pool'
            ? 'Several connections help, but each still handles one file at a time.'
            : protocol === 'h2' && loss
              ? 'All files share one TCP connection, so a lost packet holds every one of them.'
              : protocol === 'h3' && loss
                ? 'Only the stream that lost a packet waits; the others carry on.'
                : 'Without loss, the files arrive in parallel.'}
      </Outcome>
    </SimShell>
  );
}
