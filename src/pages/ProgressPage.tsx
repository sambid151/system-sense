import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, Circle, FlaskConical, ListChecks, RotateCcw, Trophy } from 'lucide-react';
import { MODULES } from '../data/modules';
import { CONCEPT_BY_SLUG } from '../data/catalog';
import { SCENARIOS } from '../lib/buildModel';
import { Card, ProgressRing } from '../components/ui';
import { useProgress } from '../store/progress';
import { useOverallProgress } from '../store/useOverallProgress';

export function ProgressPage() {
  const overall = useOverallProgress();
  const solved = useProgress((s) => s.solved);
  const quiz = useProgress((s) => s.quiz);
  const bookmarks = useProgress((s) => s.bookmarks);
  const reset = useProgress((s) => s.reset);
  const [confirming, setConfirming] = useState(false);

  const stats = [
    { icon: BookOpen, label: 'Lessons read', value: overall.readCount },
    { icon: FlaskConical, label: 'Labs solved', value: overall.solvedCount, total: overall.labTotal },
    { icon: ListChecks, label: 'Perfect quizzes', value: overall.quizCount },
    { icon: Trophy, label: 'Build scenarios', value: SCENARIOS.filter((s) => solved[`build:${s.id}`]).length, total: SCENARIOS.length },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="mb-8 flex flex-wrap items-center gap-6">
        <ProgressRing value={overall.fraction} size={84} />
        <div className="flex-1">
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">Your progress</p>
          <h1 className="text-3xl font-bold tracking-tight text-ink">{overall.done} of {overall.total} concepts complete</h1>
          <p className="text-muted">Saved in this browser only. Clearing site data resets it.</p>
        </div>
      </header>

      <div className="mb-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <s.icon className="size-5 text-primary" aria-hidden />
            <p className="mt-3 font-mono text-3xl font-bold text-ink">
              {s.value}
              <span className="text-base text-muted">/{s.total ?? overall.total}</span>
            </p>
            <p className="text-sm text-muted">{s.label}</p>
          </Card>
        ))}
      </div>

      <Card className="mb-10 p-5">
        <h2 className="font-semibold text-ink">Bookmarked concepts</h2>
        {Object.keys(bookmarks).length === 0 ? (
          <p className="mt-1 text-sm text-muted">Nothing yet. Use the Bookmark button on any lesson to save it for revision.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {Object.keys(bookmarks).map((slug) => {
              const c = CONCEPT_BY_SLUG[slug];
              return c ? (
                <li key={slug}>
                  <Link to={`/learn/${c.moduleSlug}/${c.slug}`} className="inline-block rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink hover:border-primary hover:text-primary">{c.title}</Link>
                </li>
              ) : null;
            })}
          </ul>
        )}
      </Card>

      <div className="space-y-6">
        {MODULES.map((m) => {
          const rows = overall.statuses.filter((s) => s.concept.moduleSlug === m.slug);
          return (
            <Card key={m.slug} className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line bg-surface-2 px-5 py-3">
                <h2 className="font-semibold text-ink">{m.number}. {m.title}</h2>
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
                        <Link to={`/learn/${r.concept.moduleSlug}/${r.concept.slug}`} className="font-medium text-ink hover:text-primary">{r.concept.title}</Link>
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

      <div className="mt-10 rounded-2xl border border-line p-5">
        {confirming ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-ink">This deletes all saved progress in this browser. It cannot be undone.</p>
            <button type="button" onClick={() => { reset(); setConfirming(false); }} className="rounded-lg bg-danger px-3 py-1.5 text-sm font-medium text-white">Yes, reset everything</button>
            <button type="button" onClick={() => setConfirming(false)} className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink">Cancel</button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-danger">
            <RotateCcw className="size-4" /> Reset progress
          </button>
        )}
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
