import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, ChevronDown, FlaskConical, Image } from 'lucide-react';
import { MODULES } from '../data/modules';
import { conceptForSim } from '../data/catalog';
import { SIM_BY_ID, SIMS } from '../sims/registry';
import { SimFrame } from '../components/SimFrame';
import { SceneView } from '../components/SceneView';
import { ModuleIcon } from '../components/ModuleIcon';
import { usePageTitle } from '../lib/pageTitle';
import { lessonPath } from '../lib/lessonPath';
import { onRadioGroupKeyDown, radioTabIndex } from '../lib/radioGroup';
import { scrollToSection } from '../lib/scrollSpy';
import { useProgress } from '../store/progress';
import { EmptyState, Skeleton } from '../components/ui';
import { loadModuleContent, useModuleContent } from '../data/content/load';
import { NotFound } from './NotFound';

const FILTERS = ['all', 'todo', 'solved'] as const;
type Filter = (typeof FILTERS)[number];
const FILTER_LABEL: Record<Filter, string> = { all: 'All', todo: 'Not solved', solved: 'Solved' };

export function Playground() {
  usePageTitle('Playground');
  const solved = useProgress((s) => s.solved);
  const [filter, setFilter] = useState<Filter>('all');
  const modules = useMemo(() => MODULES.map((m) => ({ module: m, sims: SIMS.filter((s) => conceptForSim(s.id)?.moduleSlug === m.slug) })).filter((g) => g.sims.length), []);
  const solvedCount = SIMS.filter((s) => solved[s.id]).length;
  const counts: Record<Filter, number> = { all: SIMS.length, todo: SIMS.length - solvedCount, solved: solvedCount };
  const groups = modules
    .map((g) => ({ ...g, shown: g.sims.filter((s) => (filter === 'all' ? true : filter === 'solved' ? solved[s.id] : !solved[s.id])) }))
    .filter((g) => g.shown.length);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-title text-ink sm:text-display">Playground</h1>
          <p className="mt-2 text-lead text-muted">Every simulation, each with a challenge. {solvedCount} of {SIMS.length} solved.</p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Filter labs" onKeyDown={onRadioGroupKeyDown}>
          {FILTERS.map((f, i) => (
            <button key={f} type="button" role="radio" aria-checked={filter === f} tabIndex={radioTabIndex(i, FILTERS.indexOf(filter))} onClick={() => setFilter(f)} className={`min-h-9 rounded-control border px-3 py-1.5 text-sm font-medium max-sm:min-h-11 ${filter === f ? 'border-primary bg-primary-fill text-on-primary' : 'border-line bg-surface text-ink hover:border-primary'}`}>
              {FILTER_LABEL[f]} <span className="tabular-nums">({counts[f]})</span>
            </button>
          ))}
        </div>
      </header>
      {groups.length === 0 ? (
        <EmptyState title={filter === 'solved' ? 'No challenges solved yet' : 'Every challenge is solved'}>
          {filter === 'solved' ? 'Open any lab and meet its goal; it will show up here.' : 'Nice work. Try the Build a system scenarios next.'}
        </EmptyState>
      ) : (
        <div className="space-y-8">
          {groups.map((g) => (
            <section key={g.module.slug} aria-labelledby={`labs-${g.module.slug}`} className="grid gap-3 border-t border-line pt-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-6">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
                  <ModuleIcon name={g.module.icon} />
                </span>
                <div>
                  <h2 id={`labs-${g.module.slug}`} className="text-heading text-ink">{g.module.title}</h2>
                  <p className="text-meta text-muted">{g.sims.filter((s) => solved[s.id]).length} of {g.sims.length} solved</p>
                </div>
              </div>
              {/* grid-cols-1 is minmax(0, 1fr): the default auto column grows to fit a long tagline and overflows phones. */}
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {g.shown.map((s) => (
                  <li key={s.id}>
                    <Link to={`/playground/${s.id}`} className="group flex h-full items-start gap-3 rounded-panel border border-line bg-surface p-4 shadow-card transition hover:border-primary/60">
                      {solved[s.id] ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-accent-strong" aria-hidden /> : <FlaskConical className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />}
                      <span className="min-w-0">
                        <span className="block font-semibold text-ink group-hover:text-primary">{s.title}</span>
                        <span className="block text-sm text-muted">{s.tagline}</span>
                        {solved[s.id] && <span className="mt-1 block text-meta font-semibold text-accent-strong">Solved</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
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
  // The pictures sit in a panel that starts closed, so the module's lesson content is only fetched once it is opened
  // (or pointed at). Opening a lab does not download the lesson text it does not show.
  const [picturesWanted, setPicturesWanted] = useState(false);
  const { content } = useModuleContent(picturesWanted ? concept?.moduleSlug : undefined);
  const warmPictures = () => {
    if (concept) void loadModuleContent(concept.moduleSlug).catch(() => undefined);
  };
  const full = concept ? content?.[concept.slug] : undefined;
  const solved = useProgress((s) => Boolean(s.solved[simId]));
  usePageTitle(sim ? sim.title : 'Page not found');
  if (!sim) return <NotFound />;
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <Link to="/playground" className="inline-flex min-h-8 items-center gap-1 text-sm text-muted hover:text-primary">
        <ArrowLeft className="size-4" aria-hidden /> Playground
      </Link>
      <header className="mt-2 mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-title text-ink">{sim.title}</h1>
          <p className="text-muted">
            {sim.tagline}
            {solved && (
              <span className="ml-2 inline-flex items-center gap-1 text-meta font-semibold text-accent-strong">
                <CheckCircle2 className="size-3.5" aria-hidden /> Solved
              </span>
            )}
          </p>
        </div>
        {concept && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => scrollToSection('analogy')} className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line bg-surface px-3 text-sm font-medium text-ink hover:border-primary">
              <Image className="size-4 text-primary" aria-hidden /> See the analogy
            </button>
            <Link to={lessonPath(concept)} className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line bg-surface px-3 text-sm font-medium text-ink hover:border-primary">
              <BookOpen className="size-4 text-primary" aria-hidden /> Read the lesson<span className="sr-only">: {concept.title}</span>
            </Link>
          </div>
        )}
      </header>

      {/* The exercise comes first; the explanation is below it, one press away. */}
      <SimFrame key={simId} simId={simId} />

      {concept && (
        <section id="analogy" aria-labelledby="analogy-heading" className="mt-8 scroll-mt-24 border-t border-line pt-6">
          <h2 id="analogy-heading" className="text-heading text-ink">The picture behind this lab: {concept.analogy.title}</h2>
          <p className="mt-2 max-w-[68ch] text-body text-ink/90">{concept.analogy.story}</p>
          <ul aria-label="The picture and what it stands for" className="mt-4 grid max-w-3xl gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
            {concept.analogy.mapping.map(([real, tech]) => (
              <li key={real} className="flex items-start gap-2">
                <span className="text-muted">{real}</span>
                <ArrowRight className="mt-0.5 size-4 shrink-0 text-muted" aria-label="stands for" />
                <span className="font-semibold text-primary">{tech}</span>
              </li>
            ))}
          </ul>
          <details className="group mt-4" onToggle={(e) => e.currentTarget.open && setPicturesWanted(true)}>
            <summary onPointerEnter={warmPictures} onFocus={warmPictures} className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-control border border-line bg-surface px-4 text-sm font-semibold text-ink hover:border-primary">
              <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
              <span className="group-open:hidden">Show pictures</span>
              <span className="hidden group-open:inline">Hide pictures</span>
            </summary>
            {/* One picture per row, so each is drawn wide enough to read; two side by side would halve the text size. */}
            <div className="mt-3 grid w-full max-w-4xl gap-3">
              {full ? (
                <>
                  <SceneView scene={full.concept.analogyScene} label="Real-life picture" />
                  <SceneView scene={full.concept.conceptScene} label="System picture" />
                </>
              ) : (
                picturesWanted && <Skeleton className="h-64" />
              )}
            </div>
          </details>
        </section>
      )}
    </div>
  );
}
