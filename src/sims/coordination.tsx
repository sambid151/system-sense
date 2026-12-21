import { useMemo, useState } from 'react';
import type { SimProps } from '../types';
import { createRng } from '../lib/random';
import { ActionButton, AxisLabels, LogList, Outcome, Segmented, SimShell, Slider, Toggle, useChallenge, useTicker } from './kit';

/* ---------------------------------------------------------------- Failure detection */

export const CRASH_AT = 20;
export const FD_DURATION = 30;

export function runHeartbeats(interval: number, timeout: number, seed: number) {
  const rng = createRng(seed);
  const arrivals: number[] = [];
  for (let t = 0; t < CRASH_AT; t += interval) {
    // Normal network: 50–150 ms. 5% of heartbeats hit a congested link and take 1.5–2.5 s more.
    let delay = 0.05 + rng.next() * 0.1;
    if (rng.chance(0.05)) delay += 1.5 + rng.next();
    arrivals.push(t + delay);
  }
  arrivals.sort((a, b) => a - b);
  const falseAlarms: number[] = [];
  let last = 0;
  for (const a of arrivals) {
    if (a - last > timeout && last + timeout < CRASH_AT) falseAlarms.push(last + timeout);
    last = Math.max(last, a);
  }
  const lastBeat = arrivals.length ? arrivals[arrivals.length - 1] : 0;
  const detectedAt = Math.max(lastBeat, 0) + timeout;
  return { arrivals, falseAlarms, detectionSeconds: Math.max(0, detectedAt - CRASH_AT), detectedAt };
}

export function FailureDetectionSim({ onSolve }: SimProps) {
  const [interval, setIntervalS] = useState(1);
  const [timeout, setTimeoutS] = useState(1.5);
  const [seed, setSeed] = useState(3);
  const r = useMemo(() => runHeartbeats(interval, timeout, seed), [interval, timeout, seed]);
  const solved = useChallenge(r.falseAlarms.length === 0 && r.detectionSeconds <= 4, onSolve);
  const x = (t: number) => 10 + (t / FD_DURATION) * 580;

  return (
    <SimShell
      challenge="Raise zero false alarms while the node is healthy, and detect the real crash at 20 s within 4 s."
      solved={solved}
      onReset={() => { setIntervalS(1); setTimeoutS(1.5); setSeed(3); }}
      controls={
        <>
          <Slider label="Heartbeat every" value={interval} min={0.2} max={3} step={0.1} onChange={setIntervalS} format={(v) => `${v.toFixed(1)} s`} />
          <Slider label="Suspect after silence of" value={timeout} min={0.5} max={10} step={0.1} onChange={setTimeoutS} format={(v) => `${v.toFixed(1)} s`} />
          <ActionButton variant="secondary" onClick={() => setSeed((s) => s + 1)}>Try a different network day</ActionButton>
        </>
      }
      metrics={[
        { label: 'False alarms', value: r.falseAlarms.length, tone: r.falseAlarms.length ? 'bad' : 'good' },
        { label: 'Detection time', value: `${r.detectionSeconds.toFixed(1)} s`, tone: r.detectionSeconds <= 4 ? 'good' : 'bad' },
        { label: 'Heartbeats', value: r.arrivals.length },
        { label: 'Beats per minute', value: Math.round(60 / interval) },
      ]}
      hint="A good setting should hold on other network days too. Press the button a few times to check."
    >
      <div className="relative">
        <svg viewBox="0 0 600 90" preserveAspectRatio="none" className="block h-24 w-full rounded-xl bg-surface-2" role="img" aria-label="Heartbeat timeline">
          <rect x={x(CRASH_AT)} y={0} width={x(FD_DURATION) - x(CRASH_AT)} height={90} fill="var(--danger)" opacity={0.08} />
          {r.arrivals.map((a, i) => (
            <line key={i} x1={x(a)} x2={x(a)} y1={25} y2={55} stroke="var(--accent)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          ))}
          <line x1={x(r.detectedAt)} x2={x(r.detectedAt)} y1={10} y2={80} stroke="var(--primary)" strokeWidth={2} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        </svg>
        {r.falseAlarms.map((f, i) => (
          <span key={i} aria-hidden className="absolute bottom-1 -translate-x-1/2 text-sm text-danger-text" style={{ left: `${(x(f) / 600) * 100}%` }}>⚠</span>
        ))}
      </div>
      <AxisLabels labels={[0, 10, 20, 30].map((t) => ({ at: x(t) / 600, text: `${t}s` }))} />
      <p className="mt-1 text-xs text-muted">Green ticks: heartbeats arriving. Shaded: after the node crashed. Purple dashed line: when the crash was detected. ⚠ marks a false alarm, where a healthy node was declared dead.</p>
      <Outcome>
        {r.falseAlarms.length
          ? 'The timeout is shorter than some normal gaps, so a healthy node was declared dead.'
          : r.detectionSeconds > 4
            ? 'No false alarms, but the long timeout means the real crash is noticed late.'
            : 'The timeout covers normal delays and still spots the crash quickly.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Raft leader election */

type RaftRole = 'follower' | 'candidate' | 'leader' | 'down';
interface RaftNode {
  id: number;
  role: RaftRole;
  term: number;
  votedFor: number | null;
  votes: number;
  timer: number;
}

const RAFT_N = 5;

function newTimer(randomized: boolean, rng: ReturnType<typeof createRng>) {
  return randomized ? 15 + rng.int(16) : 15; // ticks of 10 ms: 150–300 ms or always 150 ms
}

function initialRaft(): RaftNode[] {
  return Array.from({ length: RAFT_N }, (_, id) => ({ id, role: id === 0 ? 'leader' : 'follower', term: 1, votedFor: 0, votes: 0, timer: 15 }));
}

interface RaftState {
  nodes: RaftNode[];
  tick: number;
  crashedTerm: number | null;
  log: { id: number; text: string; tone?: 'good' | 'bad' | 'neutral' }[];
  /** Vote requests in flight: [deliverAtTick, fromId, term] */
  inflight: [number, number, number][];
}

export function raftStep(s: RaftState, randomized: boolean, rng: ReturnType<typeof createRng>): RaftState {
  const nodes = s.nodes.map((n) => ({ ...n }));
  const log = [...s.log];
  let inflight = [...s.inflight];
  const tick = s.tick + 1;
  const hasLeader = nodes.some((n) => n.role === 'leader');

  // Deliver vote requests (20 ms network delay).
  const arriving = inflight.filter(([at]) => at <= tick);
  inflight = inflight.filter(([at]) => at > tick);
  for (const [, from, term] of arriving) {
    const cand = nodes[from];
    for (const n of nodes) {
      if (n.id === from || n.role === 'down') continue;
      if (term > n.term) {
        n.term = term;
        n.votedFor = null;
        if (n.role !== 'follower') n.role = 'follower';
      }
      if (term === n.term && (n.votedFor === null || n.votedFor === from) && cand.role === 'candidate' && cand.term === term) {
        n.votedFor = from;
        n.timer = newTimer(randomized, rng);
        cand.votes++;
      }
    }
    if (cand.role === 'candidate' && cand.term === term && cand.votes > RAFT_N / 2) {
      cand.role = 'leader';
      // The new leader's first heartbeat turns every other live node into its follower.
      for (const n of nodes) {
        if (n.id !== from && n.role !== 'down') {
          n.role = 'follower';
          n.term = term;
          n.votedFor = from;
        }
      }
      log.unshift({ id: tick * 10 + from, text: `Node ${from + 1} wins term ${term} with ${cand.votes} votes`, tone: 'good' });
    }
  }

  // Election timers only run when there is no leader sending heartbeats.
  if (!hasLeader) {
    const splitTerms = new Set<number>();
    for (const n of nodes) {
      if (n.role === 'down' || n.role === 'leader') continue;
      n.timer--;
      if (n.timer <= 0) {
        if (n.role === 'candidate') splitTerms.add(n.term);
        n.role = 'candidate';
        n.term++;
        n.votedFor = n.id;
        n.votes = 1;
        n.timer = newTimer(randomized, rng);
        inflight.push([tick + 2, n.id, n.term]);
      }
    }
    for (const t of splitTerms) log.unshift({ id: tick * 10 + t, text: `Term ${t}: split vote, nobody reached a majority`, tone: 'bad' });
  }
  return { ...s, nodes, tick, log: log.slice(0, 30), inflight };
}

export function RaftSim({ onSolve }: SimProps) {
  const [randomized, setRandomized] = useState(false);
  const rng = useMemo(() => createRng(21), []);
  const fresh = (): RaftState => ({ nodes: initialRaft(), tick: 0, crashedTerm: null, log: [], inflight: [] });
  const [s, setS] = useState(fresh);

  const leader = s.nodes.find((n) => n.role === 'leader');
  const running = !leader && s.tick < 400;
  useTicker(() => setS((p) => raftStep(p, randomized, rng)), 40, running && s.crashedTerm !== null);

  const crashLeader = () =>
    setS((p) => {
      const nodes = p.nodes.map((n) => {
        if (n.role === 'leader') return { ...n, role: 'down' as RaftRole };
        // Followers that heard the last heartbeat at the same moment start their timers together.
        return { ...n, timer: newTimer(randomized, rng) };
      });
      const crashed = p.nodes.find((n) => n.role === 'leader');
      return {
        ...p,
        nodes,
        crashedTerm: crashed ? crashed.term : p.crashedTerm,
        log: [{ id: p.tick * 10 + 9, text: `Leader node ${(crashed?.id ?? 0) + 1} crashed in term ${crashed?.term}`, tone: 'bad' as const }, ...p.log],
      };
    });

  const restartDown = () =>
    setS((p) => ({ ...p, nodes: p.nodes.map((n) => (n.role === 'down' ? { ...n, role: 'follower' as RaftRole, timer: newTimer(randomized, rng) } : n)) }));

  const electedQuickly = Boolean(leader && s.crashedTerm !== null && leader.term - s.crashedTerm <= 2);
  const solved = useChallenge(electedQuickly, onSolve);
  const roleStyle: Record<RaftRole, string> = {
    leader: 'border-accent-fill bg-accent-fill text-on-primary',
    candidate: 'border-warn bg-warn/15 text-ink',
    follower: 'border-primary/40 bg-primary-soft text-ink',
    down: 'border-danger/40 bg-danger/10 text-danger-text',
  };

  return (
    <SimShell
      challenge="Crash the leader and get a new leader elected within 2 terms."
      solved={solved}
      onReset={() => setS(fresh())}
      status={leader ? `Leader: node ${leader.id + 1} (term ${leader.term})` : s.crashedTerm !== null ? `No leader · ${(s.tick * 10).toLocaleString()} ms since crash` : undefined}
      controls={
        <>
          <Segmented
            label="Election timeout"
            value={randomized ? 'random' : 'fixed'}
            onChange={(v) => { setRandomized(v === 'random'); setS(fresh()); }}
            options={[
              { value: 'fixed', label: 'Fixed 150 ms' },
              { value: 'random', label: 'Random 150–300 ms' },
            ]}
          />
          <ActionButton variant="danger" onClick={crashLeader} disabled={!leader}>Crash the leader</ActionButton>
          <ActionButton variant="secondary" onClick={restartDown} disabled={!s.nodes.some((n) => n.role === 'down')}>Restart crashed node</ActionButton>
        </>
      }
      metrics={[
        { label: 'Leader', value: leader ? `node ${leader.id + 1}` : 'none', tone: leader ? 'good' : 'bad' },
        { label: 'Highest term', value: Math.max(...s.nodes.map((n) => n.term)) },
        { label: 'Candidates', value: s.nodes.filter((n) => n.role === 'candidate').length },
        { label: 'Majority needs', value: `${Math.floor(RAFT_N / 2) + 1} votes` },
      ]}
    >
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr]">
        <div className="relative mx-auto aspect-square w-full max-w-[240px]">
          {s.nodes.map((n, i) => {
            const a = (i / RAFT_N) * Math.PI * 2 - Math.PI / 2;
            return (
              <div
                key={n.id}
                className={`absolute flex size-16 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-2 text-xs font-semibold transition-all ${roleStyle[n.role]}`}
                style={{ left: `${50 + Math.cos(a) * 38}%`, top: `${50 + Math.sin(a) * 38}%` }}
              >
                <span>N{n.id + 1}</span>
                <span className="text-xs font-medium">{n.role}</span>
                <span className="text-xs">t{n.term}</span>
              </div>
            );
          })}
        </div>
        <LogList items={s.log} empty="Crash the leader to start an election." />
      </div>
      <Outcome>
        {s.crashedTerm === null
          ? 'One leader is sending heartbeats, so nobody starts an election.'
          : leader
            ? `Node ${leader.id + 1} gathered a majority and leads term ${leader.term}.`
            : randomized
              ? 'No leader yet: waiting for the first election timeout to expire.'
              : 'Every node times out together and votes for itself, so no one reaches a majority.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Leases and fencing */

export function runLease(lease: number, pause: number, fencing: boolean) {
  const events: { t: number; text: string; tone: 'good' | 'bad' | 'neutral' }[] = [];
  events.push({ t: 0, text: 'Client A acquires the lock. Lease lasts ' + lease + ' s, fencing token 33', tone: 'neutral' });
  events.push({ t: 1, text: `Client A stops for a ${pause} s garbage-collection pause`, tone: 'neutral' });
  const aWakes = 1 + pause;
  let corrupted = false;
  let bWrote = false;
  if (aWakes > lease) {
    events.push({ t: lease, text: 'Lease expires. The lock service frees the lock', tone: 'neutral' });
    events.push({ t: lease + 0.5, text: 'Client B acquires the lock, fencing token 34', tone: 'neutral' });
    events.push({ t: lease + 1, text: 'Client B writes the file with token 34 → accepted', tone: 'good' });
    bWrote = true;
  }
  events.push({ t: aWakes, text: 'Client A wakes up, still believing it holds the lock', tone: 'neutral' });
  const aWriteAt = Math.max(aWakes, bWrote ? lease + 1 : aWakes) + 0.1;
  if (bWrote) {
    if (fencing) events.push({ t: aWriteAt, text: 'Client A writes with old token 33 → storage rejects it (it has seen 34)', tone: 'good' });
    else {
      events.push({ t: aWriteAt, text: 'Client A writes with token 33 → accepted, overwriting B’s data', tone: 'bad' });
      corrupted = true;
    }
  } else {
    events.push({ t: aWriteAt, text: 'Client A writes while its lease is still valid → accepted', tone: 'good' });
  }
  return { events: events.sort((a, b) => a.t - b.t), corrupted, lockStolen: bWrote };
}

export function LeaseFencingSim({ onSolve }: SimProps) {
  const [lease, setLease] = useState(10);
  const [pause, setPause] = useState(4);
  const [fencing, setFencing] = useState(false);
  const r = useMemo(() => runLease(lease, pause, fencing), [lease, pause, fencing]);
  const solved = useChallenge(r.lockStolen && !r.corrupted, onSolve);

  return (
    <SimShell
      challenge="Make Client A pause for longer than its lease, so Client B takes over, and still keep the file safe from A's late write."
      solved={solved}
      onReset={() => { setLease(10); setPause(4); setFencing(false); }}
      controls={
        <>
          <Slider label="Lease length" value={lease} min={2} max={30} onChange={setLease} format={(v) => `${v} s`} />
          <Slider label="Client A pause" value={pause} min={0} max={40} onChange={setPause} format={(v) => `${v} s`} />
          <Toggle label="Fencing tokens" description="Storage rejects any write whose token is lower than one it has already seen." checked={fencing} onChange={setFencing} />
        </>
      }
      metrics={[
        { label: 'Lock taken over', value: r.lockStolen ? 'yes' : 'no', tone: r.lockStolen ? 'warn' : 'neutral' },
        { label: 'File state', value: r.corrupted ? 'corrupted' : 'safe', tone: r.corrupted ? 'bad' : 'good' },
        { label: 'Fencing', value: fencing ? 'on' : 'off' },
        { label: 'A wakes at', value: `${1 + pause} s` },
      ]}
      hint="A lease cannot stop a paused process from acting later. Only the storage, which sees every write, can turn the stale write away."
    >
      <LogList items={r.events.map((e, i) => ({ id: i, text: `t=${e.t.toFixed(1)}s  ${e.text}`, tone: e.tone }))} />
      <Outcome>
        {!r.lockStolen
          ? 'The pause ended before the lease did, so Client A was still the rightful holder.'
          : r.corrupted
            ? 'The lease expired during the pause, and storage accepted the stale write anyway.'
            : 'The lease expired, but storage refused the older token, so the newer data survived.'}
      </Outcome>
    </SimShell>
  );
}
