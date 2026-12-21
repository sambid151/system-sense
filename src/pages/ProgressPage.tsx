import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { usePageTitle } from '../lib/pageTitle';
import { BookOpen, Bookmark, CheckCircle2, Circle, FlaskConical, ListChecks, Trophy } from 'lucide-react';
import { MODULES } from '../data/modules';
import { CONCEPTS, CONCEPT_BY_SLUG } from '../data/catalog';
import { SCENARIOS } from '../lib/buildModel';
import { lessonPath } from '../lib/lessonPath';
import { Card, ProgressRing, Skeleton } from '../components/ui';
import { ContinueCard, RecommendationList } from '../components/progress/NextSteps';
import { continueLearning, formatWhen, moduleProgress, quizStats, recentActivity, recommendations, revisionTopics, type ActivityKind } from '../store/learning';
import { useLearning, resolveLab } from '../store/useLearning';
import { useOverallProgress } from '../store/useOverallProgress';

/** Backup and restore sits below the fold and is rarely used, so its code loads on demand. */
const BackupPanel = lazy(() => import('../components/progress/BackupPanel').then((m) => ({ default: m.BackupPanel })));

const ACTIVITY_LABEL: Record<ActivityKind, string> = { read: 'Read', lab: 'Solved lab', build: 'Solved scenario', quiz: 'Quiz', bookmark: 'Bookmarked' };

export function ProgressPage() {
  usePageTitle('Progress');
  const overall = useOverallProgress();
  const state = useLearning();
  const { solved, quiz, bookmarks } = state;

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
    { icon: BookOpen, label: 'Lessons read', value: overall.readCount, total: overall.total, note: undefined as string | undefined },
    { icon: FlaskConical, label: 'Labs solved', value: overall.solvedCount, total: overall.labTotal, note: undefined },
    { icon: ListChecks, label: 'Perfect quizzes', value: quizzes.perfect, total: quizzes.total, note: quizzes.attempted ? `${quizzes.attempted} taken · ${quizzes.averagePercent}% average best score` : 'None taken yet' },
    { icon: Trophy, label: 'Build scenarios', value: buildsSolved, total: SCENARIOS.length, note: undefined },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="mb-8 flex flex-wrap items-center gap-6">
        <ProgressRing value={overall.fraction} size={84} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">Your progress</p>
          <h1 className="text-3xl font-bold tracking-tight text-ink">{overall.done} of {overall.total} concepts complete</h1>
          <p className="text-muted">A concept is complete when you have read it, solved its lab (where it has one) and got every quiz answer right.</p>
        </div>
      </header>

      <div className="mb-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <s.icon className="size-5 text-primary" aria-hidden />
            <p className="mt-3 font-mono text-3xl font-bold text-ink">
              {s.value}
              <span className="text-base text-muted">/{s.total}</span>
            </p>
            <p className="text-sm text-muted">{s.label}</p>
            {s.note && <p className="mt-1 text-xs text-muted">{s.note}</p>}
          </Card>
        ))}
      </div>

      <section aria-labelledby="next-heading" className="mb-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
                  <Link to={lessonPath(t.concept, 'quiz')} className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-line px-3 py-1.5 text-sm hover:border-primary">
                    <span className="font-medium text-ink">{t.concept.title}</span>
                    <span className="shrink-0 font-mono text-xs text-muted">{t.correct}/{t.total}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-muted">{quizzes.attempted ? 'Every quiz you have taken is at full marks.' : 'Quiz scores below full marks will be listed here so you know what to review.'}</p>
          )}
        </Card>
      </section>

      <section aria-labelledby="modules-heading" className="mb-10">
        <h2 id="modules-heading" className="mb-3 font-semibold text-ink">Progress by module</h2>
        <Card className="divide-y divide-line">
          {MODULES.map((m, i) => {
            const p = modules[i];
            const reading = p.readCount - p.done;
            return (
              <div key={m.slug} className="px-5 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <Link to={`/learn/${m.slug}`} className="inline-flex min-h-8 items-center font-medium text-ink hover:text-primary">{m.number}. {m.title}</Link>
                  <span className="shrink-0 font-mono text-sm text-ink">{p.done}/{p.total}<span className="sr-only"> concepts complete</span></span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`${m.title}: ${p.done} of ${p.total} concepts complete${reading > 0 ? `, ${reading} more started` : ''}`}
                  aria-valuemin={0}
                  aria-valuemax={p.total}
                  aria-valuenow={p.done}
                  className="mt-1.5 flex h-2.5 overflow-hidden rounded-full bg-surface-2"
                >
                  <div className="bg-accent-fill" style={{ width: `${(p.done / p.total) * 100}%` }} />
                  <div className="bg-primary-fill/50" style={{ width: `${(reading / p.total) * 100}%` }} />
                </div>
                <p className="mt-1 text-xs text-muted">Read {p.readCount}/{p.total} · Labs {p.solvedCount}/{p.labTotal} · Perfect quizzes {p.quizCount}/{p.total}</p>
              </div>
            );
          })}
        </Card>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-accent-fill" aria-hidden /> Complete</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-primary-fill/50" aria-hidden /> Started, not complete</span>
        </p>
      </section>

      <div className="mb-10 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-semibold text-ink">Recent activity</h2>
          {activity.length === 0 ? (
            <p className="mt-1 text-sm text-muted">Nothing yet. <Link to={lessonPath(target.concept)} className="font-medium text-primary hover:underline">Open {target.concept.title}</Link> to begin.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {activity.map((a) => (
                <li key={a.id} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0">
                    <span className="text-xs text-muted">{ACTIVITY_LABEL[a.kind]} · </span>
                    <Link to={a.to} className="inline-flex min-h-8 items-center font-medium text-ink hover:text-primary">{a.title}</Link>
                  </span>
                  <time dateTime={new Date(a.at).toISOString()} title={new Date(a.at).toLocaleString()} className="shrink-0 text-xs text-muted">{formatWhen(a.at)}</time>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 font-semibold text-ink"><Bookmark className="size-4 text-primary" aria-hidden /> Bookmarked concepts</h2>
          {bookmarked.length === 0 ? (
            <p className="mt-1 text-sm text-muted">Nothing yet. Use the Bookmark button on any lesson to save it for revision.</p>
          ) : (
            <ul className="mt-3 flex flex-wrap gap-2">
              {bookmarked.map((c) => (
                <li key={c.slug}>
                  <Link to={lessonPath(c)} className="inline-flex min-h-8 items-center rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink hover:border-primary hover:text-primary">{c.title}</Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <h2 className="mb-3 font-semibold text-ink">Every concept</h2>
      <div className="space-y-6">
        {MODULES.map((m) => {
          const rows = overall.statuses.filter((s) => s.concept.moduleSlug === m.slug);
          return (
            <Card key={m.slug} className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line bg-surface-2 px-5 py-3">
                <h3 className="font-semibold text-ink">{m.number}. {m.title}</h3>
                <span className="text-xs text-muted">{rows.filter((r) => r.done).length}/{rows.length} done</span>
              </div>
              <table className="w-full text-sm">
                <thead className="sr-only">
                  <tr><th>Concept</th><th>Read</th><th>Lab</th><th>Quiz</th></tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.concept.slug} className="border-t border-line first:border-t-0">
                      <td className="px-5 py-3">
                        <Link to={lessonPath(r.concept)} className="inline-flex min-h-8 items-center font-medium text-ink hover:text-primary">{r.concept.title}</Link>
                      </td>
                      <Cell ok={r.read} label="Read" />
                      <Cell ok={r.solved} label={r.hasSim ? 'Lab' : 'No lab'} />
                      <Cell ok={r.quizPerfect} label={quiz[r.concept.slug] ? `${quiz[r.concept.slug].correct}/${quiz[r.concept.slug].total}` : 'Quiz'} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          );
        })}
      </div>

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

function Cell({ ok, label }: { ok: boolean; label: string }) {
  return (
    <td className="w-24 px-3 py-3">
      <span className={`inline-flex items-center gap-1 text-xs font-medium ${ok ? 'text-accent-strong' : 'text-muted'}`}>
        {ok ? <CheckCircle2 className="size-4" aria-hidden /> : <Circle className="size-4" aria-hidden />} {label}
      </span>
    </td>
  );
}
