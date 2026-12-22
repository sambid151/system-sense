/** The correct option of each quiz question, taken from the lesson data the app is built from. */
import { scalingConcepts } from '../../src/data/concepts/scaling';
import { loadBalancingLesson } from '../../src/data/lessons/loadBalancing';

const base = scalingConcepts.find((c) => c.slug === 'load-balancing')!.quiz;

export const QUIZ_ANSWERS: Record<string, number[]> = {
  'load-balancing': [...base, ...(loadBalancingLesson.extraQuiz ?? [])].map((q) => q.answer),
};
