/**
 * The building blocks of a lesson, assembled in RichLessonBody.
 */
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, HelpCircle, ListChecks, TriangleAlert } from 'lucide-react';
import type { ComponentType, Ref } from 'react';
import type { Concept, RichLesson } from '../../types';
import { CONCEPT_BY_SLUG } from '../../data/catalog';
import { SimFrame } from '../SimFrame';
import { Quiz } from '../Quiz';
import { RichText } from '../RichText';
import { Bullets, Panel, Section } from './parts';

export function EverydayAnalogy({ concept, lesson, Illustration }: { concept: Concept; lesson: RichLesson; Illustration: ComponentType }) {
  const { everyday } = lesson;
  return (
    <>
      <Panel title={concept.analogy.title} className="border-accent/30 bg-accent-soft">
        <Bullets items={everyday.scenario} tone="accent" />
      </Panel>
      <Illustration />
      <div className="overflow-x-auto rounded-panel border border-line">
        <table className="w-full text-left text-sm max-sm:[&_td]:px-2 max-sm:[&_th]:px-2">
          <thead className="bg-surface-2 text-meta text-muted">
            <tr>
              <th scope="col" className="w-12 px-4 py-3">#</th>
              <th scope="col" className="px-4 py-3">Real life</th>
              <th scope="col" className="px-4 py-3">System design</th>
            </tr>
          </thead>
          <tbody>
            {everyday.mapping.map(([real, tech, num]) => (
              <tr key={real} className="border-t border-line">
                <td className="px-4 py-3">
                  <span className="flex size-6 items-center justify-center rounded-full bg-primary-fill text-xs font-bold text-on-primary">{num}</span>
                </td>
                <td className="px-4 py-3 text-ink">{real}</td>
                <td className="px-4 py-3 font-semibold text-primary">{tech}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Why the analogy helps">
          <p className="text-[15px] leading-relaxed text-ink/90 sm:text-body">{everyday.why}</p>
        </Panel>
        <Panel className="border-warn/40 bg-warn/5">
          <h3 className="mb-3 flex items-center gap-2 font-semibold text-ink"><TriangleAlert className="size-4 text-warn" aria-hidden /> Where real systems differ</h3>
          <Bullets items={everyday.differs} />
        </Panel>
      </div>
    </>
  );
}

export function WhyNeed({ why }: { why: RichLesson['whyNeed'] }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {([['Without it', why.before, 'danger'], ['At scale', why.atScale, 'primary'], ['What you gain', why.benefits, 'accent']] as const).map(([title, items, tone]) => (
        <div key={title}>
          <h3 className="mb-2 font-semibold text-ink">{title}</h3>
          <Bullets items={[...items]} tone={tone} />
        </div>
      ))}
    </div>
  );
}

export function Components({ items }: { items: RichLesson['components'] }) {
  return (
    <Panel title="Important components">
      <dl className="grid gap-3 sm:grid-cols-2">
        {items.map((c) => (
          <div key={c.name} className="rounded-xl bg-surface-2 p-3">
            <dt className="font-semibold text-ink">{c.name}</dt>
            <dd className="text-sm text-muted">{c.role}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

export function SimulationBlock({ simId, tryThis, note }: { simId: string; tryThis: string[]; note?: string }) {
  return (
    <>
      <Panel className="border-primary/30 bg-primary-soft/60">
        <p className="mb-2 text-sm font-semibold text-ink">Things to try</p>
        <Bullets items={tryThis} />
      </Panel>
      <SimFrame key={simId} simId={simId} />
      {note && <p className="text-sm text-muted"><b className="text-ink">What the lab simplifies:</b> {note}</p>}
    </>
  );
}

export function RealWorld({ items }: { items: string[] }) {
  return (
    <ul className="rounded-2xl bg-surface-2 p-4 text-sm text-muted">
      {items.map((r) => (
        <li key={r}>• <RichText text={r} /></li>
      ))}
    </ul>
  );
}

/** Knowledge check, key takeaways and related concepts close every lesson. */
export function LessonEnd({ concept, lesson, takeawaysRef }: { concept: Concept; lesson: RichLesson; takeawaysRef: Ref<HTMLDivElement> }) {
  return (
    <>
      <div id="quiz" className="scroll-mt-32 border-t border-line pt-6 sm:pt-8 lg:scroll-mt-24">
        <Quiz key={concept.slug} slug={concept.slug} questions={concept.quiz} />
      </div>

      <Section id="takeaways" icon={ListChecks} title="Key takeaways">
        <div ref={takeawaysRef} className="rounded-panel border border-primary/20 bg-primary-soft/60 p-5 sm:p-6">
          <ul className="space-y-2">
            {lesson.takeaways.map((k) => (
              <li key={k} className="flex gap-2 text-[15px] text-ink sm:text-body">
                <CheckCircle2 className="mt-1.5 size-4 shrink-0 text-accent-strong" aria-hidden /> {k}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section icon={HelpCircle} title="Related concepts">
        <div className="grid gap-3 sm:grid-cols-2">
          {lesson.related.map(({ slug, why }) => {
            const c = CONCEPT_BY_SLUG[slug];
            return (
              <Link key={slug} to={`/learn/${c.moduleSlug}/${c.slug}`} className="group flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-primary">
                <span>
                  <span className="block font-semibold text-ink group-hover:text-primary">{c.title}</span>
                  <span className="block text-sm text-muted">{why}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted group-hover:text-primary" aria-hidden />
              </Link>
            );
          })}
        </div>
      </Section>
    </>
  );
}
