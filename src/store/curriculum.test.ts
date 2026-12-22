import { describe, expect, it } from 'vitest';
import { CONCEPTS } from '../data/catalog';
import { MODULES } from '../data/modules';
import { filterLessons, matchesFilter, moduleNextAction, moduleStatus, statusOf, STATUS_FILTERS, toStatusFilter } from './curriculum';
import type { LearningState } from './learning';
import { conceptStatus } from './progressData';

const withLab = { slug: 'a', moduleSlug: 'm1', title: 'Load balancing', summary: 'Spread requests', analogy: { title: 'Checkout lanes' }, simId: 'sa' };
const noLab = { slug: 'b', moduleSlug: 'm1', title: 'Caching', summary: 'Keep copies close' };
const other = { slug: 'c', moduleSlug: 'm1', title: 'Queues', simId: 'sc' };
const list = [withLab, noLab, other];

const none: LearningState = { read: {}, solved: {}, quiz: {}, bookmarks: {}, lastVisit: null };
const perfect = { correct: 3, total: 3 };
const imperfect = { correct: 1, total: 3 };

describe('learning status', () => {
  it('is not started with no reading, lab or quiz activity, even when bookmarked or visited', () => {
    expect(statusOf({ ...none, read: {} }, withLab)).toBe('not-started');
    const visited: LearningState = { ...none, bookmarks: { a: 1 }, lastVisit: { slug: 'a', section: null, at: 1 } };
    expect(statusOf(visited, withLab)).toBe('not-started');
  });

  it('is in progress when only some activities are done', () => {
    expect(statusOf({ ...none, read: { a: 1 } }, withLab)).toBe('in-progress');
    expect(statusOf({ ...none, solved: { sa: 1 } }, withLab)).toBe('in-progress');
    expect(statusOf({ ...none, quiz: { a: perfect } }, withLab)).toBe('in-progress');
    expect(statusOf({ ...none, read: { a: 1 }, quiz: { a: perfect } }, withLab)).toBe('in-progress');
  });

  it('is completed once read, lab solved and quiz taken, whatever the score', () => {
    expect(statusOf({ ...none, read: { a: 1 }, solved: { sa: 1 }, quiz: { a: imperfect } }, withLab)).toBe('completed');
    expect(statusOf({ ...none, read: { a: 1 }, solved: { sa: 1 }, quiz: { a: { correct: 0, total: 3 } } }, withLab)).toBe('completed');
  });

  it('is mastered only when completed with full marks', () => {
    expect(statusOf({ ...none, read: { a: 1 }, solved: { sa: 1 }, quiz: { a: perfect } }, withLab)).toBe('mastered');
    expect(conceptStatus({ ...none, quiz: { a: perfect } }, 'a', 'sa').mastered).toBe(false);
  });

  it('leaves a lab that does not exist out of completion', () => {
    expect(statusOf({ ...none, read: { b: 1 }, quiz: { b: imperfect } }, noLab)).toBe('completed');
  });

  it('does not change the saved data it reads', () => {
    const state: LearningState = { ...none, read: { a: 1 }, solved: { sa: 2 }, quiz: { a: { correct: 2, total: 3 } } };
    const before = JSON.stringify(state);
    statusOf(state, withLab);
    moduleNextAction(state, list);
    expect(JSON.stringify(state)).toBe(before);
  });
});

describe('moduleStatus', () => {
  it('reflects the least finished lesson', () => {
    expect(moduleStatus(['mastered', 'mastered'])).toBe('mastered');
    expect(moduleStatus(['mastered', 'completed'])).toBe('completed');
    expect(moduleStatus(['completed', 'not-started'])).toBe('in-progress');
    expect(moduleStatus(['not-started', 'not-started'])).toBe('not-started');
    expect(moduleStatus([])).toBe('not-started');
  });
});

describe('curriculum filtering', () => {
  const titles = { m1: 'Scaling a Service' };
  const state: LearningState = { ...none, read: { a: 1, b: 1 }, solved: { sa: 1 }, quiz: { a: perfect } };
  const slugs = (query: string, filter: (typeof STATUS_FILTERS)[number]) => filterLessons(state, list, titles, query, filter).map((c) => c.slug);

  it('filters by status, with mastered lessons counted as completed', () => {
    expect(slugs('', 'all')).toEqual(['a', 'b', 'c']);
    expect(slugs('', 'completed')).toEqual(['a']);
    expect(slugs('', 'in-progress')).toEqual(['b']);
    expect(slugs('', 'not-started')).toEqual(['c']);
    expect(matchesFilter('mastered', 'completed')).toBe(true);
  });

  it('searches titles, summaries, analogies and module titles, needing every word', () => {
    expect(slugs('  LOAD ', 'all')).toEqual(['a']);
    expect(slugs('copies close', 'all')).toEqual(['b']);
    expect(slugs('checkout', 'all')).toEqual(['a']);
    expect(slugs('scaling', 'all')).toEqual(['a', 'b', 'c']);
    expect(slugs('load zebra', 'all')).toEqual([]);
    expect(slugs('load', 'not-started')).toEqual([]);
  });

  it('falls back to "all" for an unknown filter in the address bar', () => {
    expect(toStatusFilter('completed')).toBe('completed');
    expect(toStatusFilter('nonsense')).toBe('all');
    expect(toStatusFilter(null)).toBe('all');
  });

  it('leaves every real concept reachable when nothing is filtered', () => {
    const moduleTitles = Object.fromEntries(MODULES.map((m) => [m.slug, m.title]));
    expect(filterLessons(none, CONCEPTS, moduleTitles, '', 'all')).toHaveLength(CONCEPTS.length);
    expect(filterLessons(none, CONCEPTS, moduleTitles, '', 'not-started')).toHaveLength(CONCEPTS.length);
    for (const c of CONCEPTS) expect(filterLessons(none, CONCEPTS, moduleTitles, c.title, 'all')).toContain(c);
  });
});

describe('moduleNextAction', () => {
  const act = (s: LearningState) => {
    const a = moduleNextAction(s, list);
    return a && [a.kind, a.concept.slug, a.section];
  };

  it('starts the first lesson for a new learner', () => {
    expect(act(none)).toEqual(['start', 'a', null]);
  });

  it('returns to the unfinished lesson last open, at its section', () => {
    expect(act({ ...none, read: { b: 1 }, lastVisit: { slug: 'c', section: 'simulation', at: 2 } })).toEqual(['resume', 'c', 'simulation']);
  });

  it('points at the missing step of a started lesson', () => {
    expect(act({ ...none, read: { a: 1 } })).toEqual(['continue', 'a', 'simulation']);
    expect(act({ ...none, read: { b: 1 } })).toEqual(['continue', 'b', 'quiz']);
    expect(act({ ...none, quiz: { b: perfect } })).toEqual(['continue', 'b', null]);
  });

  it('offers the weakest quiz once all are completed, then nothing once all are mastered', () => {
    const all = { read: { a: 1, b: 1, c: 1 }, solved: { sa: 1, sc: 1 } };
    expect(act({ ...none, ...all, quiz: { a: perfect, b: imperfect, c: perfect } })).toEqual(['revise', 'b', 'quiz']);
    expect(act({ ...none, ...all, quiz: { a: perfect, b: perfect, c: perfect } })).toBeNull();
  });
});
