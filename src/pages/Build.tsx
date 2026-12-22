import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowDown, CheckCircle2, CircleDollarSign, Gauge, ShieldAlert, Trophy, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { evaluate, PRICES, SCENARIOS, STARTER_DESIGN, cacheHitRatio, type Design } from '../lib/buildModel';
import { usePageTitle } from '../lib/pageTitle';
import { onRadioGroupKeyDown, radioTabIndex } from '../lib/radioGroup';
import { Slider, Toggle } from '../sims/kit';
import { Card } from '../components/ui';
import { useProgress } from '../store/progress';

function utilTone(u: number) {
  if (!Number.isFinite(u) || u >= 1) return 'bg-danger';
  if (u >= 0.8) return 'bg-warn';
  return 'bg-accent';
}

export function Build() {
  usePageTitle('Build a system');
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id);
  const [design, setDesign] = useState<Design>(STARTER_DESIGN);
  const scenario = SCENARIOS.find((s) => s.id === scenarioId)!;
  const result = useMemo(() => evaluate(design, scenario), [design, scenario]);
  const solvedMap = useProgress((s) => s.solved);
  const markSolved = useProgress((s) => s.markSolved);
  const key = `build:${scenario.id}`;
  useEffect(() => {
    if (result.solved) markSolved(key);
  }, [result.solved, key, markSolved]);

  const set = (patch: Partial<Design>) => setDesign((d) => ({ ...d, ...patch }));
  const fmtRps = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : n.toFixed(0));

  const nodes = [
    design.cdn && { id: 'cdn', label: 'CDN edge', detail: `serves ${(scenario.staticShare * 97).toFixed(0)}% of traffic (static)`, util: 0.2 },
    ...result.layers.filter((l) => l.id !== 'db' && l.id !== 'replicas').map((l) => ({ id: l.id, label: l.label, detail: `${fmtRps(l.load)} / ${fmtRps(l.capacity)} req/s`, util: l.utilization })),
    design.cacheGb > 0 && { id: 'cache', label: `Cache ${design.cacheGb} GB`, detail: `${(cacheHitRatio(design.cacheGb) * 100).toFixed(0)}% read hit ratio`, util: 0.3 },
    design.queue && { id: 'queue', label: 'Write queue', detail: 'smooths write bursts', util: 0.3 },
  ].filter(Boolean) as { id: string; label: string; detail: string; util: number }[];
  const dbLayers = result.layers.filter((l) => l.id === 'db' || l.id === 'replicas');
  const scenarioIndex = SCENARIOS.findIndex((s) => s.id === scenarioId);
  const goals = [
    { icon: Gauge, label: 'p95 latency', value: Number.isFinite(result.p95Ms) ? `${result.p95Ms} ms` : 'overloaded', target: `≤ ${scenario.goals.p95Ms} ms`, ok: result.goalsMet.latency },
    { icon: CircleDollarSign, label: 'Monthly cost', value: `$${result.cost.toLocaleString()}`, target: `≤ $${scenario.goals.budget.toLocaleString()}`, ok: result.goalsMet.budget },
    { icon: ShieldAlert, label: 'Single points of failure', value: result.spofs.length ? `${result.spofs.length}` : 'none', target: 'none', ok: result.goalsMet.spof },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <header className="mb-6">
        <h1 className="text-title text-ink sm:text-display">Build a system</h1>
        <p className="mt-2 max-w-2xl text-lead text-muted">Design for a real traffic day. Pick a scenario, add components, and meet all three goals.</p>
      </header>

      <div className="mb-6 grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="Scenario" onKeyDown={onRadioGroupKeyDown}>
        {SCENARIOS.map((s, i) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={s.id === scenarioId}
            tabIndex={radioTabIndex(i, scenarioIndex)}
            // Arrow keys both move and select, so choosing the scenario already chosen must not reset the design.
            onClick={() => { if (s.id === scenarioId) return; setScenarioId(s.id); setDesign(STARTER_DESIGN); }}
            className={`rounded-panel border p-4 text-left transition ${s.id === scenarioId ? 'border-primary bg-primary-soft ring-1 ring-primary' : 'border-line bg-surface hover:border-primary/50'}`}
          >
            <span className="block font-semibold text-ink">{s.title}</span>
            <span className="mt-1 block text-sm text-muted">{s.story}</span>
            {solvedMap[`build:${s.id}`] && (
              <span className="mt-2 flex items-center gap-1.5 text-meta font-semibold text-accent-strong">
                <Trophy className="size-4" aria-hidden /> Completed
              </span>
            )}
          </button>
        ))}
      </div>

      {/* On a tall narrow screen the goals stay in view while the settings below them are changed. */}
      <section aria-labelledby="goals-heading" className="z-20 mb-6 rounded-panel border border-line bg-surface p-3 shadow-card [@media(max-width:1023px)_and_(min-height:640px)]:sticky [@media(max-width:1023px)_and_(min-height:640px)]:top-16 sm:p-4">
        {/* The live region wraps the heading: inside it, the heading would have no accessible name. */}
        <div role="status">
          <h2 id="goals-heading" className="text-sm font-semibold text-ink">
            Goals: {goals.filter((g) => g.ok).length} of {goals.length} met
          </h2>
        </div>
        <ul className="mt-2 grid gap-1 sm:grid-cols-3 sm:gap-3">
          {goals.map((g) => (
            <Goal key={g.label} {...g} />
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* The margin keeps a focused control clear of the goals when they are pinned above it. */}
        <Card className="space-y-5 p-5 [&_button]:scroll-mt-64 [&_input]:scroll-mt-64">
          <Group title="Traffic in">
            <Toggle label={`CDN ($${PRICES.cdn})`} description="Serves images, scripts and styles from the edge." checked={design.cdn} onChange={(v) => set({ cdn: v })} />
            <Slider label={`Load balancers ($${PRICES.loadBalancer} each)`} value={design.loadBalancers} min={1} max={4} onChange={(v) => set({ loadBalancers: v })} />
            <Slider label={`App servers ($${PRICES.appServer} each)`} value={design.appServers} min={1} max={60} onChange={(v) => set({ appServers: v })} />
          </Group>
          <Group title="Data">
            <Slider label={`Cache ($${PRICES.cachePerGb}/GB)`} value={design.cacheGb} min={0} max={64} step={2} onChange={(v) => set({ cacheGb: v })} format={(v) => (v ? `${v} GB` : 'none')} />
            <Slider label={`DB shards ($${PRICES.dbPrimary} each)`} value={design.dbShards} min={1} max={8} onChange={(v) => set({ dbShards: v })} />
            <Slider label={`Read replicas per shard ($${PRICES.replica})`} value={design.readReplicas} min={0} max={4} onChange={(v) => set({ readReplicas: v })} />
          </Group>
          <Group title="Writes">
            <Toggle label={`Write queue ($${PRICES.queue})`} description="Accept orders quickly; workers write them to the DB at a steady rate." checked={design.queue} onChange={(v) => set({ queue: v })} />
          </Group>
          <button type="button" onClick={() => setDesign(STARTER_DESIGN)} className="min-h-11 w-full rounded-control border border-line px-3 py-2 text-sm font-medium text-ink hover:border-primary">Reset design</button>
        </Card>

        <div className="space-y-6">
          {result.solved ? (
            <div className="flex items-center gap-3 rounded-2xl border border-accent/40 bg-accent-soft p-4 text-sm font-medium text-ink">
              <Trophy className="size-5 text-accent-strong" aria-hidden /> Scenario complete. Can you do it for less money?
            </div>
          ) : (
            result.bottleneck && (
              <div className="flex items-start gap-3 rounded-2xl border border-warn/40 bg-warn/10 p-4 text-sm text-ink">
                <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warn" aria-hidden />
                <div>
                  <p className="font-semibold">Busiest component: {result.bottleneck.label} at {Number.isFinite(result.bottleneck.utilization) ? `${(result.bottleneck.utilization * 100).toFixed(0)}%` : 'no capacity'}</p>
                  {result.spofs.length > 0 && <p className="mt-1 text-muted">Single points of failure: {result.spofs.join('; ')}.</p>}
                </div>
              </div>
            )
          )}

          <Card className="p-5">
            <p className="mb-4 text-sm font-semibold text-ink">Request path at peak ({fmtRps(scenario.rps * 1.3)} req/s)</p>
            <div className="mx-auto flex max-w-lg flex-col items-stretch">
              <FlowNode label="Users" detail={`${(scenario.staticShare * 100).toFixed(0)}% static · ${(scenario.writeShare * 100).toFixed(0)}% of dynamic are writes`} util={0} plain />
              {nodes.map((n) => (
                <div key={n.id}>
                  <ArrowDown className="mx-auto my-1 size-4 text-muted" aria-hidden />
                  <FlowNode label={n.label} detail={n.detail} util={n.util} />
                </div>
              ))}
              <ArrowDown className="mx-auto my-1 size-4 text-muted" aria-hidden />
              <div className="grid gap-2 sm:grid-cols-2">
                {dbLayers.map((l) => (
                  <FlowNode key={l.id} label={l.label} detail={`${fmtRps(l.load)} / ${fmtRps(l.capacity)} queries/s`} util={l.utilization} />
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-3 w-full border-b border-line pb-1 text-sm font-semibold text-ink">{title}</legend>
      {children}
    </fieldset>
  );
}

/** One goal: a single line on phones, a small card from the sm breakpoint. Pass or fail is written, not just coloured. */
function Goal({ icon: Icon, label, value, target, ok }: { icon: typeof Gauge; label: string; value: string; target: string; ok: boolean }) {
  const State = ok ? CheckCircle2 : XCircle;
  return (
    <li className={`flex items-center justify-between gap-2 rounded-control border px-2.5 py-1 sm:block sm:p-3 ${ok ? 'border-accent/40 bg-accent-soft' : 'border-line bg-surface'}`}>
      <p className="flex min-w-0 items-center gap-1.5 text-meta text-muted">
        <Icon className="size-3.5 shrink-0" aria-hidden />
        <span>
          {label}
          <span className="sm:hidden"> ({target})</span>
        </span>
      </p>
      <p className="flex shrink-0 items-center gap-2 sm:mt-1 sm:justify-between">
        <span className="font-mono text-sm font-semibold text-ink sm:text-xl">{value}</span>
        <span className={`flex items-center gap-1 text-meta font-semibold ${ok ? 'text-accent-strong' : 'text-danger-text'}`}>
          <State className="size-4" aria-hidden /> {ok ? 'Met' : 'Not met'}
        </span>
      </p>
      <p className="text-meta text-muted max-sm:hidden">Goal: {target}</p>
    </li>
  );
}

function FlowNode({ label, detail, util, plain }: { label: string; detail: string; util: number; plain?: boolean }) {
  const pct = Number.isFinite(util) ? Math.min(100, util * 100) : 100;
  return (
    <div className={`rounded-xl border p-3 ${plain ? 'border-dashed border-line bg-surface-2' : 'border-line bg-surface'}`}>
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-ink">{label}</span>
        {!plain && (
          <span className={`text-meta ${util >= 1 || !Number.isFinite(util) ? 'font-semibold text-danger-text' : util >= 0.8 ? 'font-semibold text-warn-text' : 'text-muted'}`}>
            {!Number.isFinite(util) || util >= 1 ? 'Over capacity, ' : util >= 0.8 ? 'Near capacity, ' : ''}
            <span className="font-mono">{Number.isFinite(util) ? `${(util * 100).toFixed(0)}%` : '∞'}</span>
          </span>
        )}
      </div>
      <p className="text-xs text-muted">{detail}</p>
      {!plain && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
          <div className={`h-full rounded-full ${utilTone(util)} transition-all`} style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}
