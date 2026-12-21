import { describe, expect, it } from 'vitest';
import { continueLearning, formatWhen, moduleProgress, quizStats, recentActivity, recommendations, revisionTopics, type LearningState, type LessonRef } from './learning';

const L = (slug: string, moduleSlug: string, simId?: string): LessonRef => ({ slug, moduleSlug, title: slug.toUpperCase(), simId });
const concepts = [L('a', 'm1', 'sa'), L('b', 'm1'), L('c', 'm1', 'sc'), L('d', 'm2', 'sd'), L('e', 'm2')];
const none: LearningState = { read: {}, solved: {}, quiz: {}, bookmarks: {}, lastVisit: null };
const perfect = { correct: 3, total: 3 };
const doneA = { read: { a: 10 }, solved: { sa: 11 }, quiz: { a: perfect } };
const everything: LearningState = {
  read: { a: 1, b: 2, c: 3, d: 4, e: 5 },
  solved: { sa: 1, sc: 1, sd: 1 },
  quiz: { a: perfect, b: perfect, c: perfect, d: perfect, e: perfect },
  bookmarks: {},
  lastVisit: { slug: 'd', section: 'quiz', at: 9 },
};

describe('continueLearning', () => {
  it('sends a first-time learner to the first lesson', () => {
    expect(continueLearning(none, concepts)).toEqual({ concept: concepts[0], section: null, kind: 'start' });
  });

  it('resumes the last lesson and section while it is unfinished', () => {
    const s: LearningState = { ...none, read: { a: 1, c: 2 }, lastVisit: { slug: 'b', section: 'architecture', at: 5 } };
    expect(continueLearning(s, concepts)).toEqual({ concept: concepts[1], section: 'architecture', kind: 'resume' });
  });

  it('moves on to the next unfinished lesson after a finished one', () => {
    const s: LearningState = { ...none, ...doneA, lastVisit: { slug: 'a', section: 'takeaways', at: 5 } };
    expect(continueLearning(s, concepts)).toEqual({ concept: concepts[1], section: null, kind: 'next' });
  });

  it('wraps to the first unfinished lesson when everything after the last visit is finished', () => {
    const s: LearningState = { ...everything, quiz: { ...everything.quiz, a: { correct: 1, total: 3 } }, lastVisit: { slug: 'e', section: null, at: 9 } };
    expect(continueLearning(s, concepts)).toMatchObject({ concept: concepts[0], kind: 'next' });
  });

  it('falls back to the most recently read unfinished lesson for progress saved before last visits existed', () => {
    const s: LearningState = { ...none, read: { a: 1, c: 5 } };
    expect(continueLearning(s, concepts)).toEqual({ concept: concepts[2], section: null, kind: 'resume' });
  });

  it('ignores a last visit to a lesson that is no longer in the catalog', () => {
    const s: LearningState = { ...none, read: { b: 2 }, lastVisit: { slug: 'removed', section: 'quiz', at: 5 } };
    expect(continueLearning(s, concepts)).toMatchObject({ concept: concepts[1], kind: 'resume', section: null });
  });

  it('reports completion when every lesson is finished', () => {
    expect(continueLearning(everything, concepts)).toEqual({ concept: concepts[3], section: null, kind: 'complete' });
  });
});

describe('revisionTopics', () => {
  it('lists imperfect quizzes weakest first and ignores perfect or untaken ones', () => {
    const s: LearningState = { ...none, quiz: { a: perfect, b: { correct: 2, total: 3 }, c: { correct: 0, total: 3 }, d: { correct: 1, total: 2 } } };
    expect(revisionTopics(s, concepts).map((t) => [t.concept.slug, t.correct, t.total])).toEqual([['c', 0, 3], ['d', 1, 2], ['b', 2, 3]]);
  });

  it('is empty with no quiz history', () => {
    expect(revisionTopics(none, concepts)).toEqual([]);
  });
});

describe('recommendations', () => {
  it('has none for a first-time learner', () => {
    expect(recommendations(none, concepts)).toEqual([]);
  });

  it('is driven by real results, each with a reason', () => {
    const s: LearningState = { ...none, read: { a: 1, b: 2, c: 3 }, solved: { sa: 4 }, quiz: { a: { correct: 2, total: 3 } } };
    const r = recommendations(s, concepts);
    expect(r.map((x) => [x.concept.slug, x.kind, x.section])).toEqual([
      ['a', 'revise', 'quiz'],
      ['c', 'lab', 'simulation'],
      ['b', 'quiz', 'quiz'],
    ]);
    expect(r[0].reason).toContain('2/3');
    expect(r.every((x) => x.reason.length > 10)).toBe(true);
  });

  it('suggests the next untouched lesson in a module the learner has started', () => {
    const s: LearningState = { ...none, read: { a: 1 }, solved: { sa: 2 }, quiz: { a: perfect } };
    expect(recommendations(s, concepts).map((x) => [x.concept.slug, x.kind])).toEqual([['b', 'next']]);
  });

  it('never lists a lesson twice and honours exclusions and the limit', () => {
    const s: LearningState = { ...none, read: { a: 1, b: 2 }, quiz: { a: { correct: 1, total: 3 } } };
    expect(recommendations(s, concepts, { exclude: ['a'] }).map((x) => x.concept.slug)).not.toContain('a');
    expect(recommendations(s, concepts, { limit: 1 })).toHaveLength(1);
    const slugs = recommendations(s, concepts).map((x) => x.concept.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('recommends nothing when everything is complete', () => {
    expect(recommendations(everything, concepts)).toEqual([]);
  });

  it('does not suggest a lab for a lesson that has none', () => {
    const s: LearningState = { ...none, read: { b: 1 } };
    expect(recommendations(s, concepts).map((x) => x.kind)).toEqual(['quiz', 'next']);
  });
});

describe('recentActivity', () => {
  const lab = (id: string) => (id === 'sa' ? { title: 'Lab A', to: '/playground/sa' } : id === 'build:x' ? { title: 'Build X', to: '/build', build: true } : null);

  it('merges stored timestamps, newest first, and links each item', () => {
    const s: LearningState = { ...none, read: { a: 100, b: 300 }, solved: { sa: 200, 'build:x': 250, gone: 999 }, quiz: { a: { correct: 3, total: 3, at: 400 }, b: { correct: 1, total: 3 } }, bookmarks: { c: 50 } };
    const out = recentActivity(s, concepts, lab);
    expect(out.map((x) => [x.kind, x.at])).toEqual([['quiz', 400], ['read', 300], ['build', 250], ['lab', 200], ['read', 100], ['bookmark', 50]]);
    expect(out[0]).toMatchObject({ title: 'A (3/3)', to: '/learn/m1/a' });
  });

  it('leaves out quiz results that have no timestamp rather than inventing one', () => {
    const s: LearningState = { ...none, quiz: { a: { correct: 1, total: 3 } } };
    expect(recentActivity(s, concepts, lab)).toEqual([]);
  });

  it('respects the limit and is empty for a new learner', () => {
    expect(recentActivity(none, concepts, lab)).toEqual([]);
    expect(recentActivity({ ...none, read: { a: 1, b: 2, c: 3 } }, concepts, lab, 2)).toHaveLength(2);
  });
});

describe('moduleProgress and quizStats', () => {
  it('counts each module from the catalog', () => {
    const s = { ...none, ...doneA, read: { a: 1, d: 2 }, quiz: { a: perfect, d: { correct: 1, total: 2 } } };
    const m = moduleProgress(s, concepts, ['m1', 'm2']);
    expect(m[0]).toMatchObject({ moduleSlug: 'm1', total: 3, done: 1, labTotal: 2, readCount: 1, attempted: 1 });
    expect(m[1]).toMatchObject({ moduleSlug: 'm2', total: 2, done: 0, readCount: 1, attempted: 1 });
  });

  it('summarises quiz results, or null average when none were taken', () => {
    expect(quizStats(none, concepts)).toEqual({ total: 5, attempted: 0, perfect: 0, averagePercent: null });
    expect(quizStats({ ...none, quiz: { a: perfect, b: { correct: 1, total: 2 } } }, concepts)).toEqual({ total: 5, attempted: 2, perfect: 1, averagePercent: 75 });
  });
});

describe('formatWhen', () => {
  const now = new Date(2026, 11, 21, 15, 0).getTime();
  const at = (y: number, m: number, d: number, h = 9) => new Date(y, m, d, h).getTime();
  it('uses friendly relative days', () => {
    expect(formatWhen(at(2026, 11, 21, 1), now)).toBe('Today');
    expect(formatWhen(at(2026, 11, 20, 23), now)).toBe('Yesterday');
    expect(formatWhen(at(2026, 11, 18), now)).toBe('3 days ago');
  });
  it('shows a date after a week, and treats a future time as today', () => {
    expect(formatWhen(at(2026, 10, 2), now)).toMatch(/\d/);
    expect(formatWhen(at(2025, 0, 5), now)).toMatch(/2025/);
    expect(formatWhen(now + 3_600_000, now)).toBe('Today');
  });
});
