import { useState } from 'react';
import type { SimProps } from '../types';
import { Bar, Outcome, Segmented, SimShell, Slider, Toggle, useChallenge } from './kit';
import {
  CRASH_AFTER, DURATION, FAILS_AT, BLIP, LOST_CHANGE, PRICE_CHANGES, RUN_SECONDS, USERS,
  failoverSolved, invalidationSolved, runFailover, runInvalidation, runSessions, runWal, sessionsSolved, walSolved,
  type Invalidation, type SessionMode, type WalMode,
} from './coreModels';

/* ---------------------------------------------------------------- Stateless services */

export function SessionsSim({ onSolve }: SimProps) {
  const [mode, setMode] = useState<SessionMode>('memory');
  const [removed, setRemoved] = useState(false);
  const [added, setAdded] = useState(false);
  const [revoke, setRevoke] = useState(false);
  const r = runSessions(mode, removed, added);
  const solved = useChallenge(sessionsSolved(mode, removed, added, revoke), onSolve);

  return (
    <SimShell
      challenge="Remove a server, add a new one and revoke a stolen session: log nobody out and keep the busiest server at 1.3× its share or less."
      solved={solved}
      onReset={() => { setMode('memory'); setRemoved(false); setAdded(false); setRevoke(false); }}
      controls={
        <>
          <Segmented label="Where sessions live" value={mode} onChange={setMode} options={[{ value: 'memory', label: 'Server memory' }, { value: 'sticky', label: 'Sticky sessions' }, { value: 'shared', label: 'Shared store' }, { value: 'token', label: 'Signed token' }]} />
          <Toggle label="Remove a server" description="A deploy or a crash takes Server 3 away." checked={removed} onChange={setRemoved} />
          <Toggle label="Add a server" description="Scale out with a fresh one." checked={added} onChange={setAdded} />
          <Toggle label="Revoke a stolen session" description="Sign one laptop out right now." checked={revoke} onChange={setRevoke} />
        </>
      }
      metrics={[
        { label: 'Logged out', value: `${r.loggedOut}/${USERS}`, tone: r.loggedOut ? 'bad' : 'good' },
        { label: 'Busiest / fair', value: `${r.busiest.toFixed(2)}×`, tone: r.busiest <= 1.3 ? 'good' : 'warn' },
        { label: 'Stolen session', value: !revoke ? '—' : r.revocable ? 'signed out' : 'still works', tone: revoke && !r.revocable ? 'bad' : 'neutral' },
        { label: 'Lookups per request', value: mode === 'shared' ? 1 : 0 },
      ]}
    >
      <div className="space-y-2">
        {r.servers.map((s) => (
          <Bar key={s.id} label={`Server ${s.id + 1}${s.id === 3 ? ' (new)' : ''}`} value={s.load} max={40} suffix=" users" tone={s.load ? 'accent' : 'warn'} />
        ))}
      </div>
      <Outcome>
        {r.loggedOut
          ? mode === 'memory'
            ? 'Requests land on servers that have never heard of the user, so they are asked to log in again.'
            : 'Everyone pinned to the removed server lost their session with it.'
          : mode === 'sticky' && r.busiest > 1.3
            ? 'Nobody is logged out yet, but the new server gets no existing users.'
            : revoke && !r.revocable
              ? 'Servers trust the token’s signature without asking anyone, so the stolen one keeps working until it expires.'
              : 'Any server can serve anyone, so servers can come and go.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Cache invalidation */

export function InvalidationSim({ onSolve }: SimProps) {
  const [strategy, setStrategy] = useState<Invalidation>('ttl');
  const [ttl, setTtl] = useState(60);
  const [lost, setLost] = useState(true);
  const r = runInvalidation(strategy, ttl, lost);
  const solved = useChallenge(invalidationSolved(strategy, ttl, lost), onSolve);

  return (
    <SimShell
      challenge="With one delete message lost: at most one price change may take more than 1 s to show, nothing stays wrong for over 60 s, and the database gets 40 reads or fewer."
      solved={solved}
      onReset={() => { setStrategy('ttl'); setTtl(60); setLost(true); }}
      controls={
        <>
          <Segmented label="Strategy" value={strategy} onChange={setStrategy} options={[{ value: 'ttl', label: 'TTL only' }, { value: 'delete', label: 'Delete on write' }, { value: 'both', label: 'Delete + TTL' }]} />
          {strategy !== 'delete' && <Slider label="TTL" value={ttl} min={5} max={300} step={5} onChange={setTtl} format={(v) => `${v} s`} />}
          <Toggle label="One delete message is lost" description={`The one for the change at ${LOST_CHANGE} s.`} checked={lost} onChange={setLost} />
        </>
      }
      metrics={[
        { label: 'Longest wrong', value: `${r.worst} s`, tone: r.worst <= 60 ? 'good' : 'bad' },
        { label: 'Slow changes', value: `${r.slowChanges}/${PRICE_CHANGES.length}`, tone: r.slowChanges <= 1 ? 'good' : 'bad' },
        { label: 'Stale reads', value: r.staleReads, tone: r.staleReads ? 'warn' : 'good' },
        { label: 'Database reads', value: r.dbReads, tone: r.dbReads <= 40 ? 'good' : 'bad' },
      ]}
    >
      <svg viewBox={`0 0 ${DURATION} 60`} preserveAspectRatio="none" className="h-20 w-full rounded-xl bg-surface-2" role="img" aria-label={`Ten minutes: ${r.staleSeconds.length} seconds showed an old price`}>
        {r.staleSeconds.map((t) => (
          <rect key={t} x={t} y={14} width={1.2} height={32} fill="var(--danger)" />
        ))}
        {PRICE_CHANGES.map((t) => (
          <path key={t} d={`M${t} 0 V60`} stroke={lost && t === LOST_CHANGE ? 'var(--warn)' : 'var(--primary)'} strokeWidth="2" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <p className="mt-1 text-xs text-muted">Ten minutes. Purple lines: price changes. Orange: the change whose delete is lost. Red: the old price was being served.</p>
      <Outcome>
        {r.dbReads > 40
          ? 'The TTL is so short that the database is read again and again.'
          : strategy === 'ttl'
            ? 'Every change waits for the entry to expire.'
            : r.worst > 60
              ? 'With no TTL, the lost delete leaves the old price until the next change happens to remove it.'
              : 'Deletes show changes at once, and the TTL limits the damage when one is lost.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Failover */

const pct = (seconds: number) => `${(seconds / RUN_SECONDS) * 100}%`;

function Span({ label, from, to, tone }: { label: string; from: number; to: number; tone: string }) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-muted">{label}</p>
      <div className="relative h-4 rounded-full bg-surface-2">
        {to > from && <div className={`absolute h-4 rounded-full ${tone}`} style={{ left: pct(from), width: pct(to - from) }} />}
      </div>
    </div>
  );
}

export function FailoverSim({ onSolve }: SimProps) {
  const [threshold, setThreshold] = useState(1);
  const [sync, setSync] = useState(false);
  const [fencing, setFencing] = useState(false);
  const r = runFailover(threshold, sync, fencing);
  const solved = useChallenge(failoverSolved(threshold, sync, fencing), onSolve);

  return (
    <SimShell
      challenge="Ride out the 2 second blip, get writes flowing within 6 s of the real failure, and never let two machines accept writes."
      solved={solved}
      onReset={() => { setThreshold(1); setSync(false); setFencing(false); }}
      controls={
        <>
          <Slider label="Failed checks before failover" value={threshold} min={1} max={8} onChange={setThreshold} />
          <Segmented label="Replication" value={sync ? 'sync' : 'async'} onChange={(v) => setSync(v === 'sync')} options={[{ value: 'async', label: 'Asynchronous' }, { value: 'sync', label: 'Synchronous' }]} />
          <Toggle label="Fence the old primary" description="Block it before promoting the standby." checked={fencing} onChange={setFencing} />
        </>
      }
      metrics={[
        { label: 'False failover', value: r.falseFailover ? 'yes' : 'no', tone: r.falseFailover ? 'bad' : 'good' },
        { label: 'Writes blocked', value: r.falseFailover ? '—' : `${r.downtime} s`, tone: r.falseFailover ? 'neutral' : r.downtime <= 6 ? 'good' : 'bad' },
        { label: 'Writes lost', value: r.falseFailover ? '—' : r.lost, tone: r.falseFailover ? 'neutral' : r.lost ? 'warn' : 'good' },
        { label: 'Two primaries', value: r.falseFailover ? '—' : r.splitWrites, tone: r.falseFailover ? 'neutral' : r.splitWrites ? 'bad' : 'good' },
      ]}
      hint="One health check a second. The blip is at 5 s. At 20 s the primary is cut off from the controller and standby, but some clients still reach it."
    >
      <div className="space-y-2">
        <Span label={`Network blip (${BLIP.at}–${BLIP.at + BLIP.seconds} s)`} from={BLIP.at} to={BLIP.at + BLIP.seconds} tone="bg-warn" />
        <Span label="Old primary confirming writes that will be lost" from={FAILS_AT} to={r.falseFailover ? FAILS_AT : r.ackUntil} tone="bg-danger" />
        <Span label="New primary accepting writes" from={r.falseFailover ? BLIP.at + BLIP.seconds : r.promotedAt} to={RUN_SECONDS} tone="bg-accent" />
        <div className="flex justify-between text-xs text-muted"><span>0 s</span><span>{RUN_SECONDS} s</span></div>
      </div>
      <Outcome>
        {r.falseFailover
          ? 'The short blip looked like a failure, so the standby was promoted while the primary was fine. Require more failed checks, then see what the real failure does.'
          : r.splitWrites
            ? 'The old primary never stopped, so two machines accepted different writes.'
            : r.downtime > 6
              ? 'Waiting for so many failed checks keeps writes blocked too long.'
              : r.lost
                ? 'No split brain, but writes confirmed just before fencing were never copied to the standby.'
                : 'Synchronous replication meant the cut-off primary could confirm nothing, so nothing was lost.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Write-ahead log */

export function WalSim({ onSolve }: SimProps) {
  const [mode, setMode] = useState<WalMode>('interval');
  const [batch, setBatch] = useState(10);
  const r = runWal(mode, batch);
  const solved = useChallenge(walSolved(mode, batch), onSolve);

  return (
    <SimShell
      challenge="Survive the power cut without losing any confirmed payment, using 40 disk flushes or fewer."
      solved={solved}
      onReset={() => { setMode('interval'); setBatch(10); }}
      controls={
        <>
          <Segmented label="How a payment is confirmed" value={mode} onChange={setMode} options={[{ value: 'none', label: 'No log' }, { value: 'every', label: 'Flush each commit' }, { value: 'interval', label: 'Flush now and then' }, { value: 'group', label: 'Group commit' }]} />
          {(mode === 'interval' || mode === 'group') && <Slider label={mode === 'group' ? 'Commits sharing a flush' : 'Commits between flushes'} value={batch} min={2} max={20} onChange={setBatch} />}
        </>
      }
      metrics={[
        { label: 'Confirmed', value: r.confirmed },
        { label: 'Confirmed, then lost', value: r.lost, tone: r.lost ? 'bad' : 'good' },
        { label: 'Disk flushes', value: r.flushes, tone: r.flushes <= 40 ? 'good' : 'warn' },
        { label: 'Replayed from log', value: r.replayed },
      ]}
      hint="Changed data pages are written out every 40 payments. After a crash, the log rebuilds whatever came after the last of those."
    >
      <div className="flex flex-wrap gap-0.5" role="img" aria-label={`${r.durable} payments safe, ${r.lost} confirmed but lost, ${r.unconfirmed} never confirmed`}>
        {Array.from({ length: CRASH_AFTER }, (_, i) => (
          <span key={i} className={`size-2.5 rounded-sm ${i < r.durable ? 'bg-accent' : i < r.confirmed ? 'bg-danger' : 'bg-warn'}`} />
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">One square per payment. Green: on disk. Red: told “done”, then lost. Orange: never confirmed, so the client retries.</p>
      <Outcome>
        {r.lost
          ? mode === 'none'
            ? 'Payments confirmed since the last page write existed only in memory.'
            : 'They were confirmed before their log records reached the disk.'
          : r.flushes > 40
            ? 'Nothing is lost, but every payment pays for its own flush.'
            : 'Payments share a flush and are confirmed only after it, so nothing confirmed can be lost.'}
      </Outcome>
    </SimShell>
  );
}
