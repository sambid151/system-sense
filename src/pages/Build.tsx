import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowDown, CheckCircle2, CircleDollarSign, Gauge, ShieldAlert, Trophy, XCircle } from 'lucide-react';
import { evaluate, PRICES, SCENARIOS, STARTER_DESIGN, cacheHitRatio, type Design } from '../lib/buildModel';
import { usePageTitle } from '../lib/pageTitle';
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="mb-8">
        <p className="text-xs font-semibold tracking-widest text-primary uppercase">Build a system</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Design for a real traffic day</h1>
        <p className="mt-2 max-w-2xl text-muted">Pick a scenario, add components, and watch utilization, latency and cost change. Meet all three goals to complete the scenario.</p>
      </header>

      <div className="mb-6 grid gap-3 md:grid-cols-3">
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => { setScenarioId(s.id); setDesign(STARTER_DESIGN); }}
            className={`rounded-2xl border p-4 text-left transition ${s.id === scenarioId ? 'border-primary bg-primary-soft' : 'border-line bg-surface hover:border-primary/50'}`}
          >
            <span className="flex items-center justify-between">
              <span className="font-semibold text-ink">{s.title}</span>
              {solvedMap[`build:${s.id}`] && <Trophy className="size-4 text-accent-strong" aria-label="Completed" />}
            </span>
            <span className="mt-1 block text-sm text-muted">{s.story}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="space-y-4 p-5">
          <p className="text-sm font-semibold text-ink">Components</p>
          <Toggle label={`CDN ($${PRICES.cdn})`} description="Serves images, scripts and styles from the edge." checked={design.cdn} onChange={(v) => set({ cdn: v })} />
          <Slider label={`Load balancers ($${PRICES.loadBalancer} each)`} value={design.loadBalancers} min={1} max={4} onChange={(v) => set({ loadBalancers: v })} />
          <Slider label={`App servers ($${PRICES.appServer} each)`} value={design.appServers} min={1} max={60} onChange={(v) => set({ appServers: v })} />
          <Slider label={`Cache ($${PRICES.cachePerGb}/GB)`} value={design.cacheGb} min={0} max={64} step={2} onChange={(v) => set({ cacheGb: v })} format={(v) => (v ? `${v} GB` : 'none')} />
          <Slider label={`DB shards ($${PRICES.dbPrimary} each)`} value={design.dbShards} min={1} max={8} onChange={(v) => set({ dbShards: v })} />
          <Slider label={`Read replicas per shard ($${PRICES.replica})`} value={design.readReplicas} min={0} max={4} onChange={(v) => set({ readReplicas: v })} />
          <Toggle label={`Write queue ($${PRICES.queue})`} description="Accept orders quickly; workers write them to the DB at a steady rate." checked={design.queue} onChange={(v) => set({ queue: v })} />
          <button type="button" onClick={() => setDesign(STARTER_DESIGN)} className="w-full rounded-lg border border-line px-3 py-2 text-sm font-medium text-ink hover:border-primary">Reset design</button>
        </Card>

        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <Goal icon={Gauge} label="p95 latency" value={Number.isFinite(result.p95Ms) ? `${result.p95Ms} ms` : 'overloaded'} target={`≤ ${scenario.goals.p95Ms} ms`} ok={result.goalsMet.latency} />
            <Goal icon={CircleDollarSign} label="Monthly cost" value={`$${result.cost.toLocaleString()}`} target={`≤ $${scenario.goals.budget.toLocaleString()}`} ok={result.goalsMet.budget} />
            <Goal icon={ShieldAlert} label="Single points of failure" value={result.spofs.length ? `${result.spofs.length}` : 'none'} target="none allowed" ok={result.goalsMet.spof} />
          </div>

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

function Goal({ icon: Icon, label, value, target, ok }: { icon: typeof Gauge; label: string; value: string; target: string; ok: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${ok ? 'border-accent/40 bg-accent-soft' : 'border-line bg-surface'}`}>
      <p className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted uppercase"><Icon className="size-3.5" aria-hidden /> {label}</p>
      <p className="mt-1 flex items-center gap-2 font-mono text-xl font-semibold text-ink">
        {value} {ok ? <CheckCircle2 className="size-4 text-accent-strong" aria-label="goal met" /> : <XCircle className="size-4 text-danger-text" aria-label="goal not met" />}
      </p>
      <p className="text-xs text-muted">Goal: {target}</p>
    </div>
  );
}

function FlowNode({ label, detail, util, plain }: { label: string; detail: string; util: number; plain?: boolean }) {
  const pct = Number.isFinite(util) ? Math.min(100, util * 100) : 100;
  return (
    <div className={`rounded-xl border p-3 ${plain ? 'border-dashed border-line bg-surface-2' : 'border-line bg-surface'}`}>
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-ink">{label}</span>
        {!plain && <span className="font-mono text-xs text-muted">{Number.isFinite(util) ? `${(util * 100).toFixed(0)}%` : '∞'}</span>}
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
