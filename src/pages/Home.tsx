import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, FlaskConical, Wrench } from 'lucide-react';
import { CheckoutLanesScene, QueueScene, ReplicationScene, ScalingScene } from '../components/illustrations/homeIllustrations';
import { LessonMeter, meterSummary } from '../components/learning/LessonMeter';
import { ModuleIcon } from '../components/ModuleIcon';
import { ACTIVITY_LABEL, describeContinue, RecommendationList } from '../components/progress/NextSteps';
import { Card, LevelBadge } from '../components/ui';
import { CONCEPTS, CONCEPT_BY_SLUG, conceptsForModule, type ConceptMeta } from '../data/catalog';
import { MODULES, MODULE_BY_SLUG } from '../data/modules';
import { lessonPath } from '../lib/lessonPath';
import { usePageTitle } from '../lib/pageTitle';
import { SIMS } from '../sims/registry';
import { moduleStatus, STATUS_LABEL, statusOf } from '../store/curriculum';
import { continueLearning, formatWhen, quizStats, recentActivity, recommendations, type ContinueTarget, type LearningState } from '../store/learning';
import { labProgress, summarizeProgress } from '../store/summary';
import { resolveLab, useLearning } from '../store/useLearning';

/** A lesson is always done in this order, so the steps are numbered. */
const STEPS = [
  { title: 'Real-life picture', text: 'Start with a scene you already know: checkout lanes, a cloakroom, a group chat.' },
  { title: 'The concept', text: 'See how the scene maps to the real mechanism, its trade-offs, and where the comparison breaks.' },
  { title: 'Lab challenge', text: 'Where there is a lab, change a live model until you meet a concrete goal.' },
  { title: 'Scenario quiz', text: 'Answer “what would you do?” questions, each with a worked explanation.' },
];

const FEATURED_SLUG = 'load-balancing';
const SIM_IDS = SIMS.map((s) => s.id);

/** The modules with their own drawing, shown first on the welcome page. */
const PICTURED: Record<string, { Scene: ComponentType; text: string }> = {
  scaling: { Scene: ScalingScene, text: 'Grow from one server to many: spread requests, add machines, and keep them interchangeable.' },
  databases: { Scene: ReplicationScene, text: 'Keep copies of data in step, split data that outgrows one machine, and choose how fresh reads must be.' },
  queues: { Scene: QueueScene, text: 'Let producers and consumers work at their own pace, and decide what happens when one falls behind.' },
};

const primaryButton = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-control bg-primary-fill px-5 text-sm font-semibold text-on-primary transition hover:bg-primary-fill-hover';

export function Home() {
  usePageTitle();
  const state = useLearning();
  const target = continueLearning(state, CONCEPTS);
  return target.kind === 'start' ? <Welcome state={state} /> : <Dashboard state={state} target={target} />;
}

/* ---------- First visit ---------- */

function Welcome({ state }: { state: LearningState }) {
  const first = CONCEPTS[0];
  const unpictured = MODULES.filter((m) => !PICTURED[m.slug]);
  return (
    <>
      <section className="hero-grid relative overflow-hidden border-b border-line">
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 md:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,26.5rem)] lg:py-16 xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
          <div>
            <h1 className="text-[2.25rem] leading-[1.06] font-extrabold tracking-tight text-ink min-[400px]:text-[2.6rem] sm:text-5xl lg:text-[3.4rem] xl:text-[3.75rem]">
              <span className="block">Understand</span>
              <span className="block">system design</span>
              <span className="text-gradient block">by living it</span>
            </h1>
            <p className="mt-5 max-w-[34rem] text-lead text-muted">
              Every one of the {CONCEPTS.length} concepts starts with a picture from everyday life, then shows the real mechanism and checks it with a quiz. {SIMS.length} hands-on labs and a system builder run in your browser.
            </p>
            <div className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <Link to={lessonPath(first)} className={primaryButton}>
                Start learning <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link to="/curriculum" className="inline-flex min-h-12 items-center justify-center rounded-control border border-line bg-surface px-5 text-sm font-semibold text-ink transition hover:border-primary hover:text-primary">
                Browse the curriculum
              </Link>
            </div>
            <p className="mt-3 text-sm text-muted">Begins with {first.title}, about {first.minutes} minutes. Free, and no account needed.</p>
          </div>
          <FeaturedLesson />
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-14 sm:px-6">
        {Object.keys(state.bookmarks).length > 0 && <Bookmarks bookmarks={state.bookmarks} />}

        <section aria-labelledby="how-heading">
          <h2 id="how-heading" className="text-title text-ink">How a lesson works</h2>
          <ol className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="border-t-2 border-primary/30 pt-3">
                <h3 className="font-semibold text-ink">
                  <span className="mr-2 text-primary">{i + 1}.</span>
                  {s.title}
                </h3>
                <p className="mt-1 text-sm text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="curriculum-heading">
          <h2 id="curriculum-heading" className="text-title text-ink">{MODULES.length} modules, from one server to global systems</h2>
          {/* Below lg each card puts its drawing beside the text, so the drawing stays big enough for its names. */}
          <ul className="mt-5 grid gap-5 lg:grid-cols-3">
            {Object.entries(PICTURED).map(([slug, { Scene, text }]) => (
              <li key={slug}>
                <Link to={`/learn/${slug}`} className="group flex h-full flex-col overflow-hidden rounded-panel border border-line bg-surface shadow-card transition hover:border-primary/50 sm:max-lg:flex-row">
                  <span className="block border-b border-line bg-surface-2/70 px-4 pt-2 sm:max-lg:flex sm:max-lg:w-88 sm:max-lg:shrink-0 sm:max-lg:items-center sm:max-lg:border-r sm:max-lg:border-b-0 sm:max-lg:py-3 sm:max-lg:[&>span]:w-full">
                    <Scene />
                  </span>
                  <span className="flex flex-1 flex-col p-4">
                    <span className="text-heading text-ink group-hover:text-primary">{MODULE_BY_SLUG[slug].title}</span>
                    <span className="mt-1 text-sm text-muted">{text}</span>
                    <span className="mt-auto pt-3 text-meta text-muted">{moduleSize(slug)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-5 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
            {unpictured.map((m) => (
              <li key={m.slug} className="border-t border-line">
                <Link to={`/learn/${m.slug}`} className="group flex min-h-16 items-center gap-3 py-2">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
                    <ModuleIcon name={m.icon} />
                  </span>
                  <span>
                    <span className="block font-semibold text-ink group-hover:text-primary">{m.title}</span>
                    <span className="block text-meta text-muted">{moduleSize(m.slug)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <Practice />
      </div>
    </>
  );
}

function moduleSize(slug: string) {
  const list = conceptsForModule(slug);
  const labs = list.filter((c) => c.simId).length;
  return `${list.length} lessons, ${labs === 0 ? 'no labs' : labs === 1 ? '1 lab' : `${labs} labs`}`;
}

/** Load balancing is the featured lesson: its supermarket picture introduces the whole site. */
function FeaturedLesson() {
  const c = CONCEPT_BY_SLUG[FEATURED_SLUG];
  return (
    <Card className="overflow-hidden">
      <div className="px-5 pt-4 pb-3 sm:px-6">
        <h2 className="text-heading text-ink">
          <Link to={lessonPath(c)} className="inline-flex min-h-8 items-center hover:text-primary">{c.title}</Link>
        </h2>
        <p className="text-sm font-semibold text-accent-strong">{c.analogy.title}</p>
        <p className="mt-1 flex items-center gap-3 text-meta text-muted">
          <LevelBadge level={c.level} />
          <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden /> {c.minutes} min</span>
        </p>
      </div>
      <div className="border-y border-line bg-surface-2/70 px-2 sm:px-4">
        <CheckoutLanesScene />
      </div>
      <div className="px-5 py-4 sm:px-6">
        <p className="line-clamp-2 text-sm leading-relaxed text-ink/85">{c.analogy.story}</p>
        <ul aria-label="The picture and what it stands for" className="mt-3 grid gap-1 text-meta">
          {c.analogy.mapping.slice(0, 3).map(([a, b]) => (
            <li key={a} className="grid grid-cols-[minmax(0,1.4fr)_auto_minmax(0,1fr)] items-center gap-2">
              <span className="truncate text-muted" title={a}>{a}</span>
              <ArrowRight className="size-3.5 text-muted" aria-label="stands for" />
              <span className="truncate font-medium text-primary">{b}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

/* ---------- Returning learner ---------- */

function Dashboard({ state, target }: { state: LearningState; target: ContinueTarget<ConceptMeta> }) {
  const overall = summarizeProgress(state, CONCEPTS);
  const labs = labProgress(state.solved, SIM_IDS);
  const quizzes = quizStats(state, CONCEPTS);
  const go = describeContinue(target);
  const steps = recommendations(state, CONCEPTS, { limit: 4, exclude: [target.concept.slug] });
  const activity = recentActivity(state, CONCEPTS, resolveLab, 5);

  const metrics = [
    { label: 'Lessons completed', value: overall.done, total: overall.total, note: 'Read, lab solved and quiz taken' },
    { label: 'Lessons mastered', value: overall.masteredCount, total: overall.total, note: 'Completed with full marks' },
    { label: 'Labs solved', value: labs.done, total: labs.total, note: `${overall.readCount} lessons read so far` },
    { label: 'Quizzes taken', value: quizzes.attempted, total: quizzes.total, note: quizzes.attempted ? `${quizzes.averagePercent}% average best score` : 'None taken yet' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-title text-ink sm:text-display">Welcome back</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-labelledby="continue-heading" className="self-start rounded-panel border border-primary/40 bg-surface p-5 shadow-card sm:p-6">
          <h2 id="continue-heading" className="text-heading text-ink sm:text-title">{go.heading}</h2>
          <p className="mt-1 text-sm text-muted">{go.detail}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link to={go.to} className={primaryButton}>
              {go.action} <ArrowRight className="size-4" aria-hidden />
            </Link>
            {target.kind !== 'complete' && <span className="text-meta text-muted">{target.concept.minutes} min lesson</span>}
          </div>
          {target.kind !== 'complete' && (
            <div className="mt-5 border-t border-line pt-4">
              <p className="text-sm font-semibold text-accent-strong">Picture it: {target.concept.analogy.title}</p>
              <p className="mt-1 max-w-2xl text-sm text-ink/85">{target.concept.analogy.story}</p>
            </div>
          )}
        </section>

        <section aria-labelledby="next-heading" className="rounded-panel border border-line bg-surface p-4 shadow-card">
          <h2 id="next-heading" className="mb-3 text-heading text-ink">Next and to revise</h2>
          {steps.length > 0 ? (
            <RecommendationList items={steps} />
          ) : (
            <p className="text-sm text-muted">
              {overall.masteredCount === overall.total ? 'You have mastered every lesson.' : 'Nothing else to suggest yet. Finish the lesson you are on and your next steps will appear here.'}
            </p>
          )}
        </section>
      </div>

      <section aria-labelledby="progress-heading" className="mt-6 rounded-panel border border-line bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h2 id="progress-heading" className="text-heading text-ink">Your progress</h2>
          <Link to="/progress" className="inline-flex min-h-8 items-center text-sm font-semibold text-primary hover:underline">All progress and backup</Link>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4">
          {metrics.map((x) => (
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
      </section>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-6">
        <section aria-labelledby="modules-heading">
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <h2 id="modules-heading" className="text-heading text-ink">Your modules</h2>
            <Link to="/curriculum" className="inline-flex min-h-8 items-center text-sm font-semibold text-primary hover:underline">Full curriculum</Link>
          </div>
          <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
            {MODULES.map((m) => (
              <ModuleProgressItem key={m.slug} slug={m.slug} state={state} current={target.kind !== 'complete' && target.concept.moduleSlug === m.slug} />
            ))}
          </ul>
          <p className="mt-3 text-meta text-muted">One segment per lesson: green is completed, half purple is in progress.</p>
        </section>

        <div className="space-y-10">
          <section aria-labelledby="activity-heading">
            <h2 id="activity-heading" className="text-heading text-ink">Recent activity</h2>
            {activity.length === 0 ? (
              <p className="mt-2 text-sm text-muted">Nothing recorded yet. Mark a lesson as read, solve a lab or take a quiz and it will show here.</p>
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
          </section>
          <Bookmarks bookmarks={state.bookmarks} />
        </div>
      </div>

      <div className="mt-12">
        <Practice />
      </div>
    </div>
  );
}

function ModuleProgressItem({ slug, state, current }: { slug: string; state: LearningState; current: boolean }) {
  const m = MODULE_BY_SLUG[slug];
  const statuses = conceptsForModule(slug).map((c) => statusOf(state, c));
  return (
    <li className="border-t border-line">
      <Link to={`/learn/${slug}`} aria-current={current ? 'step' : undefined} className="group block py-3">
        <span className="flex items-baseline justify-between gap-2">
          <span className="font-semibold text-ink group-hover:text-primary">{m.title}</span>
          <span className={`shrink-0 text-meta ${current ? 'font-semibold text-primary' : 'text-muted'}`}>{current ? 'You are here' : STATUS_LABEL[moduleStatus(statuses)]}</span>
        </span>
        <LessonMeter statuses={statuses} className="mt-1.5" />
        <span className="mt-1 block text-meta text-muted" aria-hidden>{meterSummary(statuses).text}</span>
      </Link>
    </li>
  );
}

/* ---------- Shared ---------- */

function Bookmarks({ bookmarks }: { bookmarks: Record<string, number> }) {
  const list = Object.keys(bookmarks).map((slug) => CONCEPT_BY_SLUG[slug]).filter(Boolean);
  return (
    <section aria-labelledby="bookmarks-heading">
      <h2 id="bookmarks-heading" className="text-heading text-ink">Bookmarks</h2>
      {list.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Use the Bookmark button on any lesson to save it for revision.</p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {list.map((c) => (
            <li key={c.slug}>
              <Link to={lessonPath(c)} className="inline-flex min-h-9 items-center rounded-control border border-line px-3 text-sm font-medium text-ink hover:border-primary hover:text-primary">{c.title}</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Practice() {
  const items = [
    { to: '/playground', icon: FlaskConical, title: 'Playground', text: `All ${SIMS.length} labs in one place, good for a quick revision session.` },
    { to: '/build', icon: Wrench, title: 'Build a system', text: 'Combine caches, replicas and queues to survive a launch or a flash sale, on a budget.' },
  ];
  return (
    <ul aria-label="Practice" className="grid gap-x-6 sm:grid-cols-2">
      {items.map((x) => (
        <li key={x.to} className="border-t border-line">
          <Link to={x.to} className="group flex items-start gap-3 py-4">
            <x.icon className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden />
            <span>
              <span className="block font-semibold text-ink group-hover:text-primary">{x.title}</span>
              <span className="block text-sm text-muted">{x.text}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
