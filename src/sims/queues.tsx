import { useMemo, useState } from 'react';
import type { SimProps } from '../types';
import { createRng } from '../lib/random';
import { ActionButton, Bar, Outcome, Segmented, SimShell, Slider, Toggle, useChallenge, useTicker } from './kit';

/* ---------------------------------------------------------------- Queue as a buffer */

export const QUEUE_TICKS = 300; // 30 s at 100 ms per tick
const BASE_RATE = 1.2;
const BURST_RATE = 4;
const WORKER_RATE = 0.6;

export function queueArrivals(tick: number) {
  return tick % 100 >= 70 ? BURST_RATE : BASE_RATE;
}

interface QState {
  tick: number;
  queue: number[]; // arrival tick of each waiting message
  acc: number;
  workAcc: number;
  drops: number;
  maxWait: number;
  history: number[];
  produced: number;
  consumed: number;
  waitSum: number;
}

export const freshQ = (): QState => ({ tick: 0, queue: [], acc: 0, workAcc: 0, drops: 0, maxWait: 0, history: [], produced: 0, consumed: 0, waitSum: 0 });

export interface QueueOptions {
  /** Multiplier on the arrival rate. */
  producer: number;
  /** Messages one worker finishes per 100 ms tick. */
  perWorker: number;
  /** Workers are offline. */
  down: boolean;
}

export const QUEUE_DEFAULTS: QueueOptions = { producer: 1, perWorker: WORKER_RATE, down: false };

export function queueStep(s: QState, workers: number, capacity: number, o: QueueOptions = QUEUE_DEFAULTS): QState {
  const queue = [...s.queue];
  let acc = s.acc + queueArrivals(s.tick) * o.producer;
  let { drops, produced, consumed, waitSum, maxWait } = s;
  while (acc >= 1 - 1e-9) {
    acc -= 1;
    produced++;
    if (queue.length >= capacity) drops++;
    else queue.push(s.tick);
  }
  let workAcc = o.down ? 0 : s.workAcc + workers * o.perWorker;
  while (workAcc >= 1 - 1e-9 && queue.length) {
    workAcc -= 1;
    const arrived = queue.shift()!;
    consumed++;
    waitSum += s.tick - arrived;
    maxWait = Math.max(maxWait, s.tick - arrived);
  }
  if (!queue.length) workAcc = Math.min(workAcc, 1);
  return { tick: s.tick + 1, queue, acc, workAcc, drops, maxWait, history: [...s.history, queue.length].slice(-QUEUE_TICKS), produced, consumed, waitSum };
}

export function runQueue(workers: number, capacity: number) {
  let s = freshQ();
  for (let i = 0; i < QUEUE_TICKS; i++) s = queueStep(s, workers, capacity);
  return s;
}

export function QueueBufferSim({ onSolve }: SimProps) {
  const [workers, setWorkers] = useState(2);
  const [capacity, setCapacity] = useState(20);
  const [s, setS] = useState(freshQ);
  const [running, setRunning] = useState(false);
  const [producer, setProducer] = useState(100);
  const [speed, setSpeed] = useState(6);
  const [down, setDown] = useState(false);
  const opts: QueueOptions = { producer: producer / 100, perWorker: speed / 10, down };

  const advance = () => {
    if (s.tick >= QUEUE_TICKS) return setRunning(false);
    setS((p) => queueStep(p, workers, capacity, opts));
  };
  useTicker(advance, 60, running);

  const reset = () => { setS(freshQ()); setRunning(false); };
  const done = s.tick >= QUEUE_TICKS;
  const waitS = s.maxWait / 10;
  const standard = producer === 100 && speed === 6 && !down;
  const solved = useChallenge(standard && done && s.drops === 0 && waitS <= 3 && workers <= 4, onSolve);
  const avgWait = s.consumed ? s.waitSum / s.consumed / 10 : 0;
  const last = queueArrivals(Math.max(0, s.tick - 1)) * (producer / 100) * 10;
  const capacityPerSec = down ? 0 : workers * speed;
  const maxH = Math.max(capacity, ...s.history, 1);
  const points = s.history.map((v, i) => `${(i / QUEUE_TICKS) * 600},${120 - (v / maxH) * 110}`).join(' ');

  return (
    <SimShell
      challenge="Survive the 30-second run with 0 dropped messages and nobody waiting more than 3 s, using 4 workers or fewer."
      solved={solved}
      running={running}
      onToggle={() => setRunning((r) => !r)}
      onReset={reset}
      status={done ? 'Run finished. Change the settings and press Reset to try again.' : `Simulated time: ${(s.tick / 10).toFixed(1)} s of 30 s`}
      controls={
        <>
          <Slider label="Workers" value={workers} min={1} max={8} onChange={(v) => { setWorkers(v); reset(); }} />
          <Slider label="Queue capacity" value={capacity} min={5} max={200} step={5} onChange={(v) => { setCapacity(v); reset(); }} />
          <Slider label="Producer speed" value={producer} min={50} max={200} step={10} onChange={setProducer} format={(v) => `${v}%`} />
          <Slider label="Each worker handles" value={speed} min={2} max={12} onChange={setSpeed} format={(v) => `${v}/s`} />
          <Toggle label="Workers offline" description="Simulate a consumer outage." checked={down} onChange={setDown} />
          <ActionButton variant="secondary" onClick={advance} disabled={running || done}>Step 100 ms</ActionButton>
          <p className="text-xs text-muted">At 100%: 12 msg/s normally, with a 3-second burst of 40 msg/s every 10 s. The challenge uses 100% and 6 msg/s per worker.</p>
        </>
      }
      metrics={[
        { label: 'Produced', value: s.produced },
        { label: 'Consumed', value: s.consumed },
        { label: 'In queue', value: s.queue.length },
        { label: 'Dropped', value: s.drops, tone: s.drops ? 'bad' : 'good' },
        { label: 'Average wait', value: `${avgWait.toFixed(1)} s` },
        { label: 'Longest wait', value: `${waitS.toFixed(1)} s`, tone: waitS <= 3 ? 'good' : 'bad' },
        { label: 'Arriving now', value: `${last.toFixed(0)}/s` },
        { label: 'Capacity', value: `${capacityPerSec}/s` },
      ]}
    >
      <svg viewBox="0 0 600 130" className="h-40 w-full rounded-xl bg-surface-2" preserveAspectRatio="none" role="img" aria-label="Queue depth over time">
        {[0, 1, 2].map((b) => (
          <rect key={b} x={(70 + b * 100) * 2} y={0} width={60} height={130} fill="var(--warn)" opacity={0.1} />
        ))}
        <line x1={0} x2={600} y1={120 - (capacity / maxH) * 110} y2={120 - (capacity / maxH) * 110} stroke="var(--danger)" strokeDasharray="4 4" />
        <polyline points={points} fill="none" stroke="var(--primary)" strokeWidth={2.5} />
      </svg>
      <p className="mt-1 text-xs text-muted">Purple line: queue depth. Red dashes: capacity. Shaded bands: traffic bursts.</p>
      <Outcome>
        {s.tick === 0
          ? 'Press Run or Step to start the producer.'
          : down
            ? 'No workers are running, so every message waits and the backlog grows until the queue is full.'
            : s.queue.length >= capacity
              ? 'The queue is full, so new messages are being dropped.'
              : last > capacityPerSec
                ? 'Messages arrive faster than the workers can take them, so the queue is absorbing the difference.'
                : s.queue.length
                  ? 'Workers are faster than arrivals right now, so the backlog is draining.'
                  : 'Workers keep up and nothing is waiting.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Delivery guarantees */

export type DeliveryMode = 'at-most-once' | 'at-least-once' | 'effectively-once';

export function runDelivery(mode: DeliveryMode, loss: number, count: number, seed = 9) {
  const rng = createRng(seed);
  const results: ('ok' | 'lost' | 'dup')[] = [];
  for (let m = 0; m < count; m++) {
    let effects = 0;
    let seen = false;
    let acked = false;
    const maxAttempts = mode === 'at-most-once' ? 1 : 12;
    for (let attempt = 0; attempt < maxAttempts && !acked; attempt++) {
      if (rng.chance(loss)) continue; // message lost on the way
      if (mode !== 'effectively-once' || !seen) effects++;
      seen = true;
      if (!rng.chance(loss)) acked = true; // ack can be lost too
    }
    results.push(effects === 0 ? 'lost' : effects === 1 ? 'ok' : 'dup');
  }
  return results;
}

export function DeliveryGuaranteesSim({ onSolve }: SimProps) {
  const [mode, setMode] = useState<DeliveryMode>('at-most-once');
  const [loss, setLoss] = useState(25);
  const [seed, setSeed] = useState(1);
  const [ran, setRan] = useState(false);
  const results = useMemo(() => runDelivery(mode, loss / 100, 50, seed), [mode, loss, seed]);
  const lost = results.filter((r) => r === 'lost').length;
  const dup = results.filter((r) => r === 'dup').length;
  const solved = useChallenge(ran && loss >= 20 && lost === 0 && dup === 0, onSolve);

  return (
    <SimShell
      challenge="With 20% or more network loss, send 50 orders so that none are lost and none are charged twice."
      solved={solved}
      onReset={() => { setRan(false); setMode('at-most-once'); }}
      controls={
        <>
          <Segmented
            label="Delivery mode"
            value={mode}
            onChange={(v) => { setMode(v); setRan(false); }}
            options={[
              { value: 'at-most-once', label: 'At most once' },
              { value: 'at-least-once', label: 'At least once' },
              { value: 'effectively-once', label: 'At least once + dedupe' },
            ]}
          />
          <Slider label="Network loss (messages and acks)" value={loss} min={0} max={50} onChange={(v) => { setLoss(v); setRan(false); }} format={(v) => `${v}%`} />
          <ActionButton onClick={() => { setSeed((x) => x + 1); setRan(true); }}>Send 50 orders</ActionButton>
        </>
      }
      metrics={[
        { label: 'Processed once', value: ran ? results.length - lost - dup : '—', tone: 'good' },
        { label: 'Lost', value: ran ? lost : '—', tone: lost ? 'bad' : 'good' },
        { label: 'Charged twice+', value: ran ? dup : '—', tone: dup ? 'bad' : 'good' },
        { label: 'Mode', value: mode.replace(/-/g, ' ') },
      ]}
      hint="At most once never retries. At least once retries until it gets an ack, so a lost ack causes a resend. Dedupe means the consumer remembers order IDs it has already handled."
    >
      {ran ? (
        <div className="grid grid-cols-10 gap-1.5">
          {results.map((r, i) => (
            <div
              key={i}
              title={`Order ${i + 1}: ${r}`}
              className={`flex aspect-square items-center justify-center rounded-md text-xs font-semibold text-on-primary ${r === 'ok' ? 'bg-accent-fill' : r === 'lost' ? 'bg-danger-fill' : 'bg-primary-fill'}`}
            >
              {r === 'ok' ? '✓' : r === 'lost' ? '✗' : '2×'}
            </div>
          ))}
        </div>
      ) : (
        <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-line text-sm text-muted">Pick a mode and send the orders.</div>
      )}
      <div className="mt-2 flex gap-4 text-xs text-muted">
        <span><b className="text-accent-strong">✓</b> once</span>
        <span><b className="text-danger-text">✗</b> lost</span>
        <span><b className="text-primary">2×</b> duplicate effect</span>
      </div>
      <Outcome>
        {!ran
          ? 'Nothing sent yet.'
          : mode === 'at-most-once'
            ? `No retries: ${lost} orders were lost on the way and none were repeated.`
            : mode === 'at-least-once'
              ? `Retries saved every order that could be saved, but ${dup} were charged more than once because an acknowledgement was lost.`
              : 'Retries still happened, but the consumer recognised repeated order IDs and skipped them.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Partitioned log */

export const LOG_RATE = 900;
export const CONSUMER_CAPACITY = 100;

export function logAssignment(partitions: number, consumers: number) {
  const assigned: number[][] = Array.from({ length: consumers }, () => []);
  // Range assignor: contiguous blocks of partitions, the first consumers get one extra.
  const per = Math.floor(partitions / consumers);
  const extra = partitions % consumers;
  let p = 0;
  for (let c = 0; c < consumers; c++) {
    const n = per + (c < extra ? 1 : 0);
    for (let i = 0; i < n; i++) assigned[c].push(p++);
  }
  const perPartition = LOG_RATE / partitions;
  const loads = assigned.map((ps) => ps.length * perPartition);
  const lagGrowth = loads.reduce((sum, l) => sum + Math.max(0, l - CONSUMER_CAPACITY), 0);
  const idle = assigned.filter((ps) => ps.length === 0).length;
  return { assigned, loads, lagGrowth, idle };
}

export function PartitionedLogSim({ onSolve }: SimProps) {
  const [partitions, setPartitions] = useState(4);
  const [consumers, setConsumers] = useState(6);
  const { assigned, loads, lagGrowth, idle } = logAssignment(partitions, consumers);
  const solved = useChallenge(lagGrowth === 0 && idle === 0, onSolve);

  return (
    <SimShell
      challenge="Keep up with 900 msg/s (no growing lag) with no idle consumers. Each consumer can handle 100 msg/s."
      solved={solved}
      onReset={() => { setPartitions(4); setConsumers(6); }}
      controls={
        <>
          <Slider label="Partitions in the topic" value={partitions} min={1} max={16} onChange={setPartitions} />
          <Slider label="Consumers in the group" value={consumers} min={1} max={16} onChange={setConsumers} />
          <p className="text-xs text-muted">A partition is read by exactly one consumer in a group, so ordering per key is kept.</p>
        </>
      }
      metrics={[
        { label: 'Lag growth', value: `${lagGrowth.toFixed(0)}/s`, tone: lagGrowth ? 'bad' : 'good' },
        { label: 'Idle consumers', value: idle, tone: idle ? 'warn' : 'good' },
        { label: 'Per partition', value: `${(LOG_RATE / partitions).toFixed(0)}/s` },
        { label: 'Total capacity', value: `${consumers * CONSUMER_CAPACITY}/s` },
      ]}
    >
      <div className="space-y-2">
        {assigned.map((ps, c) => (
          <div key={c} className="flex items-center gap-2">
            <Bar label={`Consumer ${c + 1}`} value={loads[c]} max={CONSUMER_CAPACITY * 2} tone={loads[c] > CONSUMER_CAPACITY ? 'danger' : ps.length ? 'accent' : 'warn'} suffix="/s" />
            <span className="w-28 shrink-0 truncate font-mono text-xs text-muted">{ps.length ? ps.map((p) => `p${p}`).join(' ') : 'idle'}</span>
          </div>
        ))}
      </div>
      <Outcome>
        {idle
          ? `There are more consumers than partitions, so ${idle} have nothing to read.`
          : lagGrowth
            ? 'Some consumers are handed more than they can process, so they fall further behind every second.'
            : 'Every consumer has work it can keep up with.'}
      </Outcome>
    </SimShell>
  );
}
