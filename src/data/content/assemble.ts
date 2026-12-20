import type { ComponentType } from 'react';
import type { Concept, ConceptBase, ConceptNotes, RichLesson } from '../../types';
import type { Topic } from '../topics/builder';

export interface ConceptContent {
  concept: Concept;
  lesson: RichLesson;
  Illustration: ComponentType;
}

/** Everything one module's lessons and labs need, keyed by concept slug in teaching order. */
export type ModuleContent = Record<string, ConceptContent>;

export function assembleModule(
  bases: ConceptBase[],
  notes: Record<string, ConceptNotes>,
  lessons: Record<string, RichLesson>,
  illustrations: Record<string, ComponentType>,
  topics: Topic[] = [],
): ModuleContent {
  const build = (base: ConceptBase, note: ConceptNotes | undefined): [string, ConceptContent] => {
    const lesson = lessons[base.slug];
    const Illustration = illustrations[base.slug];
    if (!note || !lesson || !Illustration) throw new Error(`Incomplete content for concept "${base.slug}"`);
    const quiz = [...base.quiz.map((q, i) => ({ ...q, ...lesson.quizNotes?.[i] })), ...(lesson.extraQuiz ?? [])];
    return [base.slug, { concept: { ...base, ...note, quiz }, lesson, Illustration }];
  };
  return Object.fromEntries([...bases.map((b) => build(b, notes[b.slug])), ...topics.map((t) => build(t.concept, t.notes))]);
}
