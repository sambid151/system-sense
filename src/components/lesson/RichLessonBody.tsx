import { BookOpen, FlaskConical, HelpCircle, Lightbulb, Network, Scale, Signpost, Target } from 'lucide-react';
import type { ComponentType, Ref } from 'react';
import type { Concept, RichLesson } from '../../types';
import { Bullets, Panel, Section, Table } from './parts';
import { StepWalkthrough } from './StepWalkthrough';
import { ScenarioTimeline } from './ScenarioTimeline';
import { Components, EverydayAnalogy, LessonEnd, RealWorld, SimulationBlock, WhyNeed } from './sections';

export interface TocEntry {
  id: string;
  label: string;
  /** What has to happen for the entry to be ticked. */
  kind: 'read' | 'sim' | 'quiz';
}

const entry = (id: string, label: string, kind: TocEntry['kind'] = 'read'): TocEntry => ({ id, label, kind });

const TOC = [
  entry('what', 'What is it?'),
  entry('why', 'Why we need it'),
  entry('everyday', 'Everyday analogy'),
  entry('architecture', 'How it works'),
  entry('trade-offs', 'Pros and cons'),
  entry('when', 'When to use it'),
  entry('simulation', 'Simulation challenge', 'sim'),
  entry('example', 'Practical scenario'),
  entry('quiz', 'Knowledge check', 'quiz'),
  entry('takeaways', 'Key takeaways'),
];

/** Display name of a lesson section id, or null for an id this version does not have. */
export function sectionLabel(id: string | null): string | null {
  return TOC.find((t) => t.id === id)?.label ?? null;
}

export function tocFor(simId?: string): TocEntry[] {
  return TOC.filter((t) => t.kind !== 'sim' || simId);
}

interface Props {
  concept: Concept;
  lesson: RichLesson;
  Illustration: ComponentType;
  takeawaysRef: Ref<HTMLDivElement>;
}

/** what → why → analogy → architecture and steps → pros/cons → when → simulation → scenario → check. */
export function RichLessonBody({ concept, lesson, Illustration, takeawaysRef }: Props) {
  const { guided } = lesson;
  return (
    <>
      <Section id="what" icon={BookOpen} title="What is this concept?">
        <Panel><Bullets items={lesson.whatIsIt} /></Panel>
      </Section>

      <Section id="why" icon={HelpCircle} title="Why do we need it?">
        <Panel><WhyNeed why={lesson.whyNeed} /></Panel>
      </Section>

      <Section id="everyday" icon={Lightbulb} title="Real-life analogy">
        <EverydayAnalogy concept={concept} lesson={lesson} Illustration={Illustration} />
      </Section>

      <Section id="architecture" icon={Network} title="Architecture and how it works">
        <StepWalkthrough scene={lesson.architecture} steps={lesson.steps} label={`${concept.title} architecture`} />
        <Components items={lesson.components} />
      </Section>

      <Section id="trade-offs" icon={Scale} title="Advantages and disadvantages">
        <div className="grid gap-4 md:grid-cols-2">
          <Panel title="Advantages"><Bullets items={lesson.advantages} tone="accent" /></Panel>
          <Panel title="Disadvantages"><Bullets items={lesson.tradeoffPoints} tone="danger" /></Panel>
        </div>
      </Section>

      <Section id="when" icon={Signpost} title="When to use it, and when not">
        <div className="grid gap-4 md:grid-cols-2">
          <Panel title="Use it when"><Bullets items={lesson.whenToUse} tone="accent" /></Panel>
          <Panel title="Do not reach for it when"><Bullets items={lesson.whenNot} tone="danger" /></Panel>
        </div>
        {[{ title: lesson.comparisonTitle, ...lesson.comparison }, ...guided.moreTables].map((t) => (
          <div key={t.title} className="space-y-3">
            <h3 className="pt-2 font-semibold text-ink">{t.title}</h3>
            <Table columns={t.columns} rows={t.rows} />
          </div>
        ))}
      </Section>

      {concept.simId && (
        <Section id="simulation" icon={FlaskConical} title="Simulation: try it yourself">
          <SimulationBlock simId={concept.simId} tryThis={lesson.tryThis} note={guided.simNote} />
        </Section>
      )}

      <Section id="example" icon={Target} title={`Practical scenario: ${lesson.example.title}`}>
        <ScenarioTimeline stages={guided.scenario} />
        <RealWorld items={concept.realWorld} />
      </Section>

      <LessonEnd concept={concept} lesson={lesson} takeawaysRef={takeawaysRef} />
    </>
  );
}
