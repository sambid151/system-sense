import { useMemo, useState } from 'react';
import type { SimProps } from '../types';
import { createRng, hash32 } from '../lib/random';
import { ActionButton, Outcome, Segmented, SimShell, Slider, Toggle, useChallenge } from './kit';

/* ---------------------------------------------------------------- B-tree leaf pages */

export type KeyOrder = 'sequential' | 'random';
export type SplitPolicy = 'half' | 'rightmost';

export function insertBTree(keys: number[], capacity: number, policy: SplitPolicy) {
  // Leaves are sorted, non-overlapping pages. Internal pages are implied (one write per split).
  let leaves: number[][] = [[]];
  let splits = 0;
  let pageWrites = 0;
  for (const k of keys) {
    let i = leaves.findIndex((_leaf, idx) => idx === leaves.length - 1 || (leaves[idx + 1][0] ?? Infinity) > k);
    if (i < 0) i = leaves.length - 1;
    const leaf = [...leaves[i], k].sort((a, b) => a - b);
    pageWrites++;
    if (leaf.length > capacity) {
      splits++;
      pageWrites += 2; // the new sibling page and the parent page
      const isRightmostAppend = i === leaves.length - 1 && k === leaf[leaf.length - 1];
      const cut = policy === 'rightmost' && isRightmostAppend ? leaf.length - 1 : Math.ceil(leaf.length / 2);
      leaves = [...leaves.slice(0, i), leaf.slice(0, cut), leaf.slice(cut), ...leaves.slice(i + 1)];
    } else {
      leaves = [...leaves.slice(0, i), leaf, ...leaves.slice(i + 1)];
    }
  }
  const fill = keys.length / (leaves.length * capacity);
  return { leaves, splits, pageWrites, fill };
}

export function btreeKeys(order: KeyOrder, n: number) {
  const keys = Array.from({ length: n }, (_, i) => i + 1);
  if (order === 'sequential') return keys;
  const rng = createRng(17);
  return keys.sort(() => rng.next() - 0.5);
}

export function BTreeSim({ onSolve }: SimProps) {
  const [order, setOrder] = useState<KeyOrder>('random');
  const [policy, setPolicy] = useState<SplitPolicy>('half');
  const [capacity, setCapacity] = useState(4);
  const [count, setCount] = useState(0);
  const all = useMemo(() => btreeKeys(order, 40), [order]);
  const r = useMemo(() => insertBTree(all.slice(0, count), capacity, policy), [all, count, capacity, policy]);
  const solved = useChallenge(count >= 40 && r.fill >= 0.85, onSolve);
  const restart = () => setCount(0);

  return (
    <SimShell
      challenge="Insert all 40 keys so that leaf pages end up at least 85% full on average (less wasted disk and cache)."
      solved={solved}
      onReset={restart}
      controls={
        <>
          <Segmented label="Key order" value={order} onChange={(v) => { setOrder(v); restart(); }} options={[{ value: 'random', label: 'Random (like UUIDv4)' }, { value: 'sequential', label: 'Increasing (like an auto-id)' }]} />
          <Segmented label="When a page is full" value={policy} onChange={(v) => { setPolicy(v); restart(); }} options={[{ value: 'half', label: 'Split 50/50' }, { value: 'rightmost', label: 'Append-aware split' }]} />
          <Slider label="Keys per page" value={capacity} min={3} max={8} onChange={(v) => { setCapacity(v); restart(); }} />
          <div className="grid grid-cols-2 gap-2">
            <ActionButton onClick={() => setCount((c) => Math.min(40, c + 1))} disabled={count >= 40}>Insert 1</ActionButton>
            <ActionButton variant="secondary" onClick={() => setCount(40)} disabled={count >= 40}>Insert all</ActionButton>
          </div>
        </>
      }
      metrics={[
        { label: 'Keys inserted', value: `${count}/40` },
        { label: 'Leaf pages', value: r.leaves.length },
        { label: 'Page splits', value: r.splits },
        { label: 'Avg fill', value: count ? `${(r.fill * 100).toFixed(0)}%` : '—', tone: r.fill >= 0.85 ? 'good' : 'warn' },
      ]}
      hint="An append-aware split notices that a key is being added at the far right end and starts an almost empty new page, instead of moving half the keys across."
    >
      <div className="flex flex-wrap gap-2">
        {r.leaves.map((leaf, i) => (
          <div key={i} className="rounded-lg border border-line bg-surface-2 p-1">
            <div className="flex gap-0.5">
              {Array.from({ length: capacity }, (_, j) => (
                <span key={j} className={`flex h-7 w-7 items-center justify-center rounded text-xs font-mono ${leaf[j] !== undefined ? 'bg-primary-fill text-on-primary' : 'bg-surface text-muted'}`}>
                  {leaf[j] ?? ''}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">Each box is a leaf page in key order. Empty squares are space the page has but does not use.</p>
      <Outcome>
        {count === 0
          ? 'Insert keys to see pages fill and split.'
          : r.fill >= 0.85
            ? 'Pages are densely packed.'
            : order === 'random'
              ? 'Random keys split pages all over the tree, leaving them partly empty.'
              : policy === 'half'
                ? 'Increasing keys with 50/50 splits leave each old page half empty for good.'
                : 'The newest page is still filling.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- LSM compaction */

export type Compaction = 'none' | 'size-tiered' | 'leveled';

export function runLsm(writes: number, memtable: number, strategy: Compaction, bloom: boolean) {
  let written = 0;
  // Each run is a sorted table; we only track sizes.
  let tiers: number[][] = [[]]; // size-tiered: tiers[i] = tables in tier i
  const l0: number[] = [];
  const levels: number[] = [0, 0, 0, 0];
  const flat: number[] = [];
  const flushes = Math.floor(writes / memtable);
  for (let f = 0; f < flushes; f++) {
    written += memtable;
    if (strategy === 'none') flat.push(memtable);
    else if (strategy === 'size-tiered') {
      tiers[0].push(memtable);
      for (let t = 0; t < tiers.length; t++) {
        if (tiers[t].length >= 4) {
          const merged = tiers[t].reduce((a, b) => a + b, 0);
          written += merged;
          tiers[t] = [];
          if (!tiers[t + 1]) tiers[t + 1] = [];
          tiers[t + 1].push(merged);
        }
      }
    } else {
      l0.push(memtable);
      if (l0.length > 2) {
        const moving = l0.splice(0).reduce((a, b) => a + b, 0);
        written += moving + levels[0];
        levels[0] += moving;
        for (let L = 0; L < levels.length - 1; L++) {
          const cap = memtable * 10 ** (L + 1);
          if (levels[L] > cap) {
            written += levels[L] + levels[L + 1];
            levels[L + 1] += levels[L];
            levels[L] = 0;
          }
        }
      }
    }
  }
  tiers = tiers.filter(Boolean);
  const runs = strategy === 'none' ? flat.length : strategy === 'size-tiered' ? tiers.reduce((a, t) => a + t.length, 0) : l0.length + levels.filter((x) => x > 0).length;
  const ingested = flushes * memtable;
  const readAmp = runs === 0 ? 0 : bloom ? 1 + 0.05 * (runs - 1) : runs;
  return { runs, readAmp, writeAmp: ingested ? written / ingested : 0, tiers, l0, levels, flat };
}

export function LsmSim({ onSolve }: SimProps) {
  const [strategy, setStrategy] = useState<Compaction>('none');
  const [bloom, setBloom] = useState(false);
  const [memtable, setMemtable] = useState(10);
  const [writes, setWrites] = useState(300);
  const r = useMemo(() => runLsm(writes, memtable, strategy, bloom), [writes, memtable, strategy, bloom]);
  const solved = useChallenge(writes >= 300 && r.readAmp <= 1.5 && r.writeAmp <= 4, onSolve);

  const tables: { label: string; size: number }[] =
    strategy === 'none'
      ? r.flat.map((s, i) => ({ label: `t${i + 1}`, size: s }))
      : strategy === 'size-tiered'
        ? r.tiers.flatMap((t, i) => t.map((s, j) => ({ label: `tier${i}·${j + 1}`, size: s })))
        : [...r.l0.map((s, i) => ({ label: `L0·${i + 1}`, size: s })), ...r.levels.map((s, i) => ({ label: `L${i + 1}`, size: s })).filter((x) => x.size > 0)];
  const maxSize = Math.max(...tables.map((t) => t.size), 1);

  return (
    <SimShell
      challenge="After 300 or more writes, keep a lookup to 1.5 disk reads or fewer, with write amplification of 4× or less."
      solved={solved}
      onReset={() => { setStrategy('none'); setBloom(false); setMemtable(10); setWrites(300); }}
      controls={
        <>
          <Segmented label="Compaction" value={strategy} onChange={setStrategy} options={[{ value: 'none', label: 'None' }, { value: 'size-tiered', label: 'Size-tiered' }, { value: 'leveled', label: 'Leveled' }]} />
          <Toggle label="Bloom filter per table" description="Skip tables that certainly don't hold the key (5% false positives)." checked={bloom} onChange={setBloom} />
          <Slider label="Memtable size" value={memtable} min={5} max={50} step={5} onChange={setMemtable} format={(v) => `${v} keys`} />
          <Slider label="Writes" value={writes} min={50} max={1000} step={50} onChange={setWrites} />
        </>
      }
      metrics={[
        { label: 'Sorted tables', value: r.runs },
        { label: 'Reads / lookup', value: r.readAmp.toFixed(2), tone: r.readAmp <= 1.5 ? 'good' : 'bad' },
        { label: 'Write amp', value: `${r.writeAmp.toFixed(1)}×`, tone: r.writeAmp <= 4 ? 'good' : 'bad' },
        { label: 'Flushes', value: Math.floor(writes / memtable) },
      ]}
      hint="Write amplification = bytes written to disk ÷ bytes the application wrote. Compaction rewrites data to merge tables, which costs writes but saves reads."
    >
      <div className="flex flex-wrap items-end gap-1.5">
        {tables.map((t, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <div className="w-8 rounded-md bg-primary/80" style={{ height: `${12 + (t.size / maxSize) * 110}px` }} title={`${t.size} keys`} />
            <span className="font-mono text-xs text-muted">{t.label}</span>
          </div>
        ))}
        {tables.length === 0 && <p className="text-sm text-muted">No tables yet.</p>}
      </div>
      <Outcome>
        {strategy === 'none'
          ? 'Nothing is merged, so tables accumulate and reads have more places to look.'
          : r.writeAmp > 4
            ? 'Merging keeps reads cheap but rewrites the same data many times.'
            : r.readAmp > 1.5
              ? 'Writes are cheap, but a lookup still has to check several tables. A Bloom filter would skip most.'
              : 'Reads and writes are both within budget.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Bloom filter */

export const BLOOM_WORDS = ['apple', 'banana', 'cherry', 'date', 'elder', 'fig', 'grape', 'honeydew', 'kiwi', 'lemon', 'mango', 'nectarine', 'orange', 'papaya'];

export function bloomPositions(word: string, k: number, m: number) {
  const h1 = hash32(word);
  const h2 = hash32(`${word}#salt`) | 1;
  return Array.from({ length: k }, (_, i) => (h1 + i * h2) % m);
}

export function bloomStats(items: string[], m: number, k: number) {
  const bits = new Array(m).fill(false) as boolean[];
  for (const w of items) for (const p of bloomPositions(w, k, m)) bits[p] = true;
  const theoretical = Math.pow(1 - Math.exp((-k * items.length) / m), k);
  let fp = 0;
  const probes = 2000;
  for (let i = 0; i < probes; i++) if (bloomPositions(`absent-${i}`, k, m).every((p) => bits[p])) fp++;
  return { bits, theoretical, empirical: fp / probes };
}

export function BloomSim({ onSolve }: SimProps) {
  const [m, setM] = useState(32);
  const [k, setK] = useState(1);
  const [n, setN] = useState(10);
  const [query, setQuery] = useState('mango');
  const items = useMemo(() => BLOOM_WORDS.slice(0, n), [n]);
  const { bits, theoretical, empirical } = useMemo(() => bloomStats(items, m, k), [items, m, k]);
  const qPos = query ? bloomPositions(query.toLowerCase(), k, m) : [];
  const maybe = qPos.length > 0 && qPos.every((p) => bits[p]);
  const reallyIn = items.includes(query.toLowerCase());
  const solved = useChallenge(n >= 10 && m <= 64 && theoretical <= 0.05, onSolve);

  return (
    <SimShell
      challenge="With 10 or more items stored, get the false-positive rate down to 5% or less using no more than 64 bits."
      solved={solved}
      onReset={() => { setM(32); setK(1); setN(10); }}
      controls={
        <>
          <Slider label="Bits (m)" value={m} min={8} max={128} step={8} onChange={setM} />
          <Slider label="Hash functions (k)" value={k} min={1} max={8} onChange={setK} />
          <Slider label="Items stored (n)" value={n} min={1} max={BLOOM_WORDS.length} onChange={setN} />
          <label className="block text-sm">
            <span className="font-medium text-ink">Test a word</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-surface px-2 py-1.5 text-sm text-ink focus:border-primary focus:outline-none" />
          </label>
          <p className={`text-xs font-medium ${maybe ? (reallyIn ? 'text-accent-strong' : 'text-warn-text') : 'text-muted'}`}>
            {query ? (maybe ? (reallyIn ? 'Maybe present, and it really is.' : 'Maybe present, but it is NOT: a false positive.') : 'Definitely not present.') : ''}
          </p>
        </>
      }
      metrics={[
        { label: 'False positives', value: `${(theoretical * 100).toFixed(1)}%`, tone: theoretical <= 0.05 ? 'good' : 'bad' },
        { label: 'Measured', value: `${(empirical * 100).toFixed(1)}%` },
        { label: 'Bits set', value: `${bits.filter(Boolean).length}/${m}` },
        { label: 'Bits per item', value: (m / n).toFixed(1) },
      ]}
      hint="Each stored item sets k bits. A lookup checks the same k bits: if any is 0 the item is definitely absent. The best k is about 0.7 × bits per item."
    >
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.min(m, 16)}, minmax(0, 1fr))` }}>
        {bits.map((b, i) => (
          <div
            key={i}
            className={`flex aspect-square items-center justify-center rounded text-xs font-mono ${b ? 'bg-primary-fill text-on-primary' : 'bg-surface-2 text-muted'} ${qPos.includes(i) ? 'ring-2 ring-accent' : ''}`}
          >
            {b ? 1 : 0}
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">Stored: {items.join(', ')}. Green rings show the bits your test word checks.</p>
      <Outcome>
        {theoretical <= 0.05
          ? 'Enough bits and hashes: few absent words slip through.'
          : bits.filter(Boolean).length > m * 0.7
            ? 'Most bits are set, so many absent words look present. Use more bits or fewer hashes.'
            : 'False positives are still common. Add bits, or tune the number of hashes.'}
      </Outcome>
    </SimShell>
  );
}
