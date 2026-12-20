import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import { ArrowLeft, ArrowRight, Bookmark, CheckCircle2, Circle, Clock } from 'lucide-react';
import { CONCEPT_BY_SLUG, neighbours } from '../data/catalog';
import { useModuleContent } from '../data/content/load';
import { MODULE_BY_SLUG } from '../data/modules';
import { LoadFailed, LessonSkeleton } from '../components/lesson/loading';
import { RichLessonBody, tocFor } from '../components/lesson/RichLessonBody';
import { LevelBadge } from '../components/ui';
import { conceptStatus, useProgress } from '../store/progress';
import { NotFound } from './NotFound';

export function LessonPage() {
  const { moduleSlug = '', slug = '' } = useParams();
  const concept = CONCEPT_BY_SLUG[slug];
  const { content, failed } = useModuleContent(concept?.moduleSlug);
  const full = content?.[slug];
  const markRead = useProgress((s) => s.markRead);
  const status = useProgress(useShallow((s) => conceptStatus(s, slug, concept?.simId)));
  const takeawaysRef = useRef<HTMLDivElement>(null);
  const bookmarked = useProgress((s) => Boolean(s.bookmarks[slug]));
  const toggleBookmark = useProgress((s) => s.toggleBookmark);

  // Reaching the key takeaways counts as having read the lesson.
  useEffect(() => {
    const el = takeawaysRef.current;
    if (!el || !full) return;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && markRead(full.concept.slug), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, [full, markRead]);

  if (!concept || concept.moduleSlug !== moduleSlug) return <NotFound />;
  const mod = MODULE_BY_SLUG[concept.moduleSlug];
  const { prev, next } = neighbours(concept.slug);
  const done = { read: status.read, sim: status.solved, quiz: status.quizPerfect };
  // The entries link to sections, so they appear once the content has loaded.
  const toc = full ? tocFor(concept.simId).map((t) => ({ ...t, done: done[t.kind] })) : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-muted">
        <Link to="/curriculum" className="hover:text-primary">Curriculum</Link>
        <span>/</span>
        <Link to={`/learn/${mod.slug}`} className="hover:text-primary">{mod.title}</Link>
        <span>/</span>
        <span className="text-ink">{concept.title}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_240px]">
        <article className="min-w-0 space-y-10">
          <header>
            <div className="flex flex-wrap items-center gap-2">
              <LevelBadge level={concept.level} />
              <span className="flex items-center gap-1 text-xs text-muted"><Clock className="size-3.5" aria-hidden /> {concept.minutes} min</span>
              {status.done && <span className="flex items-center gap-1 text-xs font-semibold text-accent-strong"><CheckCircle2 className="size-3.5" aria-hidden /> Completed</span>}
              <button type="button" onClick={() => toggleBookmark(concept.slug)} aria-pressed={bookmarked} className={`ml-auto inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${bookmarked ? 'border-primary bg-primary-soft text-primary' : 'border-line text-muted hover:border-primary'}`}>
                <Bookmark className="size-3.5" fill={bookmarked ? 'currentColor' : 'none'} aria-hidden /> {bookmarked ? 'Bookmarked' : 'Bookmark'}
              </button>
            </div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{concept.title}</h1>
            <p className="mt-3 max-w-3xl text-lg text-muted">{concept.summary}</p>
          </header>

          {full ? (
            <RichLessonBody key={full.concept.slug} concept={full.concept} lesson={full.lesson} Illustration={full.Illustration} takeawaysRef={takeawaysRef} />
          ) : failed ? (
            <LoadFailed />
          ) : (
            <LessonSkeleton />
          )}

          <nav aria-label="Lesson navigation" className="grid gap-3 border-t border-line pt-6 sm:grid-cols-2">
            {prev ? (
              <Link to={`/learn/${prev.moduleSlug}/${prev.slug}`} className="group rounded-2xl border border-line p-4 hover:border-primary">
                <span className="flex items-center gap-1 text-xs text-muted"><ArrowLeft className="size-3.5" /> Previous</span>
                <span className="font-semibold text-ink group-hover:text-primary">{prev.title}</span>
              </Link>
            ) : <span />}
            {next && (
              <Link to={`/learn/${next.moduleSlug}/${next.slug}`} className="group rounded-2xl border border-line p-4 text-right hover:border-primary">
                <span className="flex items-center justify-end gap-1 text-xs text-muted">Next <ArrowRight className="size-3.5" /></span>
                <span className="font-semibold text-ink group-hover:text-primary">{next.title}</span>
              </Link>
            )}
          </nav>
        </article>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <div className="rounded-2xl border border-line bg-surface p-4" hidden={!toc.length}>
              <p className="mb-2 text-xs font-semibold tracking-widest text-muted uppercase">On this page</p>
              <ul className="space-y-1">
                {toc.map((t) => (
                  <li key={t.id}>
                    <a href={`#${t.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(t.id)?.scrollIntoView({ behavior: 'smooth' }); }} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-ink hover:bg-surface-2">
                      {t.done ? <CheckCircle2 className="size-4 text-accent-strong" aria-label="done" /> : <Circle className="size-4 text-muted" aria-label="not done" />}
                      {t.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            {!status.read && (
              <button type="button" onClick={() => markRead(concept.slug)} className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm font-medium text-ink hover:border-primary">
                Mark as read
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
