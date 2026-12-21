import { useEffect, useMemo, useState } from 'react';
import { StepForward } from 'lucide-react';
import type { SimProps } from '../types';
import { createRng } from '../lib/random';
import { ActionButton, Segmented, SimShell, Slider, Toggle, useChallenge, useTicker } from './kit';
import {
  DEFAULT_CONFIG, QUEUE_LIMIT, avgLatency, challengeMet, createLbState, distribution, explainOutcome, lbTick, toggleServer, totalCapacity,
  type LbAlgorithm, type LbConfig, type Routed,
} from './lbModel';

const PREFS = 'systemsense:prefs:load-balancing';
const ALGORITHMS: { value: LbAlgorithm; label: string }[] = [
  { value: 'round-robin', label: 'Round robin' },
  { value: 'random', label: 'Random' },
  { value: 'least-conn', label: 'Least connections' },
  { value: 'two-choices', label: 'Power of two' },
];
const ROW = 62;

function loadPrefs(): LbConfig {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS) ?? '{}');
    return { ...DEFAULT_CONFIG, ...saved };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function LoadBalancingSim({ onSolve }: SimProps) {
  const [cfg, setCfg] = useState<LbConfig>(loadPrefs);
  const [state, setState] = useState(() => createLbState(cfg.servers));
  const [running, setRunning] = useState(false);
  const [dots, setDots] = useState<Routed[]>([]);
  const rng = useMemo(() => createRng(7), []);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS, JSON.stringify(cfg));
    } catch {
      /* preferences are optional */
    }
  }, [cfg]);

  const advance = () => setState((s) => lbTick(s, cfg, rng));
  useTicker(advance, 120, running);

  // Keep the last few ticks of requests on screen long enough to watch them travel.
  useEffect(() => {
    setDots((d) => [...d, ...state.recent].slice(-18));
  }, [state.recent]);

  const reset = () => {
    setRunning(false);
    setState(createLbState(cfg.servers));
    setDots([]);
  };

  const change = (patch: Partial<LbConfig>) => {
    const next = { ...cfg, ...patch };
    setCfg(next);
    setState(createLbState(next.servers));
    setDots([]);
  };

  const solved = useChallenge(challengeMet(state, cfg), onSolve);
  const share = distribution(state);
  const latency = avgLatency(state);
  const height = cfg.servers * ROW + 8;
  const lbY = height / 2;

  return (
    <SimShell
      challenge="Turn on the slow server, keep health checks on and load at 70%+ of capacity, then run 20 s with 0 failed requests and average latency of 500 ms or less."
      status={`Simulated time: ${(state.tick / 10).toFixed(1)} s · capacity ${totalCapacity(cfg).toFixed(0)} req/s`}
      solved={solved}
      running={running}
      onToggle={() => setRunning((r) => !r)}
      onReset={reset}
      controls={
        <>
          <Segmented label="Algorithm" value={cfg.algorithm} onChange={(algorithm) => change({ algorithm })} options={ALGORITHMS} />
          <Slider label="Incoming requests" value={cfg.rate} min={5} max={80} onChange={(rate) => change({ rate })} format={(v) => `${v}/s`} />
          <Slider label="Servers" value={cfg.servers} min={2} max={6} onChange={(servers) => change({ servers })} />
          <Slider label="Capacity per server" value={cfg.capacity} min={5} max={25} onChange={(capacity) => change({ capacity })} format={(v) => `${v}/s`} />
          <Toggle label="Server 1 is slow" description="It works at a third of the speed." checked={cfg.slowServer} onChange={(slowServer) => change({ slowServer })} />
          <Toggle label="Health checks" description="Stop routing to crashed servers after 1 s." checked={cfg.healthChecks} onChange={(healthChecks) => change({ healthChecks })} />
          <ActionButton variant="secondary" onClick={advance} disabled={running}>
            <StepForward className="size-4" /> Step 100 ms
          </ActionButton>
        </>
      }
      metrics={[
        { label: 'Average latency', value: `${latency.toFixed(0)} ms`, tone: latency <= 500 ? 'good' : latency <= 1500 ? 'warn' : 'bad' },
        { label: 'Failed requests', value: state.failed, tone: state.failed ? 'bad' : 'good' },
        { label: 'Completed', value: state.completed },
        { label: 'Waiting', value: state.servers.reduce((a, s) => a + s.queue.length, 0) },
      ]}
      hint="Click a server to crash it, and click again to bring it back. Each small square is a request waiting in that server's queue."
    >
      <svg viewBox={`0 0 440 ${height}`} className="w-full rounded-xl bg-surface-2" role="group" aria-label="Requests flowing from the load balancer to servers">
        <rect x="6" y={lbY - 28} width="84" height="56" rx="12" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="1.5" />
        <text x="48" y={lbY - 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--text)">Load</text>
        <text x="48" y={lbY + 11} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--text)">balancer</text>

        {state.servers.map((server, i) => {
          const y = 8 + i * ROW;
          const mid = y + 27;
          const tone = !server.up ? 'var(--danger)' : server.queue.length > 8 ? 'var(--warn)' : 'var(--accent)';
          // The visible words, in reading order. The accessible name must start with exactly these (WCAG 2.5.3),
          // so a speech-input user can say what they see, with the extra detail added after.
          const name = `Server ${i + 1}${cfg.slowServer && i === 0 ? ' (slow)' : ''}`;
          const status = !server.up ? (server.inRotation ? 'down, not noticed' : 'down, removed') : !server.inRotation ? 'up, waiting for check' : `${(share[i] * 100).toFixed(0)}% of requests`;
          const done = `${server.served} done`;
          return (
            <g key={i}>
              <line x1="90" y1={lbY} x2="178" y2={mid} stroke="var(--border)" strokeWidth="1.5" strokeDasharray={server.inRotation ? undefined : '4 4'} />
              <g
                role="button"
                tabIndex={0}
                aria-label={`${name} ${status} ${done}. ${server.up ? 'Healthy' : 'Crashed'}, ${server.queue.length} waiting. Activate to ${server.up ? 'crash' : 'restore'} it.`}
                onClick={() => setState((s) => toggleServer(s, i))}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setState((s) => toggleServer(s, i)))}
                className="cursor-pointer"
              >
                <rect x="180" y={y} width="254" height="54" rx="10" fill="var(--surface)" stroke={tone} strokeWidth="1.8" />
                <text x="190" y={y + 17} fontSize="12" fontWeight="700" fill="var(--text)">
                  {name}
                  {/* Trailing spaces keep the concatenated visible text ("Server 1 0% of requests 0 done") equal to the start of the accessible name. */}
                  {' '}
                </text>
                <text x="426" y={y + 17} textAnchor="end" fontSize="12" fill={tone}>
                  {status}
                  {' '}
                </text>
                {Array.from({ length: QUEUE_LIMIT }, (_, q) => (
                  <rect key={q} x={190 + (q % 15) * 9} y={y + 25 + Math.floor(q / 15) * 9} width="7" height="7" rx="1.5" fill={q < server.queue.length ? tone : 'var(--surface-2)'} />
                ))}
                <text x="426" y={y + 40} textAnchor="end" fontSize="12" fill="var(--muted)">
                  {done}
                </text>
              </g>
            </g>
          );
        })}

        {dots.map((d) =>
          d.server < cfg.servers ? (
            <circle
              key={d.id}
              cx="90"
              cy={lbY}
              r="4"
              fill={d.ok ? 'var(--primary)' : 'var(--danger)'}
              className="lb-dot"
              style={{ '--dx': '90px', '--dy': `${8 + d.server * ROW + 27 - lbY}px` } as React.CSSProperties}
            />
          ) : null,
        )}
      </svg>
      <p className="mt-2 rounded-xl border border-accent/30 bg-accent-soft p-3 text-sm text-ink" role="status">
        <b>What is happening: </b>
        {explainOutcome(state, cfg)}
      </p>
    </SimShell>
  );
}
