import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePageTitle } from '../lib/pageTitle';
import { Lightbulb, Search } from 'lucide-react';
import { GLOSSARY } from '../data/glossary';
import { CONCEPT_BY_SLUG } from '../data/catalog';
import { EmptyState } from '../components/ui';

export function Glossary() {
  usePageTitle('Glossary');
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term));
    return needle ? list.filter((g) => `${g.term} ${g.definition} ${g.analogy ?? ''}`.toLowerCase().includes(needle)) : list;
  }, [q]);
  const letters = [...new Set(filtered.map((g) => g.term[0].toUpperCase()))];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-widest text-primary uppercase">Glossary</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">{GLOSSARY.length} terms in plain words</h1>
        <p className="mt-2 text-muted">Many come with a one-line everyday analogy, and link back to the lesson that covers them.</p>
      </header>
      <label className="sticky top-20 z-10 flex items-center gap-2 rounded-xl border border-line bg-surface px-3 shadow-card">
        <Search className="size-4 text-muted" aria-hidden />
        <span className="sr-only">Filter terms</span>
        <input
          value={q}
          onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
          placeholder="Filter terms…"
          className="h-11 flex-1 bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
        />
      </label>

      {filtered.length === 0 ? (
        <div className="mt-8">
          <EmptyState title={`No terms match “${q}”`}>Try a shorter word, or search across lessons with Ctrl K.</EmptyState>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {letters.map((letter) => (
            <section key={letter} aria-labelledby={`letter-${letter}`}>
              <h2 id={`letter-${letter}`} className="mb-2 font-mono text-sm font-semibold text-primary">{letter}</h2>
              <dl className="divide-y divide-line rounded-2xl border border-line bg-surface">
                {filtered
                  .filter((g) => g.term[0].toUpperCase() === letter)
                  .map((g) => {
                    const concept = g.concept ? CONCEPT_BY_SLUG[g.concept] : undefined;
                    return (
                      <div key={g.term} className="p-4">
                        <dt className="font-semibold text-ink">{g.term}</dt>
                        <dd className="mt-1 text-sm text-ink/90">{g.definition}</dd>
                        {g.analogy && (
                          <dd className="mt-1.5 flex items-start gap-1.5 text-sm text-accent-strong">
                            <Lightbulb className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {g.analogy}
                          </dd>
                        )}
                        {concept && (
                          <dd className="mt-1.5 text-xs">
                            <Link to={`/learn/${concept.moduleSlug}/${concept.slug}`} className="inline-flex min-h-8 items-center font-medium text-primary hover:underline">Lesson: {concept.title} →</Link>
                          </dd>
                        )}
                      </div>
                    );
                  })}
              </dl>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
