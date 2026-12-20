import { Link } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import { BookOpen, CheckCircle2, Clock, FlaskConical, Lightbulb } from 'lucide-react';
import type { ConceptMeta } from '../data/catalog';
import { conceptStatus, useProgress } from '../store/progress';
import { LevelBadge } from './ui';

export function ConceptCard({ concept, index }: { concept: ConceptMeta; index?: number }) {
  const status = useProgress(useShallow((s) => conceptStatus(s, concept.slug, concept.simId)));
  return (
    <Link
      to={`/learn/${concept.moduleSlug}/${concept.slug}`}
      className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-primary/50"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {index !== undefined && <span className="font-mono text-xs text-muted">{String(index + 1).padStart(2, '0')}</span>}
          <LevelBadge level={concept.level} />
        </div>
        {status.done && <CheckCircle2 className="size-5 text-accent-strong" aria-label="Completed" />}
      </div>
      <h3 className="mt-3 text-lg font-semibold text-ink group-hover:text-primary">{concept.title}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-muted">{concept.summary}</p>
      <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-accent-strong">
        <Lightbulb className="size-3.5" aria-hidden /> {concept.analogy.title}
      </p>
      <div className="mt-auto flex items-center gap-3 pt-4 text-xs text-muted">
        <span className="flex items-center gap-1"><Clock className="size-3.5" aria-hidden /> {concept.minutes} min</span>
        <span className={`flex items-center gap-1 ${status.read ? 'text-accent-strong' : ''}`}><BookOpen className="size-3.5" aria-hidden /> read</span>
        {status.hasSim && <span className={`flex items-center gap-1 ${status.solved ? 'text-accent-strong' : ''}`}><FlaskConical className="size-3.5" aria-hidden /> lab</span>}
        <span className={status.quizPerfect ? 'text-accent-strong' : ''}>quiz</span>
      </div>
    </Link>
  );
}
