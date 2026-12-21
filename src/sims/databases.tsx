import { useMemo, useState } from 'react';
import type { SimProps } from '../types';
import { createRng, hash32 } from '../lib/random';
import { Bar, Outcome, Segmented, SimShell, Slider, Toggle, useChallenge } from './kit';

/* ---------------------------------------------------------------- Quorums */

export function quorumTrial(n: number, w: number, r: number, down: number, trials: number, seed = 5) {
  const rng = createRng(seed);
  const healthy = n - down;
  if (healthy < w || healthy < r) return { writeOk: healthy >= w, readOk: healthy >= r, stale: trials };
  let stale = 0;
  const ids = Array.from({ length: n }, (_, i) => i);
  for (let t = 0; t < trials; t++) {
    // Down nodes are random each trial; writes and reads each pick from the healthy nodes.
    const shuffled = [...ids].sort(() => rng.next() - 0.5);
    const up = shuffled.slice(0, healthy);
    const writeSet = new Set([...up].sort(() => rng.next() - 0.5).slice(0, w));
    const readSet = [...up].sort(() => rng.next() - 0.5).slice(0, r);
    if (!readSet.some((x) => writeSet.has(x))) stale++;
  }
  return { writeOk: true, readOk: true, stale };
}

export function QuorumSim({ onSolve }: SimProps) {
  const [n, setN] = useState(3);
  const [w, setW] = useState(1);
  const [r, setR] = useState(1);
  const [down, setDown] = useState(0);
  const W = Math.min(w, n);
  const R = Math.min(r, n);
  const result = useMemo(() => quorumTrial(n, W, R, down, 100), [n, W, R, down]);
  const overlap = R + W > n;
  const solved = useChallenge(down >= 1 && result.writeOk && result.readOk && result.stale === 0 && overlap, onSolve);

  return (
    <SimShell
      challenge="With at least one replica down, keep both reads and writes working and get 0 stale reads out of 100."
      solved={solved}
      onReset={() => { setN(3); setW(1); setR(1); setDown(0); }}
      controls={
        <>
          <Slider label="Replicas (N)" value={n} min={1} max={7} onChange={setN} />
          <Slider label="Write quorum (W)" value={W} min={1} max={n} onChange={setW} />
          <Slider label="Read quorum (R)" value={R} min={1} max={n} onChange={setR} />
          <Slider label="Replicas down" value={down} min={0} max={Math.max(0, n - 1)} onChange={setDown} />
        </>
      }
      metrics={[
        { label: 'R + W > N ?', value: overlap ? 'yes' : 'no', tone: overlap ? 'good' : 'bad' },
        { label: 'Writes', value: result.writeOk ? 'working' : 'blocked', tone: result.writeOk ? 'good' : 'bad' },
        { label: 'Reads', value: result.readOk ? 'working' : 'blocked', tone: result.readOk ? 'good' : 'bad' },
        { label: 'Stale / 100', value: result.writeOk && result.readOk ? result.stale : '—', tone: result.stale === 0 ? 'good' : 'bad' },
      ]}
      hint="A write succeeds when W replicas confirm it. A read asks R replicas and keeps the newest answer. If the two groups always share a replica, every read sees the latest write."
    >
      <div className="flex flex-wrap justify-center gap-3 py-4">
        {Array.from({ length: n }, (_, i) => {
          const isDown = i >= n - down;
          return (
            <div key={i} className={`flex size-16 flex-col items-center justify-center rounded-2xl border-2 text-xs font-semibold ${isDown ? 'border-danger/40 bg-danger/10 text-danger-text' : 'border-accent/40 bg-accent-soft text-accent-strong'}`}>
              <span>R{i + 1}</span>
              <span className="text-xs font-medium">{isDown ? 'down' : 'up'}</span>
            </div>
          );
        })}
      </div>
      <p className="text-center text-sm text-muted">
        Writes wait for <b className="text-ink">{W}</b> of {n}; reads ask <b className="text-ink">{R}</b> of {n}; {n - down} are reachable.
      </p>
      <Outcome>
        {!result.writeOk || !result.readOk
          ? 'Too few replicas are reachable to meet the quorum, so requests are refused.'
          : result.stale
            ? 'Some reads asked only replicas the latest write had not reached.'
            : overlap
              ? 'Every read group shares a replica with the write group, so reads are current.'
              : 'No stale reads in this run, but the groups need not overlap, so it is not guaranteed.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Partitioning */

const USER_NAMES = ['aarav', 'abby', 'adam', 'aisha', 'alex', 'amir', 'ana', 'arjun', 'ben', 'bella', 'carlos', 'chen', 'dev', 'diya', 'emma', 'ethan', 'fatima', 'grace', 'hana', 'ivan', 'jade', 'kabir', 'lena', 'liam', 'maya', 'mia', 'noah', 'omar', 'priya', 'rahul', 'sara', 'sofia', 'tara', 'uma', 'vik', 'yuki', 'zoe'];
const CELEB = 'aarav_official';

export function partitionLoads(strategy: 'range' | 'hash', partitions: number, celebrity: boolean, salt: number) {
  const loads = Array(partitions).fill(0) as number[];
  const add = (key: string, share: number, saltBuckets: number) => {
    for (let b = 0; b < saltBuckets; b++) {
      const k = saltBuckets > 1 ? `${key}#${b}` : key;
      let p: number;
      if (strategy === 'hash') p = hash32(k) % partitions;
      else p = Math.min(partitions - 1, Math.floor(((k.charCodeAt(0) - 97) / 26) * partitions));
      loads[p] += share / saltBuckets;
    }
  };
  const normalShare = celebrity ? 0.7 : 1;
  for (const u of USER_NAMES) add(u, normalShare / USER_NAMES.length, 1);
  if (celebrity) add(CELEB, 0.3, salt);
  const avg = 1 / partitions;
  return { loads, ratio: Math.max(...loads) / avg };
}

export function PartitioningSim({ onSolve }: SimProps) {
  const [strategy, setStrategy] = useState<'range' | 'hash'>('range');
  const [celebrity, setCelebrity] = useState(true);
  const [salt, setSalt] = useState(1);
  const partitions = 6;
  const { loads, ratio } = partitionLoads(strategy, partitions, celebrity, salt);
  const solved = useChallenge(celebrity && ratio <= 1.5, onSolve);

  return (
    <SimShell
      challenge="With the celebrity account sending 30% of all traffic, get the busiest partition to 1.5× its fair share or less."
      solved={solved}
      onReset={() => { setStrategy('range'); setCelebrity(true); setSalt(1); }}
      controls={
        <>
          <Segmented
            label="Partition key strategy"
            value={strategy}
            onChange={setStrategy}
            options={[
              { value: 'range', label: 'Range (A–Z)' },
              { value: 'hash', label: 'Hash of user id' },
            ]}
          />
          <Toggle label="Celebrity account" description="One user receives 30% of all traffic." checked={celebrity} onChange={setCelebrity} />
          <Slider label="Split hot key into sub-keys" value={salt} min={1} max={12} onChange={setSalt} format={(v) => (v === 1 ? 'off' : `${v} buckets`)} />
        </>
      }
      metrics={[
        { label: 'Busiest / fair', value: `${ratio.toFixed(2)}×`, tone: ratio <= 1.5 ? 'good' : 'bad' },
        { label: 'Partitions', value: partitions },
        { label: 'Users', value: USER_NAMES.length + (celebrity ? 1 : 0) },
        { label: 'Hot key split', value: salt === 1 ? 'no' : `${salt}×` },
      ]}
      hint="Splitting a hot key appends a suffix (aarav_official#0 … #N) so its writes spread across partitions. Reads then have to gather from every bucket."
    >
      <div className="space-y-2">
        {loads.map((l, i) => (
          <Bar key={i} label={`Shard ${i + 1}`} value={l * 100} max={60} suffix="%" tone={l / (1 / partitions) > 1.5 ? 'danger' : 'accent'} />
        ))}
      </div>
      <Outcome>
        {ratio <= 1.5
          ? celebrity && salt > 1
            ? 'The hot key is split into sub-keys, so no shard is far above its share. Reading that account now means gathering from several shards.'
            : 'Load is close to even across the shards.'
          : celebrity
            ? strategy === 'hash'
              ? 'Hashing spreads the ordinary users, but the celebrity is a single key and still lands on one shard.'
              : 'Range partitioning piles similar names together, and the celebrity makes that shard even hotter.'
            : strategy === 'range'
              ? 'Names are not evenly spread across the alphabet, so some ranges are much busier.'
              : 'With so few users, hashing can still leave some shards busier than others.'}
      </Outcome>
    </SimShell>
  );
}
