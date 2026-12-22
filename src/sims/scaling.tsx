import { useMemo, useState } from 'react';
import type { SimProps } from '../types';
import { createRng, hash32, zipfSampler } from '../lib/random';
import { ActionButton, Bar, Outcome, Segmented, SimShell, Slider, useChallenge, useTicker } from './kit';

/* ---------------------------------------------------------------- Cache eviction */

export type EvictionPolicy = 'lru' | 'lfu' | 'fifo';

export interface CacheState {
  slots: { key: number; freq: number; last: number; inserted: number }[];
  hits: number;
  total: number;
  t: number;
}

export function cacheAccess(s: CacheState, key: number, size: number, policy: EvictionPolicy): { state: CacheState; hit: boolean } {
  const t = s.t + 1;
  const slots = s.slots.map((x) => ({ ...x }));
  const found = slots.find((x) => x.key === key);
  if (found) {
    found.freq++;
    found.last = t;
    return { state: { slots, hits: s.hits + 1, total: s.total + 1, t }, hit: true };
  }
  if (slots.length >= size) {
    let victim = 0;
    for (let i = 1; i < slots.length; i++) {
      const a = slots[i];
      const b = slots[victim];
      if (policy === 'lru' && a.last < b.last) victim = i;
      if (policy === 'fifo' && a.inserted < b.inserted) victim = i;
      if (policy === 'lfu' && (a.freq < b.freq || (a.freq === b.freq && a.last < b.last))) victim = i;
    }
    slots.splice(victim, 1);
  }
  slots.push({ key, freq: 1, last: t, inserted: t });
  return { state: { slots, hits: s.hits, total: s.total + 1, t }, hit: false };
}

/** Workload: popular keys follow a Zipf curve; every 100 requests a one-off scan reads 10 cold keys. */
export function cacheWorkload(seed: number, withScans: boolean) {
  const rng = createRng(seed);
  const zipf = zipfSampler(40, 1.3, rng);
  let i = 0;
  let scanKey = 1000;
  return () => {
    i++;
    if (withScans && i % 110 >= 100) return scanKey++;
    return zipf();
  };
}

export function runCache(size: number, policy: EvictionPolicy, withScans: boolean, n: number, seed = 3) {
  const next = cacheWorkload(seed, withScans);
  let s: CacheState = { slots: [], hits: 0, total: 0, t: 0 };
  for (let i = 0; i < n; i++) s = cacheAccess(s, next(), size, policy).state;
  return s.hits / s.total;
}

export function CacheSim({ onSolve }: SimProps) {
  const [size, setSize] = useState(4);
  const [policy, setPolicy] = useState<EvictionPolicy>('lru');
  const [scans, setScans] = useState(true);
  const [running, setRunning] = useState(false);
  const fresh = (): CacheState => ({ slots: [], hits: 0, total: 0, t: 0 });
  const [state, setState] = useState(fresh);
  const [last, setLast] = useState<{ key: number; hit: boolean; evicted?: number } | null>(null);
  const [gen, setGen] = useState(() => ({ next: cacheWorkload(3, true) }));

  const reset = (withScans = scans) => {
    setState(fresh());
    setLast(null);
    setGen({ next: cacheWorkload(3, withScans) });
  };

  const advance = () => {
    if (state.total >= 400) return setRunning(false);
    const key = gen.next();
    const r = cacheAccess(state, key, size, policy);
    const evicted = state.slots.find((old) => !r.state.slots.some((x) => x.key === old.key))?.key;
    setState(r.state);
    setLast({ key, hit: r.hit, evicted });
  };
  useTicker(advance, 80, running);

  const ratio = state.total ? state.hits / state.total : 0;
  const solved = useChallenge(state.total >= 300 && ratio >= 0.55 && size <= 6 && scans, onSolve);
  const label = (k: number) => (k >= 1000 ? `scan${k - 999}` : `k${k}`);

  return (
    <SimShell
      challenge="With scans switched on and at most 6 cache slots, reach a hit ratio of 55% or more after 300 requests."
      solved={solved}
      running={running}
      onToggle={() => setRunning((r) => !r)}
      onReset={() => { reset(); setRunning(false); }}
      controls={
        <>
          <Segmented
            label="Eviction policy"
            value={policy}
            onChange={(v) => { setPolicy(v); reset(); setRunning(true); }}
            options={[
              { value: 'lru', label: 'LRU' },
              { value: 'lfu', label: 'LFU' },
              { value: 'fifo', label: 'FIFO' },
            ]}
          />
          <ActionButton variant="secondary" onClick={advance} disabled={running || state.total >= 400}>Step one request</ActionButton>
          <Slider label="Cache slots" value={size} min={2} max={10} onChange={(v) => { setSize(v); reset(); setRunning(true); }} />
          <Segmented
            label="Workload"
            value={scans ? 'scan' : 'plain'}
            onChange={(v) => { setScans(v === 'scan'); reset(v === 'scan'); setRunning(true); }}
            options={[
              { value: 'scan', label: 'Popular keys + scans' },
              { value: 'plain', label: 'Popular keys only' },
            ]}
          />
        </>
      }
      metrics={[
        { label: 'Hit ratio', value: `${(ratio * 100).toFixed(0)}%`, tone: ratio >= 0.55 ? 'good' : 'warn' },
        { label: 'Requests', value: `${state.total}/400` },
        { label: 'Miss ratio', value: state.total ? `${((1 - ratio) * 100).toFixed(0)}%` : '—' },
        { label: 'Database reads', value: state.total - state.hits },
      ]}
      hint="k0 is the most popular key, k39 the least. A scan reads ten one-off keys in a row, like a nightly report."
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted">Last request:</span>
          {last ? (
            <span className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${last.hit ? 'bg-accent-soft text-accent-strong' : 'bg-danger/10 text-danger-text'}`}>
              {label(last.key)} · {last.hit ? 'HIT' : 'MISS → database'}
            </span>
          ) : (
            <span className="text-muted">press Run</span>
          )}
        </div>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {Array.from({ length: size }, (_, i) => {
            const slot = [...state.slots].sort((a, b) => b.last - a.last)[i];
            return (
              <div
                key={i}
                className={`flex h-16 flex-col items-center justify-center rounded-xl border text-xs ${
                  slot ? (slot.key >= 1000 ? 'border-warn/50 bg-warn/10' : 'border-primary/30 bg-primary-soft') : 'border-dashed border-line'
                }`}
              >
                {slot ? (
                  <>
                    <span className="font-mono font-semibold text-ink">{label(slot.key)}</span>
                    <span className="text-xs text-muted">used {slot.freq}×</span>
                  </>
                ) : (
                  <span className="text-muted">empty</span>
                )}
              </div>
            );
          })}
        </div>
        <p className="text-xs text-muted">Slots are shown newest-used first.</p>
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold" aria-hidden>
          <span className="rounded-lg border border-line bg-surface px-3 py-2 text-ink">Application</span>
          <span className="text-primary">→</span>
          <span className={`rounded-lg border-2 px-3 py-2 ${last?.hit ? 'border-accent bg-accent-soft text-accent-strong' : 'border-line text-ink'}`}>Cache</span>
          <span className={last && !last.hit ? 'text-danger-text' : 'text-line'}>→</span>
          <span className={`rounded-lg border-2 px-3 py-2 ${last && !last.hit ? 'border-danger/60 bg-danger/10 text-danger-text' : 'border-line text-muted'}`}>Database</span>
        </div>
        <Outcome>
          {!last
            ? 'The cache is empty. Press Step or Run.'
            : last.hit
              ? `${label(last.key)} was already cached, so the database was not touched.`
              : `${label(last.key)} was not cached: it was read from the database and stored${last.evicted === undefined ? '' : `, and ${label(last.evicted)} was evicted to make room`}.`}
        </Outcome>
      </div>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Consistent hashing */

const KEY_COUNT = 1200;
const KEYS = Array.from({ length: KEY_COUNT }, (_, i) => hash32(`user:${i}`));

export function buildRing(nodes: string[], vnodes: number) {
  const points: { pos: number; node: string }[] = [];
  for (const n of nodes) for (let v = 0; v < vnodes; v++) points.push({ pos: hash32(`${n}#${v}`), node: n });
  return points.sort((a, b) => a.pos - b.pos);
}

export function ringOwner(ring: { pos: number; node: string }[], h: number) {
  let lo = 0;
  let hi = ring.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (ring[mid].pos < h) lo = mid + 1;
    else hi = mid;
  }
  return ring[lo % ring.length].node;
}

export function assignKeys(nodes: string[], vnodes: number, method: 'ring' | 'modulo') {
  if (method === 'modulo') return KEYS.map((h) => nodes[h % nodes.length]);
  const ring = buildRing(nodes, vnodes);
  return KEYS.map((h) => ringOwner(ring, h));
}

export function imbalance(owners: string[], nodes: string[]) {
  const counts = nodes.map((n) => owners.filter((o) => o === n).length);
  return Math.max(...counts) / (owners.length / nodes.length);
}

const NODE_COLORS = ['#7c3aed', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#14b8a6', '#8b5cf6', '#ef4444', '#84cc16', '#06b6d4'];

export function ConsistentHashingSim({ onSolve }: SimProps) {
  const [count, setCount] = useState(5);
  const [vnodes, setVnodes] = useState(1);
  const [method, setMethod] = useState<'ring' | 'modulo'>('modulo');
  const [moved, setMoved] = useState<number | null>(null);
  const nodes = useMemo(() => Array.from({ length: count }, (_, i) => `node-${i + 1}`), [count]);
  const owners = useMemo(() => assignKeys(nodes, vnodes, method), [nodes, vnodes, method]);
  const imb = imbalance(owners, nodes);
  const ring = useMemo(() => buildRing(nodes, Math.min(vnodes, 40)), [nodes, vnodes]);

  const changeNodes = (delta: number) => {
    const nextCount = count + delta;
    if (nextCount < 2 || nextCount > 10) return;
    const nextNodes = Array.from({ length: nextCount }, (_, i) => `node-${i + 1}`);
    const after = assignKeys(nextNodes, vnodes, method);
    setMoved(after.filter((o, i) => o !== owners[i]).length / KEY_COUNT);
    setLastWasAdd(delta > 0);
    setCount(nextCount);
  };

  const [lastWasAdd, setLastWasAdd] = useState(false);
  const lastAdd = moved !== null && lastWasAdd;
  const solved = useChallenge(lastAdd && method === 'ring' && (moved ?? 1) < 0.25 && imb <= 1.25, onSolve);

  return (
    <SimShell
      challenge="Add a node so that fewer than 25% of keys move, and the busiest node ends up with at most 1.25× its fair share."
      solved={solved}
      onReset={() => { setCount(5); setVnodes(1); setMethod('modulo'); setMoved(null); }}
      controls={
        <>
          <Segmented
            label="Placement"
            value={method}
            onChange={(v) => { setMethod(v); setMoved(null); }}
            options={[
              { value: 'modulo', label: 'hash % N' },
              { value: 'ring', label: 'Hash ring' },
            ]}
          />
          <Slider label="Virtual nodes per server" value={vnodes} min={1} max={200} onChange={(v) => { setVnodes(v); setMoved(null); }} />
          <div className="grid grid-cols-2 gap-2">
            <ActionButton onClick={() => changeNodes(1)} disabled={count >= 10}>Add node</ActionButton>
            <ActionButton variant="secondary" onClick={() => changeNodes(-1)} disabled={count <= 2}>Remove</ActionButton>
          </div>
        </>
      }
      metrics={[
        { label: 'Nodes', value: count },
        { label: 'Keys moved', value: moved === null ? '—' : `${(moved * 100).toFixed(1)}%`, tone: moved === null ? 'neutral' : moved < 0.25 ? 'good' : 'bad' },
        { label: 'Busiest / fair', value: `${imb.toFixed(2)}×`, tone: imb <= 1.25 ? 'good' : 'warn' },
        { label: 'Keys', value: KEY_COUNT },
      ]}
      hint="Virtual nodes are extra points on the ring for each server. More points give each server many small slices instead of one big one."
      status={moved === null ? 'Add or remove a node to see how many keys move.' : undefined}
    >
      <div className="grid items-center gap-4 sm:grid-cols-[220px_1fr]">
        <svg viewBox="-110 -110 220 220" className="mx-auto w-full max-w-[220px]" role="img" aria-label="Hash ring">
          <circle r="90" fill="none" stroke="var(--border)" strokeWidth="10" />
          {method === 'ring' &&
            ring.map((p, i) => {
              const a = (p.pos / 2 ** 32) * Math.PI * 2 - Math.PI / 2;
              const c = NODE_COLORS[nodes.indexOf(p.node) % NODE_COLORS.length];
              return <circle key={i} cx={Math.cos(a) * 90} cy={Math.sin(a) * 90} r={vnodes > 10 ? 3 : 7} fill={c} />;
            })}
          <text textAnchor="middle" y="4" className="fill-[var(--muted)] text-xs">
            {method === 'ring' ? 'hash ring' : 'no ring: hash % N'}
          </text>
        </svg>
        <div className="space-y-1.5">
          {nodes.map((n, i) => (
            <Bar key={n} label={n} value={owners.filter((o) => o === n).length} max={(KEY_COUNT / count) * 2} tone={i % 2 ? 'accent' : 'primary'} />
          ))}
        </div>
      </div>
      <Outcome>
        {moved === null
          ? imb > 1.25
            ? 'Some nodes own far more keys than their share. More virtual nodes would even this out.'
            : 'Keys are spread fairly evenly.'
          : method === 'modulo'
            ? `${(moved * 100).toFixed(0)}% of keys changed owner, because the divisor in hash % N changed.`
            : `Only ${(moved * 100).toFixed(0)}% of keys changed owner: the ones between the changed node and its neighbours.`}
      </Outcome>
    </SimShell>
  );
}
