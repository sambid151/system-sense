import { useMemo, useState } from 'react';
import type { SimProps } from '../types';
import { ActionButton, Outcome, Segmented, SimShell, Slider, Toggle, useChallenge } from './kit';
import { runAutoscale, runBulkhead, runDlq, runWrites, TRAFFIC, type WritePolicy } from './topicModels';

export function AutoscalingSim({ onSolve }: SimProps) {
  const [min, setMin] = useState(2);
  const [max, setMax] = useState(8);
  const [target, setTarget] = useState(90);
  const [boot, setBoot] = useState(5);
  const r = useMemo(() => runAutoscale(min, max, target, boot), [min, max, target, boot]);
  const solved = useChallenge(boot >= 4 && r.droppedShare <= 0.01 && r.avgInstances <= 12, onSolve);
  const line = (values: number[]) => values.map((v, i) => `${i * 10},${130 - (Math.min(v, 2000) / 2000) * 125}`).join(' ');

  return (
    <SimShell
      challenge="With a boot time of 4 minutes or more, drop 1% of requests or fewer while averaging 12 instances or fewer."
      solved={solved}
      onReset={() => { setMin(2); setMax(8); setTarget(90); setBoot(5); }}
      controls={
        <>
          <Slider label="Minimum instances" value={min} min={1} max={14} onChange={setMin} />
          <Slider label="Maximum instances" value={max} min={4} max={30} onChange={setMax} />
          <Slider label="Target utilisation" value={target} min={30} max={100} step={5} onChange={setTarget} format={(v) => `${v}%`} />
          <Slider label="Boot time" value={boot} min={1} max={8} onChange={setBoot} format={(v) => `${v} min`} />
        </>
      }
      metrics={[
        { label: 'Dropped', value: `${(r.droppedShare * 100).toFixed(1)}%`, tone: r.droppedShare <= 0.01 ? 'good' : 'bad' },
        { label: 'Avg instances', value: r.avgInstances.toFixed(1), tone: r.avgInstances <= 12 ? 'good' : 'warn' },
        { label: 'Peak traffic', value: '1000/s' },
        { label: 'Per instance', value: '100/s' },
      ]}
    >
      <svg viewBox="0 0 600 135" className="w-full rounded-xl bg-surface-2" preserveAspectRatio="none" role="img" aria-label="Traffic and ready capacity over an hour">
        <polyline fill="none" stroke="var(--primary)" strokeWidth={2} points={line(TRAFFIC)} />
        <polyline fill="none" stroke="var(--accent)" strokeWidth={2} points={line(r.capacity)} />
      </svg>
      <p className="mt-1 text-xs text-muted">Purple: traffic over one hour. Green: capacity that has finished booting.</p>
      <Outcome>
        {r.droppedShare > 0.01
          ? 'Capacity arrives after the traffic does. Keep more headroom (a lower target or higher minimum) and allow a high enough maximum.'
          : r.avgInstances > 12
            ? 'Nothing is dropped, but many instances sit idle.'
            : 'Enough headroom to ride out the boot delay without paying for the peak all hour.'}
      </Outcome>
    </SimShell>
  );
}

export function WritePoliciesSim({ onSolve }: SimProps) {
  const [policy, setPolicy] = useState<WritePolicy>('cache-aside');
  const [writePct, setWritePct] = useState(50);
  const [crash, setCrash] = useState(true);
  const r = useMemo(() => runWrites(policy, writePct, crash), [policy, writePct, crash]);
  const solved = useChallenge(crash && writePct >= 40 && r.lost === 0 && r.avgRead <= 4, onSolve);

  return (
    <SimShell
      challenge="With a cache crash and at least 40% writes, lose no writes and keep the average read at 4 ms or less."
      solved={solved}
      onReset={() => { setPolicy('cache-aside'); setWritePct(50); setCrash(true); }}
      controls={
        <>
          <Segmented label="Write policy" value={policy} onChange={setPolicy} options={[{ value: 'cache-aside', label: 'Cache-aside' }, { value: 'write-through', label: 'Write-through' }, { value: 'write-back', label: 'Write-back' }]} />
          <Slider label="Share of writes" value={writePct} min={10} max={90} step={10} onChange={setWritePct} format={(v) => `${v}%`} />
          <Toggle label="Cache crashes once" description="Everything in memory is lost." checked={crash} onChange={setCrash} />
        </>
      }
      metrics={[
        { label: 'Writes lost', value: r.lost, tone: r.lost ? 'bad' : 'good' },
        { label: 'Avg read', value: `${r.avgRead.toFixed(1)} ms`, tone: r.avgRead <= 4 ? 'good' : 'warn' },
        { label: 'Avg write', value: `${r.avgWrite.toFixed(1)} ms` },
        { label: 'DB writes', value: `${r.dbWrites} / ${r.writes}` },
      ]}
    >
      <Outcome>
        {policy === 'write-back'
          ? r.lost
            ? 'Writes are fast and batched, but keys not yet flushed vanished with the cache.'
            : 'Writes are fast and the database sees far fewer of them.'
          : policy === 'write-through'
            ? 'Every write reaches the database before replying, and the cache stays warm for reads.'
            : 'Each write deletes the cached copy, so the next read of that key goes to the database.'}
      </Outcome>
    </SimShell>
  );
}

const CASES = [
  { text: 'A bank transfer while two data centres cannot talk.', answer: 'CP', why: 'Moving money on stale data can overdraw, so refusing is safer.' },
  { text: 'A “like” button on a video during a network split.', answer: 'AP', why: 'A slightly wrong count is harmless and can be merged later.' },
  { text: 'Selling the last seat on a flight from two regions.', answer: 'CP', why: 'Two passengers must not get the same seat.' },
  { text: 'Adding items to a shopping cart while a region is cut off.', answer: 'AP', why: 'Keeping the cart usable matters; carts can be merged.' },
] as const;

export function CapSim({ onSolve }: SimProps) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<'CP' | 'AP' | null>(null);
  const [streak, setStreak] = useState(0);
  const current = CASES[index % CASES.length];
  const solved = useChallenge(streak >= 4, onSolve);
  const choose = (choice: 'CP' | 'AP') => {
    setPicked(choice);
    setStreak((s) => (choice === current.answer ? s + 1 : 0));
  };

  return (
    <SimShell
      challenge="The network is split. Choose what the system should do in 4 situations in a row."
      status={`Streak: ${streak} / 4`}
      solved={solved}
      onReset={() => { setIndex(0); setPicked(null); setStreak(0); }}
      controls={
        <>
          <ActionButton variant="secondary" onClick={() => choose('CP')} disabled={picked !== null}>Refuse until connected (CP)</ActionButton>
          <ActionButton variant="secondary" onClick={() => choose('AP')} disabled={picked !== null}>Answer with what we have (AP)</ActionButton>
          <ActionButton onClick={() => { setIndex((i) => i + 1); setPicked(null); }} disabled={picked === null}>Next situation</ActionButton>
        </>
      }
    >
      <p className="mb-3 font-medium text-ink">{current.text}</p>
      <div className="flex items-center justify-center gap-3 text-center text-sm font-semibold text-ink">
        <div className="rounded-xl border-2 border-primary bg-primary-soft px-4 py-3">Region A</div>
        <span className="text-xl text-danger-text" aria-label="connection cut">✂</span>
        <div className="rounded-xl border-2 border-primary bg-primary-soft px-4 py-3">Region B</div>
      </div>
      <Outcome>{picked === null ? 'Neither region can hear the other. What should a request do?' : `${picked === current.answer ? 'Good choice. ' : 'That is risky here. '}${current.why}`}</Outcome>
    </SimShell>
  );
}

export function DeadLetterSim({ onSolve }: SimProps) {
  const [max, setMax] = useState(0);
  const [dlq, setDlq] = useState(false);
  const r = useMemo(() => runDlq(max, dlq), [max, dlq]);
  const solved = useChallenge(r.blockedAt === null && r.lost === 0 && r.processed === 18, onSolve);
  const color = { ok: 'bg-accent-fill text-on-primary', dead: 'bg-warn-fill text-on-primary', lost: 'bg-danger-fill text-on-primary', waiting: 'bg-line text-ink' };

  return (
    <SimShell
      challenge="Process all 18 good messages, lose none, and do not let the 2 broken ones block the queue."
      solved={solved}
      onReset={() => { setMax(0); setDlq(false); }}
      controls={
        <>
          <Slider label="Maximum attempts" value={max} min={0} max={6} onChange={setMax} format={(v) => (v ? String(v) : 'unlimited')} />
          <Toggle label="Dead-letter queue" description="Keep messages that run out of attempts." checked={dlq} onChange={setDlq} />
        </>
      }
      metrics={[
        { label: 'Processed', value: r.processed, tone: r.processed === 18 ? 'good' : 'warn' },
        { label: 'Dead-lettered', value: r.dead },
        { label: 'Lost', value: r.lost, tone: r.lost ? 'bad' : 'good' },
        { label: 'Attempts', value: r.attempts },
      ]}
    >
      <div className="grid grid-cols-10 gap-1.5">
        {r.status.map((s, i) => (
          <div key={i} title={`Message ${i + 1}: ${s}`} className={`flex aspect-square items-center justify-center rounded-md text-xs font-semibold ${color[s]}`}>
            {i + 1}
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">Green processed · amber dead-lettered · red lost · grey still waiting.</p>
      <Outcome>
        {r.blockedAt !== null
          ? `Message ${r.blockedAt + 1} fails every time and is retried forever, so everything behind it waits.`
          : r.lost
            ? 'Messages that ran out of attempts were thrown away.'
            : r.processed < 18
              ? 'The limit is so low that messages with temporary failures were given up on.'
              : 'Temporary failures recovered on retry, and only the broken messages were set aside.'}
      </Outcome>
    </SimShell>
  );
}

export function BulkheadSim({ onSolve }: SimProps) {
  const [isolate, setIsolate] = useState(false);
  const [threads, setThreads] = useState(16);
  const [slow, setSlow] = useState(true);
  const r = useMemo(() => runBulkhead(isolate, threads, slow), [isolate, threads, slow]);
  const solved = useChallenge(slow && r.checkout >= 0.99 && r.reports > 0, onSolve);

  return (
    <SimShell
      challenge="While the reports database is slow, keep 99% of checkouts working without switching reports off."
      solved={solved}
      onReset={() => { setIsolate(false); setThreads(16); setSlow(true); }}
      controls={
        <>
          <Toggle label="Separate pools" description="Give reports their own limit." checked={isolate} onChange={setIsolate} />
          {isolate && <Slider label="Threads for reports (of 20)" value={threads} min={1} max={19} onChange={setThreads} />}
          <Toggle label="Reports database is slow" checked={slow} onChange={setSlow} />
        </>
      }
      metrics={[
        { label: 'Checkout success', value: `${(r.checkout * 100).toFixed(0)}%`, tone: r.checkout >= 0.99 ? 'good' : 'bad' },
        { label: 'Reports served', value: `${(r.reports * 100).toFixed(0)}%` },
        { label: 'Total threads', value: 20 },
        { label: 'Checkout needs', value: 8 },
      ]}
    >
      <Outcome>
        {r.checkout >= 0.99
          ? slow && isolate
            ? 'Slow reports fill only their own pool, so checkout keeps its threads. Some reports are refused.'
            : 'Every checkout finds a free thread.'
          : isolate
            ? 'The report pool is so large that checkout does not have the 8 threads it needs.'
            : 'Slow reports hold nearly every shared thread, so checkout has nowhere to run.'}
      </Outcome>
    </SimShell>
  );
}
