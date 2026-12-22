import { useMemo, useState } from 'react';
import type { SimProps } from '../types';
import { createRng } from '../lib/random';
import { ActionButton, LogList, Outcome, SimShell, Slider, Toggle, useChallenge } from './kit';

/* ---------------------------------------------------------------- Two-phase commit */

type Vote = 'yes' | 'no' | 'timeout';
const PARTICIPANTS = ['Payments', 'Inventory', 'Shipping'];

export function roundVotes(round: number): Vote[] {
  const rng = createRng(round * 31 + 7);
  // Every third round is guaranteed to contain a problem so both decisions get practised.
  const votes: Vote[] = PARTICIPANTS.map((): Vote => (rng.chance(0.75) ? 'yes' : rng.chance(0.6) ? 'no' : 'timeout'));
  const allYes = !votes.some((v) => v !== 'yes');
  if (round % 3 === 1 && allYes) votes[rng.int(3)] = 'no';
  return votes;
}

export function TwoPhaseCommitSim({ onSolve }: SimProps) {
  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<'idle' | 'voted' | 'decided'>('idle');
  const [streak, setStreak] = useState(0);
  const [log, setLog] = useState<{ id: number; text: string; tone?: 'good' | 'bad' | 'neutral' }[]>([]);
  const votes = useMemo(() => roundVotes(round), [round]);
  const solved = useChallenge(streak >= 3, onSolve);
  const allYes = votes.every((v) => v === 'yes');

  const add = (text: string, tone: 'good' | 'bad' | 'neutral' = 'neutral') => setLog((l) => [{ id: Date.now() + Math.random(), text, tone }, ...l].slice(0, 30));

  const prepare = () => {
    setPhase('voted');
    add(`Round ${round}: coordinator sends PREPARE to all participants`);
    votes.forEach((v, i) => add(`  ${PARTICIPANTS[i]}: ${v === 'yes' ? 'YES (locked its rows, ready to commit)' : v === 'no' ? 'NO (cannot commit)' : 'no answer within the timeout'}`, v === 'yes' ? 'good' : 'bad'));
  };

  const decide = (commit: boolean) => {
    const correct = commit === allYes;
    setPhase('decided');
    setStreak((s) => (correct ? s + 1 : 0));
    if (correct) add(commit ? 'COMMIT sent: every participant said yes, so all commit together.' : 'ABORT sent: not everyone said yes, so everyone rolls back.', 'good');
    else
      add(
        commit
          ? 'COMMIT with a missing or NO vote: some participants commit while another cannot. The order is half-done: money taken, nothing shipped.'
          : 'ABORT although every participant said yes. Safe, but an order that could have gone through was thrown away.',
        'bad',
      );
  };

  return (
    <SimShell
      challenge="You are the coordinator. Make the right final decision in 3 rounds in a row."
      solved={solved}
      status={`Streak: ${streak} / 3`}
      onReset={() => { setRound(1); setPhase('idle'); setStreak(0); setLog([]); }}
      controls={
        <>
          <ActionButton onClick={prepare} disabled={phase !== 'idle'}>Phase 1: send PREPARE</ActionButton>
          <div className="grid grid-cols-2 gap-2">
            <ActionButton onClick={() => decide(true)} disabled={phase !== 'voted'}>COMMIT</ActionButton>
            <ActionButton variant="danger" onClick={() => decide(false)} disabled={phase !== 'voted'}>ABORT</ActionButton>
          </div>
          <ActionButton variant="secondary" onClick={() => { setRound((r) => r + 1); setPhase('idle'); }} disabled={phase !== 'decided'}>Next order</ActionButton>
          <p className="text-xs text-muted">Weak spot: if the coordinator crashed right after PREPARE, participants that voted yes would have to keep their locks and wait. That waiting is why 2PC is called a blocking protocol.</p>
        </>
      }
      metrics={[
        { label: 'Round', value: round },
        ...PARTICIPANTS.map((p, i) => ({
          label: p,
          value: phase === 'idle' ? '—' : votes[i],
          tone: (phase === 'idle' ? 'neutral' : votes[i] === 'yes' ? 'good' : 'bad') as 'neutral' | 'good' | 'bad',
        })),
      ]}
    >
      <LogList items={log} empty="Send PREPARE to collect votes." />
      <Outcome>
        {phase === 'idle'
          ? 'No participant has been asked yet.'
          : phase === 'voted'
            ? allYes
              ? 'Everyone voted yes and is holding locks, waiting for your decision.'
              : 'At least one participant said no or did not answer.'
            : 'The decision has been sent; participants release their locks.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Sagas and compensation */

const SAGA_STEPS = [
  { action: 'Reserve flight', undo: 'Cancel flight' },
  { action: 'Book hotel', undo: 'Cancel hotel' },
  { action: 'Rent car', undo: 'Cancel car' },
  { action: 'Charge card', undo: 'Refund card' },
];

export function SagaSim({ onSolve }: SimProps) {
  const [trip, setTrip] = useState(1);
  const failAt = useMemo(() => 1 + createRng(trip * 13).int(3), [trip]); // fails at hotel, car or charge
  const [ran, setRan] = useState(false);
  const [undone, setUndone] = useState<number[]>([]);
  const [mistake, setMistake] = useState<string | null>(null);
  const [recovered, setRecovered] = useState(0);
  const completed = ran ? Array.from({ length: failAt }, (_, i) => i) : [];
  const expectedNext = completed.filter((i) => !undone.includes(i)).pop();
  const allUndone = ran && completed.every((i) => undone.includes(i));
  const solved = useChallenge(recovered >= 2, onSolve);

  const compensate = (i: number) => {
    if (undone.includes(i) || !completed.includes(i)) return;
    if (i !== expectedNext) {
      setMistake(`Undo the most recent step first. "${SAGA_STEPS[expectedNext ?? 0].undo}" has to happen before "${SAGA_STEPS[i].undo}", because later steps were built on earlier ones (the car pickup time came from the flight).`);
      return;
    }
    setMistake(null);
    const next = [...undone, i];
    setUndone(next);
    if (completed.every((c) => next.includes(c))) setRecovered((r) => r + 1);
  };

  return (
    <SimShell
      challenge="A step of the trip booking fails. Run the compensating actions in the right order to leave nothing half-booked. Do it for 2 trips."
      solved={solved}
      status={`Trips recovered: ${recovered} / 2`}
      onReset={() => { setTrip((t) => t + 1); setRan(false); setUndone([]); setMistake(null); setRecovered(0); }}
      controls={
        <>
          <ActionButton onClick={() => setRan(true)} disabled={ran}>Book the trip</ActionButton>
          <ActionButton variant="secondary" onClick={() => { setTrip((t) => t + 1); setRan(false); setUndone([]); setMistake(null); }} disabled={!allUndone}>Next trip</ActionButton>
          <p className="text-xs text-muted">Each service commits its own step straight away. There is no global rollback, only “undo” actions you call yourself.</p>
        </>
      }
      metrics={[
        { label: 'Trip', value: `#${trip}` },
        { label: 'Failed at', value: ran ? SAGA_STEPS[failAt].action : '—', tone: ran ? 'bad' : 'neutral' },
        { label: 'Left to undo', value: ran ? completed.length - undone.length : '—', tone: allUndone ? 'good' : 'warn' },
        { label: 'Recovered', value: recovered },
      ]}
    >
      <div className="grid gap-2 sm:grid-cols-4">
        {SAGA_STEPS.map((s, i) => {
          const done = ran && i < failAt;
          const failed = ran && i === failAt;
          const isUndone = undone.includes(i);
          return (
            <div key={s.action} className={`rounded-xl border p-3 text-sm ${failed ? 'border-danger/40 bg-danger/10' : isUndone ? 'border-line bg-surface-2' : done ? 'border-accent/40 bg-accent-soft' : 'border-line'}`}>
              <p className="font-semibold text-ink">{i + 1}. {s.action}</p>
              <p className="mt-1 text-xs text-muted">{failed ? 'Failed: service said no' : isUndone ? 'Compensated' : done ? 'Done (committed)' : 'Not started'}</p>
              {done && !isUndone && (
                <button type="button" onClick={() => compensate(i)} className="mt-2 w-full rounded-lg border border-primary/40 bg-primary-soft px-2 py-1 text-xs font-medium text-primary hover:bg-primary-fill hover:text-on-primary">
                  {s.undo}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {mistake && <p className="mt-3 rounded-lg bg-warn/10 p-2 text-xs text-ink">{mistake}</p>}
      <Outcome>
        {!ran
          ? 'Book the trip and see which step fails.'
          : allUndone
            ? 'Every completed step was compensated, so nothing is left half booked.'
            : 'Earlier steps are already committed. They stay booked until you undo them.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Idempotency keys and the outbox */

export function runPayments(opts: { idempotencyKey: boolean; outbox: boolean; responseLoss: number; crash: number; seed: number }) {
  const rng = createRng(opts.seed);
  let doubleCharges = 0;
  let lostEvents = 0;
  let charges = 0;
  for (let p = 0; p < 30; p++) {
    const seenKeys = new Set<string>();
    let chargedTimes = 0;
    let eventSent = false;
    let gotResponse = false;
    for (let attempt = 0; attempt < 5 && !gotResponse; attempt++) {
      const duplicate = opts.idempotencyKey && seenKeys.has(`order-${p}`);
      if (!duplicate) {
        chargedTimes++;
        seenKeys.add(`order-${p}`);
        // Without an outbox, the event is published after the DB commit. A crash in between loses it.
        if (opts.outbox) eventSent = true; // the relay will publish it from the outbox table
        else if (!rng.chance(opts.crash)) eventSent = true;
      }
      gotResponse = !rng.chance(opts.responseLoss);
    }
    charges += chargedTimes;
    if (chargedTimes > 1) doubleCharges++;
    if (chargedTimes > 0 && !eventSent) lostEvents++;
  }
  return { doubleCharges, lostEvents, charges };
}

export function IdempotentOutboxSim({ onSolve }: SimProps) {
  const [idem, setIdem] = useState(false);
  const [outbox, setOutbox] = useState(false);
  const [loss, setLoss] = useState(25);
  const [crash, setCrash] = useState(15);
  const [seed, setSeed] = useState(1);
  const [ran, setRan] = useState(false);
  const r = useMemo(() => runPayments({ idempotencyKey: idem, outbox, responseLoss: loss / 100, crash: crash / 100, seed }), [idem, outbox, loss, crash, seed]);
  const solved = useChallenge(ran && loss >= 20 && crash >= 10 && r.doubleCharges === 0 && r.lostEvents === 0, onSolve);

  return (
    <SimShell
      challenge="With 20%+ lost responses and 10%+ crashes, process 30 payments with no double charges and no missing “payment received” emails."
      solved={solved}
      onReset={() => { setIdem(false); setOutbox(false); setRan(false); }}
      controls={
        <>
          <Toggle label="Idempotency key" description="The client sends the same key on every retry; the server stores the first result and replays it." checked={idem} onChange={(v) => { setIdem(v); setRan(false); }} />
          <Toggle label="Transactional outbox" description="Write the event into an outbox table in the same DB transaction. A relay publishes it later." checked={outbox} onChange={(v) => { setOutbox(v); setRan(false); }} />
          <Slider label="Responses lost (client retries)" value={loss} min={0} max={50} onChange={(v) => { setLoss(v); setRan(false); }} format={(v) => `${v}%`} />
          <Slider label="Crash after DB commit" value={crash} min={0} max={40} onChange={(v) => { setCrash(v); setRan(false); }} format={(v) => `${v}%`} />
          <ActionButton onClick={() => { setSeed((s) => s + 1); setRan(true); }}>Process 30 payments</ActionButton>
        </>
      }
      metrics={[
        { label: 'Double charges', value: ran ? r.doubleCharges : '—', tone: r.doubleCharges ? 'bad' : 'good' },
        { label: 'Missing emails', value: ran ? r.lostEvents : '—', tone: r.lostEvents ? 'bad' : 'good' },
        { label: 'Total charges', value: ran ? r.charges : '—' },
        { label: 'Payments', value: 30 },
      ]}
      hint="These two fixes solve different problems: one makes retries safe, the other makes “save to DB and publish the event” succeed or fail together."
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-line bg-surface-2 p-3 text-xs">
          <p className="mb-1 font-semibold text-ink">Without the fixes</p>
          <ol className="list-decimal space-y-0.5 pl-4 text-muted">
            <li>Client sends “charge ₹500”.</li>
            <li>Server charges and commits.</li>
            <li>Server crashes before publishing the event → no email.</li>
            <li>Response is lost → client retries → second charge.</li>
          </ol>
        </div>
        <div className="rounded-xl border border-accent/30 bg-accent-soft p-3 text-xs">
          <p className="mb-1 font-semibold text-ink">With the fixes</p>
          <ol className="list-decimal space-y-0.5 pl-4 text-muted">
            <li>Client sends “charge ₹500, key=order-42”.</li>
            <li>Server stores the charge and an outbox row in one transaction.</li>
            <li>A relay publishes outbox rows, retrying until they succeed.</li>
            <li>A retry with key order-42 gets the saved result, not a new charge.</li>
          </ol>
        </div>
      </div>
      <Outcome>
        {!ran
          ? 'Process the payments to see what goes wrong.'
          : r.doubleCharges && r.lostEvents
            ? 'Retries charged some customers twice, and crashes lost some events.'
            : r.doubleCharges
              ? 'Events are safe, but retried requests still charge again.'
              : r.lostEvents
                ? 'Retries are safe, but a crash after saving still loses the event.'
                : 'Retries replayed stored results and every event was published.'}
      </Outcome>
    </SimShell>
  );
}
