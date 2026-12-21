import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { MODULE_BY_SLUG, MODULES } from '../data/modules';
import { conceptsForModule } from '../data/catalog';
import { ConceptCard } from '../components/ConceptCard';
import { ModuleIcon } from '../components/ModuleIcon';
import { ProgressRing } from '../components/ui';
import { usePageTitle } from '../lib/pageTitle';
import { useOverallProgress } from '../store/useOverallProgress';
import { NotFound } from './NotFound';

export function ModulePage() {
  const { moduleSlug = '' } = useParams();
  const m = MODULE_BY_SLUG[moduleSlug];
  const concepts = conceptsForModule(moduleSlug);
  const progress = useOverallProgress(concepts.map((c) => c.slug));
  usePageTitle(m ? m.title : 'Page not found');
  if (!m) return <NotFound />;
  const next = MODULES.find((x) => x.number === m.number + 1);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <Link to="/curriculum" className="inline-flex min-h-8 items-center gap-1 text-sm text-muted hover:text-primary">
        <ArrowLeft className="size-4" /> Curriculum
      </Link>
      <header className="mt-4 mb-8 flex flex-wrap items-center gap-5">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-white">
          <ModuleIcon name={m.icon} className="size-7" />
        </span>
        <div className="flex-1">
          <p className="font-mono text-xs text-muted">Module {String(m.number).padStart(2, '0')}</p>
          <h1 className="text-3xl font-bold tracking-tight text-ink">{m.title}</h1>
          <p className="mt-1 max-w-2xl text-muted">{m.blurb}</p>
        </div>
        <div className="flex items-center gap-3">
          <ProgressRing value={progress.fraction} size={56} />
          <p className="text-sm text-muted">{progress.done}/{progress.total} done</p>
        </div>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {concepts.map((c, i) => (
          <ConceptCard key={c.slug} concept={c} index={i} />
        ))}
      </div>
      {next && (
        <p className="mt-10 text-sm text-muted">
          Next module: <Link to={`/learn/${next.slug}`} className="font-semibold text-primary hover:underline">{next.title} →</Link>
        </p>
      )}
    </div>
  );
}
