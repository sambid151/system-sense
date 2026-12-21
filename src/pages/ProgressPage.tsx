import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePageTitle } from '../lib/pageTitle';
import { ChevronDown } from 'lucide-react';
import { MODULES } from '../data/modules';
import { CONCEPTS, CONCEPT_BY_SLUG, conceptsForModule } from '../data/catalog';
import { SCENARIOS } from '../lib/buildModel';
import { lessonPath } from '../lib/lessonPath';
import { Card, ProgressRing, Skeleton } from '../components/ui';
import { ACTIVITY_LABEL, ContinueCard, RecommendationList } from '../components/progress/NextSteps';
import { LessonMeter, meterSummary } from '../components/learning/LessonMeter';
import { LessonRow } from '../components/learning/LessonRow';
import { statusOf } from '../store/curriculum';
import { continueLearning, formatWhen, moduleProgress, quizStats, recentActivity, recommendations, revisionTopics } from '../store/learning';
import { useLearning, resolveLab } from '../store/useLearning';
import { useOverallProgress } from '../store/useOverallProgress';

/** Backup and restore sits below the fold and is rarely used, so its code loads on demand. */
const BackupPanel = lazy(() => import('../components/progress/BackupPanel').then((m) => ({ default: m.BackupPanel })));

export function ProgressPage() {
  usePageTitle('Progress');
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const overall = useOverallProgress();
  const state = useLearning();
  const { solved, bookmarks } = state;

  const target = continueLearning(state, CONCEPTS);
  const steps = recommendations(state, CONCEPTS, { limit: 4, exclude: [target.concept.slug] });
  const revise = revisionTopics(state, CONCEPTS);
  const quizzes = quizStats(state, CONCEPTS);
  const modules = moduleProgress(state, CONCEPTS, MODULES.map((m) => m.slug));
  const activity = recentActivity(state, CONCEPTS, resolveLab, 8);
  const bookmarked = Object.keys(bookmarks).map((slug) => CONCEPT_BY_SLUG[slug]).filter(Boolean);
  const started = target.kind !== 'start';
  const buildsSolved = SCENARIOS.filter((s) => solved[`build:${s.id}`]).length;

  const stats = [
    { label: 'Lessons mastered', value: overall.masteredCount, total: overall.total, note: 'Completed with full marks' },
    { label: 'Lessons read', value: overall.readCount, total: overall.total, note: 'Marked as read or read to the end' },
    { label: 'Labs solved', value: overall.solvedCount, total: overall.labTotal, note: 'Lab goals you have met' },
    { label: 'Quizzes taken', value: quizzes.attempted, total: quizzes.total, note: quizzes.attempted ? `${quizzes.perfect} at full marks, ${quizzes.averagePercent}% average best score` : 'None taken yet' },
    { label: 'Build scenarios', value: buildsSolved, total: SCENARIOS.length, note: 'Counted when all three goals are met' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <header className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-4">
        <ProgressRing value={overall.fraction} size={84} />
        <div className="min-w-0 flex-1 basis-64">
          <h1 className="text-title text-ink">{overall.done} of {overall.total} lessons completed</h1>
          <p className="mt-1 text-muted">A lesson is completed when you have read it, solved its lab (where it has one) and taken its quiz. You have mastered {overall.masteredCount}: completed with full marks.</p>
        </div>
      </header>

      <dl className="mb-6 grid grid-cols-2 gap-x-6 gap-y-4 rounded-panel border border-line bg-surface p-4 shadow-card sm:grid-cols-3 sm:p-5 lg:grid-cols-5">
        {stats.map((x) => (
          <div key={x.label}>
            <dt className="text-sm text-muted">{x.label}</dt>
            <dd>
              <span className="text-title text-ink">{x.value}</span>
              <span className="text-sm text-muted"> of {x.total}</span>
              <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-surface-2">
                <span className="block h-full bg-accent-fill" style={{ width: `${x.total ? (x.value / x.total) * 100 : 0}%` }} />
              </span>
              <span className="mt-1 block text-meta text-muted">{x.note}</span>
            </dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="next-heading" className="mb-10 grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
        <h2 id="next-heading" className="sr-only">What to do next</h2>
        <ContinueCard target={target} />
        <Card className="p-5">
          <h3 className="font-semibold text-ink">Recommended next</h3>
          {steps.length > 0 ? (
            <div className="mt-3"><RecommendationList items={steps} /></div>
          ) : (
            <p className="mt-1 text-sm text-muted">{started ? 'Nothing else to suggest right now. Suggestions come from lessons you have read, labs and quizzes you have not finished, and scores below full marks.' : 'Open a lesson and your suggested next steps will appear here.'}</p>
          )}
        </Card>
        <Card className="p-5 md:col-span-2 lg:col-span-1">
          <h3 className="font-semibold text-ink">Topics to revise</h3>
          {revise.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {revise.map((t) => (
                <li key={t.concept.slug}>
                  <Link to={lessonPath(t.concept, 'quiz')} className="flex min-h-11 items-center justify-between gap-3 rounded-control border border-line px-3 py-1.5 text-sm hover:border-primary">
                    <span className="font-medium text-ink">{t.concept.title}</span>
                    <span className="shrink-0 font-mono text-meta text-muted">{t.correct}/{t.total}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-muted">{quizzes.attempted ? 'Every quiz you have taken is at full marks.' : 'Quiz scores below full marks will be listed here so you know what to review.'}</p>
          )}
        </Card>
      </section>

      <div className="mb-10 grid items-start gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-heading text-ink">Recent activity</h2>
          {activity.length === 0 ? (
            <p className="mt-1 text-sm text-muted">Nothing yet. <Link to={lessonPath(target.concept)} className="font-medium text-primary hover:underline">Open {target.concept.title}</Link> to begin.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {activity.map((a) => (
                <li key={a.id} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0">
                    <span className="block text-meta text-muted">{ACTIVITY_LABEL[a.kind]}</span>
                    <Link to={a.to} className="inline-flex min-h-8 items-center font-medium text-ink hover:text-primary">{a.title}</Link>
                  </span>
                  <time dateTime={new Date(a.at).toISOString()} title={new Date(a.at).toLocaleString()} className="shrink-0 text-meta text-muted">{formatWhen(a.at)}</time>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-heading text-ink">Bookmarks</h2>
          {bookmarked.length === 0 ? (
            <p className="mt-1 text-sm text-muted">Nothing yet. Use the Bookmark button on any lesson to save it for revision.</p>
          ) : (
            <ul className="mt-3 flex flex-wrap gap-2">
              {bookmarked.map((c) => (
                <li key={c.slug}>
                  <Link to={lessonPath(c)} className="inline-flex min-h-9 items-center rounded-control border border-line px-3 py-1.5 text-sm font-medium text-ink hover:border-primary hover:text-primary">{c.title}</Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <section aria-labelledby="modules-heading">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h2 id="modules-heading" className="text-heading text-ink">Progress by module</h2>
          <Link to="/curriculum" className="inline-flex min-h-8 items-center text-sm font-semibold text-primary hover:underline">Full curriculum</Link>
        </div>
        <p className="mb-3 text-meta text-muted">One segment per lesson: green is completed, half purple is in progress. Open a module to see each lesson.</p>
        <ul className="space-y-3">
          {MODULES.map((m, i) => {
            const p = modules[i];
            const lessons = conceptsForModule(m.slug);
            const statuses = lessons.map((c) => statusOf(state, c));
            // The module being studied starts open.
            const open = opened[m.slug] ?? (started && target.concept.moduleSlug === m.slug);
            return (
              <li key={m.slug} className="overflow-hidden rounded-panel border border-line bg-surface">
                <h3>
                  <button type="button" aria-expanded={open} aria-controls={`progress-${m.slug}`} onClick={() => setOpened((o) => ({ ...o, [m.slug]: !open }))} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-surface-2">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-ink">{m.number}. {m.title}</span>
                      <LessonMeter statuses={statuses} className="mt-1.5" />
                      <span className="mt-1 block text-meta text-muted">{meterSummary(statuses).text}</span>
                      <span className="block text-meta text-muted">Read {p.readCount}/{p.total}, labs solved {p.solvedCount}/{p.labTotal}, quizzes at full marks {p.quizCount}/{p.total}</span>
                    </span>
                    <ChevronDown className={`mt-1 size-5 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
                  </button>
                </h3>
                <ul id={`progress-${m.slug}`} hidden={!open} className="divide-y divide-line border-t border-line">
                  {open && lessons.map((c) => <LessonRow key={c.slug} concept={c} state={state} />)}
                </ul>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-10">
        <Suspense
          fallback={
            <Card className="p-5">
              <h2 className="font-semibold text-ink">Backup and restore</h2>
              <Skeleton className="mt-4 h-11 w-72 max-w-full" />
            </Card>
          }
        >
          <BackupPanel />
        </Suspense>
      </div>
    </div>
  );
}
