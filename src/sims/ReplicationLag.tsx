import { useMemo, useState } from 'react';
import { StepForward } from 'lucide-react';
import type { SimProps } from '../types';
import { createRng } from '../lib/random';
import { ActionButton, LogList, Outcome, Segmented, SimShell, Slider, useChallenge, useTicker } from './kit';
import { createRepl, followerShare, lagOf, replRead, replTick, replWrite, toggleFollower, type ReadRouting, type ReplState } from './replModel';

function explain(s: ReplState, routing: ReadRouting) {
  if (s.followers.some((f) => !f.up)) return 'An offline follower is missing changes. It will replay them when it returns; until then reads go to the others.';
  if (s.stale > 0 && routing === 'followers') return 'You read from a follower that had not applied your save yet, so you saw old data.';
  if (s.myReads > 0 && routing === 'read-your-writes') return 'For 5 seconds after you save, your reads go to the leader. Everyone else still uses followers.';
  if (routing === 'leader') return 'Always fresh, but the followers are doing no read work at all.';
  if (s.followers.some((f) => f.version < s.version)) return 'The leader is ahead: the followers have changes still in flight.';
  return 'All copies are up to date. Save your profile and read it straight away.';
}

export function ReplicationLagSim({ onSolve }: SimProps) {
  const [count, setCount] = useState(2);
  const [lag, setLag] = useState(1500);
  const [writes, setWrites] = useState(0);
  const [routing, setRouting] = useState<ReadRouting>('followers');
  const [s, setS] = useState(() => createRepl(2));
  const [running, setRunning] = useState(true);
  const rng = useMemo(() => createRng(11), []);

  const advance = () => setS((p) => replTick(p, routing, writes, lag, rng));
  useTicker(advance, 100, running);

  const reset = (n = count) => setS(createRepl(n));
  const share = followerShare(s);
  const worstLag = Math.max(0, ...s.followers.map((f) => lagOf(s, f, lag)));
  const solved = useChallenge(lag >= 1000 && s.myReads >= 6 && s.stale === 0 && share >= 0.5, onSolve);

  return (
    <SimShell
      challenge="With lag of 1 s or more, make 6 reads (each right after a save) with zero stale reads, while followers still serve at least half of all reads."
      status={`Your reads: ${s.myReads} · stale: ${s.stale} · reads served by followers: ${(share * 100).toFixed(0)}%`}
      solved={solved}
      running={running}
      onToggle={() => setRunning((r) => !r)}
      onReset={() => reset()}
      controls={
        <>
          <Slider label="Replication lag" value={lag} min={100} max={3000} step={100} onChange={setLag} format={(v) => `${v} ms`} />
          <Slider label="Followers" value={count} min={1} max={4} onChange={(v) => { setCount(v); reset(v); }} />
          <Slider label="Other users' writes" value={writes} min={0} max={5} onChange={setWrites} format={(v) => `${v}/s`} />
          <Segmented
            label="Where your reads go"
            value={routing}
            onChange={(v) => { setRouting(v); reset(); }}
            options={[
              { value: 'followers', label: 'Any follower' },
              { value: 'read-your-writes', label: 'Read-your-writes' },
              { value: 'leader', label: 'Leader only' },
            ]}
          />
          <div className="grid grid-cols-2 gap-2">
            <ActionButton onClick={() => setS((p) => replWrite(p, lag, rng, true))}>Save profile</ActionButton>
            <ActionButton variant="secondary" onClick={() => setS((p) => replRead(p, routing, rng))}>Read profile</ActionButton>
          </div>
          <ActionButton variant="secondary" onClick={advance} disabled={running}>
            <StepForward className="size-4" /> Step 100 ms
          </ActionButton>
        </>
      }
      metrics={[
        { label: 'Writes', value: s.writes },
        { label: 'Worst lag', value: `${(worstLag / 1000).toFixed(1)} s`, tone: worstLag ? 'warn' : 'good' },
        { label: 'Stale reads', value: s.stale, tone: s.stale ? 'bad' : 'good' },
        { label: 'Fresh read rate', value: s.myReads ? `${Math.round(((s.myReads - s.stale) / s.myReads) * 100)}%` : '—', tone: s.stale ? 'warn' : 'good' },
      ]}
      hint="Click a follower to take it offline or bring it back."
    >
      <div className="mb-3 flex flex-col items-center gap-2">
        <div className="rounded-xl border-2 border-primary bg-primary-soft px-6 py-2 text-center">
          <p className="text-sm font-bold text-ink">Leader</p>
          <p className="font-mono text-lg font-semibold text-primary">v{s.version}</p>
        </div>
        <span className="text-muted" aria-hidden>↓ changes stream to followers ↓</span>
        <div className="grid w-full gap-2" style={{ gridTemplateColumns: `repeat(${s.followers.length}, minmax(0, 1fr))` }}>
          {s.followers.map((f, i) => {
            const behind = f.version < s.version;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setS((p) => toggleFollower(p, i))}
                aria-label={`Follower ${i + 1}: ${f.up ? 'online' : 'offline'}, version ${f.version}`}
                className={`rounded-xl border-2 p-2 text-center transition ${!f.up ? 'border-danger/50 bg-danger/10' : behind ? 'border-warn/60 bg-warn/10' : 'border-accent/50 bg-accent-soft'}`}
              >
                <p className="truncate text-xs font-bold text-ink">Follower {i + 1}</p>
                <p className="font-mono text-base font-semibold text-ink">v{f.version}</p>
                <p className="text-[11px] text-muted">{!f.up ? 'offline' : behind ? `${s.version - f.version} behind` : 'current'}</p>
                <p className="mt-1 h-3 overflow-hidden text-[10px] tracking-widest text-primary">{'●'.repeat(Math.min(f.pending.length, 8))}</p>
              </button>
            );
          })}
        </div>
      </div>
      <LogList items={s.log} empty="Save your profile, then read it straight away." />
      <Outcome>{explain(s, routing)}</Outcome>
    </SimShell>
  );
}
