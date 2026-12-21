import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, FlaskConical, ListChecks, RotateCcw } from 'lucide-react';
import { MODULE_BY_SLUG } from '../../data/modules';
import { sectionLabel } from '../lesson/RichLessonBody';
import { lessonPath } from '../../lib/lessonPath';
import type { ActivityKind, ContinueTarget, LessonRef, Recommendation, RecommendationKind } from '../../store/learning';
import { Badge, Card } from '../ui';

const KIND: Record<RecommendationKind, { label: string; tone: 'warn' | 'accent' | 'primary' | 'muted'; icon: typeof BookOpen }> = {
  revise: { label: 'Revise', tone: 'warn', icon: RotateCcw },
  lab: { label: 'Lab', tone: 'accent', icon: FlaskConical },
  quiz: { label: 'Quiz', tone: 'primary', icon: ListChecks },
  next: { label: 'Next lesson', tone: 'muted', icon: BookOpen },
};

export const ACTIVITY_LABEL: Record<ActivityKind, string> = { read: 'Read', lab: 'Solved lab', build: 'Solved scenario', quiz: 'Quiz', bookmark: 'Bookmarked' };

/** The lesson to carry on with, described in the learner's own terms. */
export function describeContinue(t: ContinueTarget<LessonRef>): { heading: string; action: string; to: string; detail: string } {
  const module = MODULE_BY_SLUG[t.concept.moduleSlug]?.title ?? '';
  const section = sectionLabel(t.section);
  switch (t.kind) {
    case 'start':
      return { heading: `Start with ${t.concept.title}`, action: 'Start learning', to: lessonPath(t.concept), detail: `${module}. The first lesson in the curriculum.` };
    case 'resume':
      return { heading: t.concept.title, action: 'Continue learning', to: lessonPath(t.concept, section ? t.section : null), detail: section ? `${module} · you were at "${section}"` : module };
    case 'next':
      return { heading: t.concept.title, action: 'Continue learning', to: lessonPath(t.concept), detail: `${module} · the next lesson you have not finished` };
    case 'complete':
      return { heading: 'Every lesson is finished', action: 'Revisit lessons', to: '/curriculum', detail: 'Revisit any lesson, or try the playground and the system builder.' };
  }
}

/** One prominent "continue" card. */
export function ContinueCard({ target }: { target: ContinueTarget<LessonRef> }) {
  const d = describeContinue(target);
  return (
    <Card className="flex h-full flex-col p-5">
      <p className="text-xs font-semibold tracking-widest text-primary uppercase">{target.kind === 'start' ? 'Start here' : target.kind === 'complete' ? 'All done' : 'Continue learning'}</p>
      <h3 className="mt-2 text-xl font-bold text-ink">{d.heading}</h3>
      <p className="mt-1 text-sm text-muted">{d.detail}</p>
      {target.kind !== 'complete' && target.concept.summary && <p className="mt-3 text-sm text-ink">{target.concept.summary}</p>}
      {target.kind !== 'complete' && (target.concept.level || target.concept.minutes) && (
        <p className="mt-2 text-xs text-muted">{[target.concept.level, target.concept.minutes ? `${target.concept.minutes} min` : null].filter(Boolean).join(' · ')}</p>
      )}
      <div className="mt-auto pt-4">
        <Link to={d.to} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary-fill px-4 text-sm font-semibold text-on-primary transition hover:bg-primary-fill-hover">
          {d.action} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </Card>
  );
}

/** Suggestions with the reason for each. Renders nothing for an empty list; callers supply their own empty state. */
export function RecommendationList({ items }: { items: Recommendation<LessonRef>[] }) {
  return (
    <ul className="space-y-3">
      {items.map((r) => {
        const k = KIND[r.kind];
        return (
          <li key={r.concept.slug}>
            <Link to={lessonPath(r.concept, r.section)} className="group block rounded-xl border border-line p-3 transition hover:border-primary">
              <span className="flex flex-wrap items-center gap-2">
                <Badge tone={k.tone}><k.icon className="size-3" aria-hidden /> {k.label}</Badge>
                <span className="font-semibold text-ink group-hover:text-primary">{r.concept.title}</span>
              </span>
              <span className="mt-1 block text-sm text-muted">{r.reason}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
