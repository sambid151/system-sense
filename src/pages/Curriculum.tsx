import { Link } from 'react-router-dom';
import { usePageTitle } from '../lib/pageTitle';
import { MODULES } from '../data/modules';
import { CONCEPTS, conceptsForModule } from '../data/catalog';
import { ConceptCard } from '../components/ConceptCard';
import { ModuleIcon } from '../components/ModuleIcon';
import { ProgressRing } from '../components/ui';
import { useOverallProgress } from '../store/useOverallProgress';

export function Curriculum() {
  usePageTitle('Curriculum');
  const totalMinutes = CONCEPTS.reduce((a, c) => a + c.minutes, 0);
  const labCount = CONCEPTS.filter((c) => c.simId).length;
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="mb-10">
        <p className="text-xs font-semibold tracking-widest text-primary uppercase">Curriculum</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Every concept, in learning order</h1>
        <p className="mt-2 max-w-2xl text-muted">
          {MODULES.length} modules · {CONCEPTS.length} concepts · about {Math.round(totalMinutes / 60)} hours. Each concept has an analogy and a quiz, and {labCount} of them have a hands-on lab challenge.
        </p>
      </header>
      <div className="space-y-12">
        {MODULES.map((m) => (
          <ModuleSection key={m.slug} slug={m.slug} />
        ))}
      </div>
    </div>
  );
}

function ModuleSection({ slug }: { slug: string }) {
  const m = MODULES.find((x) => x.slug === slug)!;
  const concepts = conceptsForModule(slug);
  const progress = useOverallProgress(concepts.map((c) => c.slug));
  return (
    <section aria-labelledby={`mod-${slug}`}>
      <div className="mb-4 flex items-center gap-4">
        <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <ModuleIcon name={m.icon} />
        </span>
        <div className="flex-1">
          <p className="font-mono text-xs text-muted">Module {String(m.number).padStart(2, '0')}</p>
          <h2 id={`mod-${slug}`} className="text-xl font-bold text-ink">
            <Link to={`/learn/${slug}`} className="hover:text-primary">{m.title}</Link>
          </h2>
          <p className="text-sm text-muted">{m.blurb}</p>
        </div>
        <ProgressRing value={progress.fraction} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {concepts.map((c, i) => (
          <ConceptCard key={c.slug} concept={c} index={i} />
        ))}
      </div>
    </section>
  );
}
