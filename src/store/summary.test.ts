import { describe, expect, it } from 'vitest';
import { labProgress, nextLesson, summarizeProgress, type ProgressSnapshot } from './summary';

const concepts = [
  { slug: 'a', simId: 'sim-a' },
  { slug: 'b' },
  { slug: 'c', simId: 'sim-c' },
];
const empty: ProgressSnapshot = { read: {}, solved: {}, quiz: {} };

describe('summarizeProgress', () => {
  it('shows 0% when nothing is finished, even with partial work', () => {
    const partial: ProgressSnapshot = { read: { a: 1, b: 2 }, solved: { 'sim-a': 3 }, quiz: { c: { correct: 2, total: 3 } } };
    const s = summarizeProgress(partial, concepts);
    expect(s.done).toBe(0);
    expect(s.fraction).toBe(0);
    expect(s.started).toBe(true);
  });

  it('is 0% and not started for a new learner', () => {
    const s = summarizeProgress(empty, concepts);
    expect(s.fraction).toBe(0);
    expect(s.started).toBe(false);
  });

  it('completes a concept on any quiz score and masters it only on full marks', () => {
    const state: ProgressSnapshot = { read: { a: 1, b: 1 }, solved: { 'sim-a': 1 }, quiz: { a: { correct: 1, total: 3 }, b: { correct: 3, total: 3 }, c: { correct: 3, total: 3 } } };
    const s = summarizeProgress(state, concepts);
    expect([s.done, s.masteredCount, s.inProgressCount, s.attemptedCount, s.quizCount]).toEqual([2, 1, 1, 3, 2]);
  });

  it('counts a concept as done after read, lab and perfect quiz', () => {
    const state: ProgressSnapshot = { read: { a: 1, b: 1 }, solved: { 'sim-a': 1 }, quiz: { a: { correct: 3, total: 3 }, b: { correct: 3, total: 3 } } };
    const s = summarizeProgress(state, concepts);
    expect(s.done).toBe(2);
    expect(s.fraction).toBeCloseTo(2 / 3);
    expect(s.labTotal).toBe(2);
  });
});

describe('labProgress', () => {
  it('counts solved labs separately', () => {
    expect(labProgress({ 'sim-a': 1, other: 1 }, ['sim-a', 'sim-c'])).toEqual({ done: 1, total: 2, fraction: 0.5 });
    expect(labProgress({}, []).fraction).toBe(0);
  });
});

describe('nextLesson', () => {
  it('starts a new learner on the first lesson', () => {
    expect(nextLesson(empty, concepts).slug).toBe('a');
  });

  it('resumes the most recently opened unfinished lesson', () => {
    expect(nextLesson({ ...empty, read: { a: 1, c: 5 } }, concepts).slug).toBe('c');
  });

  it('skips finished lessons', () => {
    const state: ProgressSnapshot = { read: { a: 9 }, solved: { 'sim-a': 1 }, quiz: { a: { correct: 3, total: 3 } } };
    expect(nextLesson(state, concepts).slug).toBe('b');
  });
});
