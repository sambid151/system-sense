import { describe, expect, it } from 'vitest';
import { mergeProgress } from './mergeProgress';
import { emptyProgress, type ProgressData } from './progressData';
import { V2_FULL } from './progressFixtures';

const base: ProgressData = V2_FULL;
const change = (patch: Partial<ProgressData>): ProgressData => ({ ...base, ...patch });

describe('merging two records made from the same one', () => {
  it('keeps what each added', () => {
    const merged = mergeProgress(base, change({ read: { ...base.read, a: 1 } }), change({ read: { ...base.read, b: 2 } }));
    expect(Object.keys(merged.read).sort()).toEqual(['a', 'b', 'load-balancing']);
  });

  it('keeps a removal made by either side', () => {
    expect(mergeProgress(base, change({ bookmarks: {} }), base).bookmarks).toEqual({});
    expect(mergeProgress(base, base, change({ bookmarks: {} })).bookmarks).toEqual({});
  });

  it('takes the better quiz score, the earlier first-read time and the later visit', () => {
    const theirs = change({ quiz: { ...base.quiz, caching: { correct: 3, total: 3, at: 10 } }, read: { ...base.read, a: 5 }, lastVisit: { slug: 'a', section: null, at: 9e15 } });
    const mine = change({ quiz: { ...base.quiz, caching: { correct: 2, total: 3, at: 20 } }, read: { ...base.read, a: 7 }, lastVisit: { slug: 'b', section: null, at: 1 } });
    const merged = mergeProgress(base, theirs, mine);
    expect(merged.quiz.caching.correct).toBe(3);
    expect(merged.read.a).toBe(5);
    expect(merged.lastVisit?.slug).toBe('a');
  });

  it('lets a reset stand', () => {
    expect(mergeProgress(base, emptyProgress(), change({ read: { ...base.read, a: 1 } }))).toEqual(emptyProgress());
  });
});
