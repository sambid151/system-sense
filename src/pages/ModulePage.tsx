import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { LessonMeter, meterSummary } from '../components/learning/LessonMeter';
import { LessonRow } from '../components/learning/LessonRow';
import { ModuleIcon } from '../components/ModuleIcon';
import { conceptsForModule } from '../data/catalog';
import { MODULE_BY_SLUG, MODULES } from '../data/modules';
import { lessonPath } from '../lib/lessonPath';
import { usePageTitle } from '../lib/pageTitle';
import { moduleNextAction, statusOf, type ModuleActionKind } from '../store/curriculum';
import { summarizeProgress } from '../store/summary';
import { useLearning } from '../store/useLearning';
import { NotFound } from './NotFound';

const ACTION: Record<ModuleActionKind, { button: string; why: string }> = {
  resume: { button: 'Continue', why: 'You were last in this lesson.' },
  continue: { button: 'Finish', why: 'You have started this lesson but not completed it.' },
  start: { button: 'Start', why: 'The next lesson you have not opened.' },
  revise: { button: 'Retake the quiz in', why: 'Every lesson here is completed. This is your lowest quiz score.' },
};

export function ModulePage() {
  const { moduleSlug = '' } = useParams();
  const m = MODULE_BY_SLUG[moduleSlug];
  const state = useLearning();
  usePageTitle(m ? m.title : 'Page not found');
  if (!m) return <NotFound />;

  const concepts = conceptsForModule(moduleSlug);
  const summary = summarizeProgress(state, concepts);
  const statuses = concepts.map((c) => statusOf(state, c));
  const action = moduleNextAction(state, concepts);
  const minutes = concepts.reduce((a, c) => a + c.minutes, 0);
  const prev = MODULES.find((x) => x.number === m.number - 1);
  const next = MODULES.find((x) => x.number === m.number + 1);
  const counts: [label: string, value: number, total: number][] = [
    ['Lessons read', summary.readCount, summary.total],
    ['Labs solved', summary.solvedCount, summary.labTotal],
    ['Quizzes taken', summary.attemptedCount, summary.total],
    ['Mastered', summary.masteredCount, summary.total],
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link to="/curriculum" className="inline-flex min-h-8 items-center gap-1 text-sm text-muted hover:text-primary">
        <ArrowLeft className="size-4" aria-hidden /> Curriculum
      </Link>

      <header className="mt-3 flex items-start gap-4">
        <span className="hidden size-14 shrink-0 items-center justify-center rounded-panel bg-primary-soft text-primary sm:flex">
          <ModuleIcon name={m.icon} className="size-7" />
        </span>
        <div className="min-w-0">
          <h1 className="text-title text-ink sm:text-display">{m.title}</h1>
          <p className="mt-2 max-w-2xl text-lead text-muted">{m.blurb}</p>
          <p className="mt-1 text-sm text-muted">
            Module {m.number} of {MODULES.length}: {concepts.length} lessons, about {minutes} minutes, {summary.labTotal === 0 ? 'no labs' : `${summary.labTotal} with a lab`}.
          </p>
        </div>
      </header>

      <section aria-labelledby="progress-heading" className="mt-6 rounded-panel border border-line bg-surface p-4 shadow-card sm:p-5">
        <h2 id="progress-heading" className="text-heading text-ink">{meterSummary(statuses).text}</h2>
        <LessonMeter statuses={statuses} label={m.title} className="mt-3" />
        {summary.started && (
          <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
            {counts.filter(([, , total]) => total > 0).map(([label, value, total]) => (
              <div key={label} className="flex gap-1.5">
                <dt className="text-muted">{label}</dt>
                <dd className="font-semibold text-ink">{value} of {total}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4">
          {action ? (
            <>
              <Link to={lessonPath(action.concept, action.section)} className="inline-flex min-h-11 items-center gap-2 rounded-control bg-primary-fill px-4 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-fill-hover">
                {ACTION[action.kind].button} {action.concept.title} <ArrowRight className="size-4 shrink-0" aria-hidden />
              </Link>
              <p className="text-sm text-muted">{ACTION[action.kind].why}</p>
            </>
          ) : (
            <p className="text-sm font-semibold text-accent-strong">
              You have mastered every lesson here.{' '}
              <Link to={next ? `/learn/${next.slug}` : '/build'} className="inline-flex min-h-8 items-center text-primary hover:underline">
                {next ? `Go to ${next.title}` : 'Try building a system'}
              </Link>
            </p>
          )}
        </div>
      </section>

      <h2 className="mt-8 text-heading text-ink">Lessons</h2>
      <p className="mt-1 text-sm text-muted">A lesson is completed once you have read it, solved its lab and taken its quiz. Full marks makes it mastered.</p>
      <ol className="mt-3 divide-y divide-line overflow-hidden rounded-panel border border-line bg-surface">
        {concepts.map((c) => (
          <LessonRow key={c.slug} concept={c} state={state} detail current={action?.kind === 'resume' && c.slug === action.concept.slug} />
        ))}
      </ol>

      <nav aria-label="Other modules" className="mt-8 flex flex-wrap justify-between gap-3 text-sm">
        {prev ? (
          <Link to={`/learn/${prev.slug}`} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary hover:underline">
            <ArrowLeft className="size-4" aria-hidden /> Previous: {prev.title}
          </Link>
        ) : <span />}
        {next && (
          <Link to={`/learn/${next.slug}`} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary hover:underline">
            Next: {next.title} <ArrowRight className="size-4" aria-hidden />
          </Link>
        )}
      </nav>
    </div>
  );
}
