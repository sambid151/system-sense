import { useMemo, useState } from 'react';
import type { SimProps } from '../types';
import { LogList, Outcome, Segmented, SimShell, Slider, Toggle, useChallenge } from './kit';
import { runTcp, tcpSolved, TCP_CAPACITY, TCP_LOST, TCP_PACKETS, TCP_RTT, TCP_TARGET_MS, TCP_TARGET_RESENDS, TCP_TIMEOUT, type PacketState, type TcpMode, type TcpResult } from './tcpModel';

const CELL: Record<PacketState, { className: string; label: string }> = {
  'first-try': { className: 'border-accent/40 bg-accent-soft text-ink', label: 'arrived first time' },
  resent: { className: 'border-warn bg-warn/20 text-ink', label: 'sent again' },
  missing: { className: 'border-danger border-dashed bg-danger/10 text-danger-text', label: 'never arrived' },
};

function explain(mode: TcpMode, size: number, loss: boolean, r: TcpResult) {
  if (mode === 'udp') return r.complete ? 'Nothing was lost, so nobody noticed that nothing is ever resent.' : 'It finishes quickly, but the lost packets are never sent again. The receiver has gaps.';
  if (r.dropped > (loss ? TCP_LOST.length : 0)) return 'The sender pushes more than the path can hold, so the extra packets are dropped and have to be resent.';
  if (r.time <= TCP_TARGET_MS) return loss ? 'The sender spots each gap from repeated acknowledgements and fills it in about one round trip.' : 'With no loss, a large enough window delivers everything in a few round trips.';
  if (size < 4) return 'So few packets are on the way that the sender spends most of its time waiting for acknowledgements.';
  if (mode === 'timeout' && loss) return `Each lost packet stalls the sender until its ${TCP_TIMEOUT} ms timer runs out.`;
  return 'Each round trip carries only one window of packets, so this window is too small to finish in time.';
}

export function TcpLossSim({ onSolve }: SimProps) {
  const [mode, setMode] = useState<TcpMode>('timeout');
  const [size, setSize] = useState(4);
  const [loss, setLoss] = useState(true);
  const r = useMemo(() => runTcp(mode, size, loss), [mode, size, loss]);
  const solved = useChallenge(tcpSolved(r, loss), onSolve);

  return (
    <SimShell
      challenge={`With packet loss on, deliver all ${TCP_PACKETS} packets within ${TCP_TARGET_MS} ms, resending no more than ${TCP_TARGET_RESENDS}.`}
      solved={solved}
      onReset={() => { setMode('timeout'); setSize(4); setLoss(true); }}
      controls={
        <>
          <Segmented
            label="How losses are handled"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'udp', label: 'UDP: no resends' },
              { value: 'timeout', label: 'TCP: wait for timeout' },
              { value: 'fast', label: 'TCP: fast retransmit' },
            ]}
          />
          {mode !== 'udp' && <Slider label="Window (packets on the way)" value={size} min={1} max={32} onChange={setSize} />}
          <Toggle label="Packet loss" description={`The first copy of packets ${TCP_LOST.join(', ')} is lost.`} checked={loss} onChange={setLoss} />
          <p className="text-xs text-muted">
            A round trip takes {TCP_RTT} ms and the timer is {TCP_TIMEOUT} ms. The path holds {TCP_CAPACITY} packets at once.
          </p>
        </>
      }
      metrics={[
        { label: 'Last arrival', value: `${r.time} ms`, tone: r.complete && r.time <= TCP_TARGET_MS ? 'good' : 'bad' },
        { label: 'Resent', value: r.resent, tone: r.resent <= TCP_TARGET_RESENDS ? 'good' : 'bad' },
        { label: 'Dropped', value: r.dropped },
        { label: 'Missing', value: r.packets.filter((p) => p === 'missing').length, tone: r.complete ? 'good' : 'bad' },
      ]}
      hint="Fast retransmit needs three later packets to arrive after a gap, so it cannot work with a tiny window."
    >
      <ul className="grid grid-cols-8 gap-1 sm:grid-cols-12" aria-label="Packets at the receiver">
        {r.packets.map((state, i) => (
          <li key={i} className={`rounded-md border py-1 text-center font-mono text-xs ${CELL[state].className}`} title={`Packet ${i + 1}: ${CELL[state].label}`}>
            {i + 1}
          </li>
        ))}
      </ul>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {Object.values(CELL).map((c) => (
          <span key={c.label} className="inline-flex items-center gap-1.5">
            <span className={`size-3 rounded border ${c.className}`} aria-hidden /> {c.label}
          </span>
        ))}
      </p>
      <div className="mt-3">
        <LogList items={r.events.slice(0, 60).map((ev, i) => ({ id: i, text: `${String(ev.t).padStart(4, ' ')} ms  ${ev.text}`, tone: ev.tone }))} empty="Nothing was lost or resent." />
      </div>
      <Outcome>{explain(mode, size, loss, r)}</Outcome>
    </SimShell>
  );
}
