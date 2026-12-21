import { useEffect, useRef } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import { ArrowLeft, ArrowRight, Bookmark, CheckCircle2, Clock, FlaskConical, ListChecks } from 'lucide-react';
import { CONCEPT_BY_SLUG, neighbours } from '../data/catalog';
import { useModuleContent } from '../data/content/load';
import { MODULE_BY_SLUG } from '../data/modules';
import { LoadFailed, LessonSkeleton } from '../components/lesson/loading';
import { MobileSectionBar, SectionToc } from '../components/lesson/SectionNav';
import { RichLessonBody, tocFor } from '../components/lesson/RichLessonBody';
import { LevelBadge } from '../components/ui';
import { usePageTitle } from '../lib/pageTitle';
import { scrollToSection, useActiveSection } from '../lib/scrollSpy';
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
  const visit = useProgress((s) => s.visit);
  const [params, setParams] = useSearchParams();
  usePageTitle(concept && concept.moduleSlug === moduleSlug ? concept.title : 'Page not found');
  // The entries link to sections, so they appear once the content has loaded.
  const done = { read: status.read, sim: status.solved, quiz: status.quizAttempted };
  const toc = full && concept ? tocFor(concept.simId).map((t) => ({ id: t.id, label: t.label, done: done[t.kind] })) : [];
  const activeSection = useActiveSection(toc.map((t) => t.id), slug);
  const valid = Boolean(concept && concept.moduleSlug === moduleSlug);

  // Remember the lesson as soon as it is open, and the section once the learner has settled in one.
  useEffect(() => {
    if (valid) visit(slug, null);
  }, [valid, slug, visit]);
  useEffect(() => {
    if (!valid || !activeSection) return;
    const t = window.setTimeout(() => visit(slug, activeSection), 700);
    return () => window.clearTimeout(t);
  }, [valid, slug, activeSection, visit]);

  // "Continue learning" links carry ?resume=<section>. Only then is the reading position restored; opening a
  // lesson any other way never scrolls. The parameter is removed afterwards so a reload does not jump again.
  const resume = params.get('resume');
  // Removing ?resume re-runs the effect below; its follow-up correction must outlive that, but not the page.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const sectionIds = toc.map((t) => t.id).join('|');
  useEffect(() => {
    if (!resume || !sectionIds) return;
    const target = sectionIds.split('|').includes(resume) ? resume : null;
    // Deferred past this commit's effects: on a route change the layout resets the scroll position to the top in
    // its own effect, which runs after this one and would otherwise undo the restore.
    const timer = window.setTimeout(() => {
      if (target) {
        scrollToSection(target, { instant: true });
        // Images and diagrams above can still be sizing themselves; correct once if nothing has moved the page since.
        const y = window.scrollY;
        window.setTimeout(() => {
          if (mounted.current && Math.abs(window.scrollY - y) < 2) scrollToSection(target, { instant: true });
        }, 500);
      }
      setParams((p) => {
        p.delete('resume');
        return p;
      }, { replace: true });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [resume, sectionIds, setParams]);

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

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-muted">
        <Link to="/curriculum" className="inline-flex min-h-8 items-center hover:text-primary">Curriculum</Link>
        <span>/</span>
        <Link to={`/learn/${mod.slug}`} className="inline-flex min-h-8 items-center hover:text-primary">{mod.title}</Link>
        <span>/</span>
        <span className="text-ink">{concept.title}</span>
      </nav>

      {/* The reading column stops at 56rem: wide enough for the diagrams, narrow enough to read. */}
      <div className="mt-6 grid justify-center gap-10 lg:grid-cols-[minmax(0,56rem)_15rem]">
        <article className="min-w-0 space-y-8">
          <header>
            <div className="flex flex-wrap items-center gap-2">
              <LevelBadge level={concept.level} />
              <span className="flex items-center gap-1 text-xs text-muted"><Clock className="size-3.5" aria-hidden /> {concept.minutes} min</span>
              {status.done && <span className="flex items-center gap-1 text-xs font-semibold text-accent-strong"><CheckCircle2 className="size-3.5" aria-hidden /> {status.mastered ? 'Mastered' : 'Completed'}</span>}
              <button type="button" onClick={() => toggleBookmark(concept.slug)} aria-pressed={bookmarked} className={`ml-auto inline-flex min-h-8 items-center gap-1.5 rounded-control border px-2.5 py-1 text-xs font-semibold max-sm:min-h-11 ${bookmarked ? 'border-primary bg-primary-soft text-primary' : 'border-line text-muted hover:border-primary'}`}>
                <Bookmark className="size-3.5" fill={bookmarked ? 'currentColor' : 'none'} aria-hidden /> {bookmarked ? 'Bookmarked' : 'Bookmark'}
              </button>
            </div>
            <h1 className="mt-3 text-title text-ink sm:text-display">{concept.title}</h1>
            <p className="mt-3 max-w-[65ch] text-lead text-muted">{concept.summary}</p>
            {full && (
              // The hands-on parts sit far down a long lesson, so they are one press away from the top.
              <div className="mt-4 flex flex-wrap gap-2">
                {concept.simId && (
                  <button type="button" onClick={() => scrollToSection('simulation')} className="inline-flex min-h-11 items-center gap-2 rounded-control border px-4 text-sm font-semibold transition border-primary/50 bg-primary-soft text-primary hover:border-primary">
                    <FlaskConical className="size-4" aria-hidden /> Go to the lab
                  </button>
                )}
                <button type="button" onClick={() => scrollToSection('quiz')} className="inline-flex min-h-11 items-center gap-2 rounded-control border px-4 text-sm font-semibold transition border-line bg-surface text-ink hover:border-primary">
                  <ListChecks className="size-4" aria-hidden /> Go to the quiz
                </button>
              </div>
            )}
          </header>

          {toc.length > 0 && <MobileSectionBar entries={toc} activeId={activeSection} read={status.read} onMarkRead={() => markRead(concept.slug)} />}

          {full ? (
            <RichLessonBody key={full.concept.slug} concept={full.concept} lesson={full.lesson} Illustration={full.Illustration} takeawaysRef={takeawaysRef} />
          ) : failed ? (
            <LoadFailed />
          ) : (
            <LessonSkeleton />
          )}

          <nav aria-label="Lesson navigation" className="grid gap-3 border-t border-line pt-6 sm:grid-cols-2">
            {prev ? (
              <Link to={`/learn/${prev.moduleSlug}/${prev.slug}`} className="group rounded-panel border border-line p-4 hover:border-primary">
                <span className="flex items-center gap-1 text-xs text-muted"><ArrowLeft className="size-3.5" /> Previous</span>
                <span className="font-semibold text-ink group-hover:text-primary">{prev.title}</span>
              </Link>
            ) : <span />}
            {next && (
              <Link to={`/learn/${next.moduleSlug}/${next.slug}`} className="group rounded-panel border border-line p-4 text-right hover:border-primary">
                <span className="flex items-center justify-end gap-1 text-xs text-muted">Next <ArrowRight className="size-3.5" /></span>
                <span className="font-semibold text-ink group-hover:text-primary">{next.title}</span>
              </Link>
            )}
          </nav>
        </article>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <div className="rounded-panel border border-line bg-surface p-3" hidden={!toc.length}>
              <p className="mb-2 px-2 text-sm font-semibold text-ink">On this page</p>
              <SectionToc entries={toc} activeId={activeSection} />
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
