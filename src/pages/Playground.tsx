import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, FlaskConical } from 'lucide-react';
import { MODULES } from '../data/modules';
import { conceptForSim } from '../data/catalog';
import { SIM_BY_ID, SIMS } from '../sims/registry';
import { SimFrame } from '../components/SimFrame';
import { SceneView } from '../components/SceneView';
import { usePageTitle } from '../lib/pageTitle';
import { onRadioGroupKeyDown, radioTabIndex } from '../lib/radioGroup';
import { useProgress } from '../store/progress';
import { EmptyState, Skeleton } from '../components/ui';
import { useModuleContent } from '../data/content/load';
import { NotFound } from './NotFound';

const FILTERS = ['all', 'todo', 'solved'] as const;

export function Playground() {
  usePageTitle('Playground');
  const solved = useProgress((s) => s.solved);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const groups = useMemo(
    () =>
      MODULES.map((m) => ({
        module: m,
        sims: SIMS.filter((s) => conceptForSim(s.id)?.moduleSlug === m.slug).filter((s) => (filter === 'all' ? true : filter === 'solved' ? solved[s.id] : !solved[s.id])),
      })).filter((g) => g.sims.length),
    [filter, solved],
  );
  const solvedCount = SIMS.filter((s) => solved[s.id]).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">Playground</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Every simulation, each with a challenge</h1>
          <p className="mt-2 text-muted">{solvedCount} of {SIMS.length} challenges solved.</p>
        </div>
        <div className="flex gap-1.5" role="radiogroup" aria-label="Filter labs" onKeyDown={onRadioGroupKeyDown}>
          {FILTERS.map((f, i) => (
            <button key={f} type="button" role="radio" aria-checked={filter === f} tabIndex={radioTabIndex(i, FILTERS.indexOf(filter))} onClick={() => setFilter(f)} className={`rounded-lg border px-3 py-1.5 text-sm font-medium capitalize max-sm:min-h-11 ${filter === f ? 'border-primary bg-primary-fill text-on-primary' : 'border-line bg-surface text-ink hover:border-primary'}`}>
              {f === 'todo' ? 'Not solved' : f}
            </button>
          ))}
        </div>
      </header>
      {groups.length === 0 ? (
        <EmptyState title={filter === 'solved' ? 'No challenges solved yet' : 'Every challenge is solved'}>
          {filter === 'solved' ? 'Open any lab and meet its goal; it will show up here.' : 'Nice work. Try the Build a system scenarios next.'}
        </EmptyState>
      ) : (
        <div className="space-y-10">
          {groups.map((g) => (
            <section key={g.module.slug}>
              <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">{g.module.title}</h2>
              {/* grid-cols-1 is minmax(0, 1fr): the default auto column grows to fit a long tagline and overflows phones. */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {g.sims.map((s) => (
                  <Link key={s.id} to={`/playground/${s.id}`} className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card transition hover:-translate-y-0.5 hover:border-primary/50">
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${solved[s.id] ? 'bg-accent-soft text-accent-strong' : 'bg-primary-soft text-primary'}`}>
                      {solved[s.id] ? <CheckCircle2 className="size-5" aria-label="Solved" /> : <FlaskConical className="size-5" aria-hidden />}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-ink group-hover:text-primary">{s.title}</span>
                      <span className="block truncate text-sm text-muted">{s.tagline}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export function LabPage() {
  const { simId = '' } = useParams();
  const sim = SIM_BY_ID[simId];
  const concept = conceptForSim(simId);
  const { content } = useModuleContent(concept?.moduleSlug);
  const full = concept ? content?.[concept.slug] : undefined;
  usePageTitle(sim ? sim.title : 'Page not found');
  if (!sim) return <NotFound />;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Link to="/playground" className="inline-flex min-h-8 items-center gap-1 text-sm text-muted hover:text-primary">
        <ArrowLeft className="size-4" /> Playground
      </Link>
      <header className="mt-4 mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">{sim.title}</h1>
          <p className="text-muted">{sim.tagline}</p>
        </div>
        {concept && (
          <Link to={`/learn/${concept.moduleSlug}/${concept.slug}`} className="rounded-xl border border-line bg-surface px-3 py-2 text-sm font-medium text-ink hover:border-primary">
            Read the lesson: {concept.title} →
          </Link>
        )}
      </header>
      {concept && (
        <details className="group mb-4 rounded-2xl border border-accent/30 bg-accent-soft" open>
          <summary className="cursor-pointer list-none p-3 text-sm text-ink">
            <b>Analogy: {concept.analogy.title}.</b> {concept.analogy.mapping.slice(0, 2).map(([a, b]) => `${a} = ${b}`).join('; ')}.
            <span className="ml-2 text-xs font-semibold text-primary group-open:hidden">Show pictures ▾</span>
            <span className="ml-2 hidden text-xs font-semibold text-primary group-open:inline">Hide pictures ▴</span>
          </summary>
          {/* One picture per row, so each is drawn wide enough to read; two side by side would halve the text size. */}
          <div className="mx-auto grid w-full max-w-4xl gap-3 p-3 pt-0">
            {full ? (
              <>
                <SceneView scene={full.concept.analogyScene} label="Real-life picture" />
                <SceneView scene={full.concept.conceptScene} label="System picture" />
              </>
            ) : (
              <Skeleton className="h-64" />
            )}
          </div>
        </details>
      )}
      <SimFrame key={simId} simId={simId} />
    </div>
  );
}
