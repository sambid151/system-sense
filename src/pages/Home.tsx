import type { ComponentType, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock, FlaskConical, Lightbulb, ListChecks, Wrench } from 'lucide-react';
import { MODULES, MODULE_BY_SLUG } from '../data/modules';
import { CONCEPTS, CONCEPT_BY_SLUG, conceptsForModule } from '../data/catalog';
import { SIMS } from '../sims/registry';
import { ModuleIcon } from '../components/ModuleIcon';
import { ButtonLink, Card, LevelBadge, ProgressRing, SectionHeading } from '../components/ui';
import { CheckoutLanesScene, QueueScene, ReplicationScene, ScalingScene } from '../components/illustrations/homeIllustrations';
import { ContinueCard, describeContinue, RecommendationList } from '../components/progress/NextSteps';
import { sectionLabel } from '../components/lesson/RichLessonBody';
import { lessonPath } from '../lib/lessonPath';
import { usePageTitle } from '../lib/pageTitle';
import { continueLearning, recommendations } from '../store/learning';
import { useLearning } from '../store/useLearning';
import { useOverallProgress } from '../store/useOverallProgress';
import { labProgress } from '../store/summary';

const STEPS = [
  { icon: Lightbulb, title: 'Real-life analogy', text: 'Start with a scene you already know: checkout lanes, a cloakroom, a group chat.' },
  { icon: BookOpen, title: 'The concept', text: 'Map the analogy to the real mechanism, its trade-offs, and where the analogy breaks.' },
  { icon: FlaskConical, title: 'Simulation challenge', text: 'Change the settings of a live model until you meet a concrete goal.' },
  { icon: ListChecks, title: 'Scenario quiz', text: 'Three “what would you do?” questions, each with a worked explanation.' },
];

const FEATURED_SLUG = 'load-balancing';
const SIM_IDS = SIMS.map((s) => s.id);

/** The three starting paths on the home page; every concept links to a real lesson. */
const PATHS: { module: string; Scene: ComponentType; text: string; concepts: [slug: string, label: string][] }[] = [
  {
    module: 'scaling',
    Scene: ScalingScene,
    text: 'Grow from one server to many: spread requests, add machines, and keep them interchangeable.',
    concepts: [
      ['vertical-vs-horizontal', 'Horizontal and vertical scaling'],
      ['load-balancing', 'Load balancing'],
      ['reverse-proxy', 'Reverse proxy'],
      ['autoscaling', 'Autoscaling'],
    ],
  },
  {
    module: 'databases',
    Scene: ReplicationScene,
    text: 'Keep copies of data in step, split data that outgrows one machine, and choose how fresh reads must be.',
    concepts: [
      ['replication-lag', 'Replication'],
      ['partitioning', 'Sharding'],
      ['consistency-models', 'Consistency'],
      ['quorums', 'Quorums'],
    ],
  },
  {
    module: 'queues',
    Scene: QueueScene,
    text: 'Let producers and consumers work at their own pace, and decide what happens when one falls behind.',
    concepts: [
      ['queues-as-buffers', 'Message queues'],
      ['partitioned-logs', 'Kafka-style logs'],
      ['pub-sub', 'Pub/Sub'],
      ['load-shedding', 'Backpressure'],
    ],
  },
];

export function Home() {
  usePageTitle();
  const overall = useOverallProgress();
  const state = useLearning();
  const labs = labProgress(state.solved, SIM_IDS);
  const target = continueLearning(state, CONCEPTS);
  const resume = target.concept;
  const go = describeContinue(target);
  const steps = recommendations(state, CONCEPTS, { limit: 3, exclude: [resume.slug] });
  const where = target.kind === 'resume' ? sectionLabel(target.section) : null;

  return (
    <>
      <section className="hero-grid relative overflow-hidden border-b border-line">
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pt-10 pb-14 sm:px-6 md:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,26.5rem)] lg:gap-10 lg:pt-14 lg:pb-16 xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
          <div className="animate-fade-up">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-strong">
              <Lightbulb className="size-3.5" aria-hidden /> Every concept starts with everyday life
            </p>
            <h1 className="text-[2.25rem] leading-[1.06] font-extrabold tracking-tight text-ink min-[400px]:text-[2.6rem] sm:text-5xl lg:text-[3.4rem] xl:text-[3.75rem]">
              <span className="block">Understand</span>
              <span className="block">system design</span>
              <span className="text-gradient block">by living it</span>
            </h1>
            <p className="mt-5 max-w-[34rem] text-base leading-relaxed text-muted sm:text-lg">
              {CONCEPTS.length} concepts, each explained with a real-life analogy and checked with a quiz. {SIMS.length} hands-on labs and a system builder run in your browser.
            </p>
            <div className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <HeroLink to={go.to} primary>
                {go.action} <ArrowRight className="size-4" aria-hidden />
              </HeroLink>
              <HeroLink to="/curriculum">Browse the curriculum</HeroLink>
              <HeroLink to="/playground">Open a lab</HeroLink>
            </div>
            <p className="mt-4 text-sm text-muted">
              {target.kind === 'complete' ? (
                'You have finished every lesson.'
              ) : (
                <>
                  {target.kind === 'start' ? 'Begins with' : target.kind === 'next' ? 'Up next:' : 'Picks up at'}{' '}
                  <Link to={go.to} className="font-medium text-primary hover:underline">{resume.title}</Link>
                  {where && <span> · {where}</span>}
                </>
              )}
            </p>
            <dl className="mt-8 grid max-w-md grid-cols-3 gap-3 border-t border-line pt-6">
              {[
                [CONCEPTS.length, 'Concepts'],
                [SIMS.length, 'Hands-on labs'],
                [MODULES.length, 'Modules'],
              ].map(([n, label]) => (
                <div key={label}>
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="font-mono text-2xl font-bold text-ink">{n}</dd>
                </div>
              ))}
            </dl>
          </div>

          <FeaturedLesson resumeSlug={resume.slug} done={overall.done} total={overall.total} fraction={overall.fraction} labs={labs} />
        </div>
      </section>

      {target.kind !== 'start' && (
        <section className="border-b border-line bg-surface-2/60">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
            <SectionHeading eyebrow="Your next steps" title="Pick up where you left off">
              Suggested from your own results: unfinished labs and quizzes, and anything you did not score full marks on.
            </SectionHeading>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
              <ContinueCard target={target} />
              <Card className="p-5">
                <h3 className="font-semibold text-ink">Recommended next</h3>
                {steps.length > 0 ? (
                  <div className="mt-3"><RecommendationList items={steps} /></div>
                ) : (
                  <p className="mt-1 text-sm text-muted">
                    {target.kind === 'complete' ? 'Nothing left to suggest: every lesson, lab and quiz is done.' : 'Nothing else to suggest yet. Finish the lesson you are on and your next steps will appear here.'}
                  </p>
                )}
                <p className="mt-4 text-sm"><Link to="/progress" className="inline-flex min-h-8 items-center font-medium text-primary hover:underline">See all of your progress</Link></p>
              </Card>
            </div>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
        <SectionHeading eyebrow="Explore next" title="Three places to start">
          Each path opens a module of lessons. Every lesson starts with an everyday picture, then the real mechanism, then a lab or a quiz.
        </SectionHeading>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {PATHS.map((path) => (
            <PathCard key={path.module} {...path} />
          ))}
        </div>
      </section>

      <section className="border-t border-line bg-surface-2/60">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
          <SectionHeading eyebrow="How it works" title="Four steps for every concept">
            Read, connect, play, then prove it. A concept counts as done when you have read it, solved its lab and got every quiz question right.
          </SectionHeading>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <Card key={s.title} className="p-5">
                <div className="flex items-center gap-3">
                  <span className={`flex size-10 items-center justify-center rounded-xl ${i % 2 ? 'bg-primary-soft text-primary' : 'bg-accent-soft text-accent-strong'}`}>
                    <s.icon className="size-5" aria-hidden />
                  </span>
                  <span className="font-mono text-xs text-muted">Step {i + 1}</span>
                </div>
                <h3 className="mt-4 font-semibold text-ink">{s.title}</h3>
                <p className="mt-1 text-sm text-muted">{s.text}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-line">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
          <SectionHeading eyebrow="Curriculum" title="Ten modules, from one server to global systems" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m) => (
              <ModuleTile key={m.slug} slug={m.slug} />
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-16">
        <Card className="p-6">
          <FlaskConical className="size-6 text-primary" aria-hidden />
          <h3 className="mt-3 text-xl font-bold text-ink">Playground</h3>
          <p className="mt-1 text-muted">All {SIMS.length} simulations in one place, each with its own challenge. Good for a quick revision session.</p>
          <div className="mt-4"><ButtonLink to="/playground" variant="secondary">Open the playground</ButtonLink></div>
        </Card>
        <Card className="p-6">
          <Wrench className="size-6 text-accent-strong" aria-hidden />
          <h3 className="mt-3 text-xl font-bold text-ink">Build a system</h3>
          <p className="mt-1 text-muted">Combine a CDN, load balancers, caches, replicas and queues to survive a launch, a flash sale or breaking news, on a budget.</p>
          <div className="mt-4"><ButtonLink to="/build" variant="secondary">Start building</ButtonLink></div>
        </Card>
      </section>
    </>
  );
}

/** Hero button: full width and 48px tall on phones, so it is easy to tap. */
function HeroLink({ to, primary, children }: { to: string; primary?: boolean; children: ReactNode }) {
  const tone = primary
    ? 'bg-primary-fill text-on-primary shadow-[0_8px_20px_-8px_rgb(124_58_237/0.6)] hover:bg-primary-fill-hover'
    : 'border border-line bg-surface text-ink hover:border-primary hover:text-primary';
  return (
    <Link to={to} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition sm:min-h-11 xl:px-5 ${tone}`}>
      {children}
    </Link>
  );
}

interface FeaturedProps {
  resumeSlug: string;
  done: number;
  total: number;
  fraction: number;
  labs: { done: number; total: number };
}

/** Load balancing is always the featured lesson: its supermarket analogy introduces the whole site. */
function FeaturedLesson({ resumeSlug, done, total, fraction, labs }: FeaturedProps) {
  const c = CONCEPT_BY_SLUG[FEATURED_SLUG];
  const finished = useOverallProgress([FEATURED_SLUG]).done > 0;
  const label = finished ? 'Featured lesson' : resumeSlug === FEATURED_SLUG ? 'Up next' : 'Start here';

  return (
    <Card className="animate-fade-up overflow-hidden [animation-delay:120ms]">
      <div className="px-5 pt-5 pb-4 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold tracking-widest text-primary uppercase">{label}</p>
          <div className="flex items-center gap-2 text-xs text-muted">
            <LevelBadge level={c.level} />
            <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden /> {c.minutes} min</span>
          </div>
        </div>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">{c.title}</h2>
        <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-accent-strong">
          <Lightbulb className="size-4" aria-hidden /> {c.analogy.title}
        </p>
      </div>

      <div className="border-y border-line bg-surface-2/70 px-2 sm:px-4">
        <CheckoutLanesScene />
      </div>

      <div className="px-5 py-4 sm:px-6">
        <p className="line-clamp-2 text-sm leading-relaxed text-ink/85">{c.analogy.story}</p>
        <p className="mt-3 text-xs font-semibold tracking-wider text-muted uppercase">In the system</p>
        <ul className="mt-1.5 grid gap-1 text-[13px]">
          {c.analogy.mapping.slice(0, 3).map(([a, b]) => (
            <li key={a} className="grid grid-cols-[minmax(0,1.4fr)_auto_minmax(0,1fr)] items-center gap-2">
              <span className="truncate text-muted" title={a}>{a}</span>
              <ArrowRight className="size-3.5 text-muted" aria-hidden />
              <span className="truncate font-medium text-primary">{b}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface-2/40 px-5 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <ProgressRing value={fraction} label={`${done} of ${total} concepts done`} />
          <div className="text-sm">
            <p className="font-semibold text-ink">{done} of {total} concepts done</p>
            <p className="text-muted">{labs.done} of {labs.total} labs solved</p>
          </div>
        </div>
        <Link to={lessonPath(c)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary-soft px-4 text-sm font-semibold text-primary transition hover:bg-primary-fill hover:text-on-primary">
          Open lesson <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </Card>
  );
}

function PathCard({ module, Scene, text, concepts }: (typeof PATHS)[number]) {
  const m = MODULE_BY_SLUG[module];
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition hover:-translate-y-0.5 hover:border-primary/40">
      <div className="border-b border-line bg-surface-2/70 px-4 pt-2">
        <Scene />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="font-mono text-xs text-muted">Module {String(m.number).padStart(2, '0')}</p>
        <h3 className="text-lg font-semibold text-ink">{m.title}</h3>
        <p className="mt-1 text-sm text-muted">{text}</p>
        <ul className="mt-4 flex flex-wrap gap-2" aria-label={`Lessons in ${m.title}`}>
          {concepts.map(([slug, label]) => {
            const c = CONCEPT_BY_SLUG[slug];
            return (
              <li key={slug}>
                <Link to={lessonPath(c)} className="inline-flex min-h-8 items-center rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink transition hover:border-accent hover:text-accent-strong">
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
        <Link to={`/learn/${module}`} className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-primary hover:underline">
          Explore the module <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </article>
  );
}

function ModuleTile({ slug }: { slug: string }) {
  const m = MODULES.find((x) => x.slug === slug)!;
  const concepts = conceptsForModule(slug);
  const progress = useOverallProgress(concepts.map((c) => c.slug));
  return (
    <Link to={`/learn/${slug}`} className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-primary/50">
      <div className="flex items-start justify-between">
        <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <ModuleIcon name={m.icon} />
        </span>
        <ProgressRing value={progress.fraction} size={40} label={`${progress.done} of ${progress.total} concepts done`} />
      </div>
      <p className="mt-4 font-mono text-xs text-muted">Module {String(m.number).padStart(2, '0')}</p>
      <h3 className="text-lg font-semibold text-ink group-hover:text-primary">{m.title}</h3>
      <p className="mt-1 text-sm text-muted">{m.blurb}</p>
      <ul className="mt-auto space-y-1 pt-4 text-xs text-muted">
        {concepts.map((c) => (
          <li key={c.slug} className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-accent" /> {c.title}
          </li>
        ))}
      </ul>
    </Link>
  );
}
