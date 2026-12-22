/** Deterministic test data. The catalog is read from the app so the tests follow it when lessons change. */
import { CATALOG } from '../../src/data/catalog.generated';
import { MODULES } from '../../src/data/modules';
import type { ProgressData } from '../../src/store/progressData';

export { CATALOG, MODULES };
export type { ProgressData };

export const LABS = CATALOG.filter((c) => c.simId);
export const lesson = (c: { moduleSlug: string; slug: string }) => `/learn/${c.moduleSlug}/${c.slug}`;
export const bySlug = (slug: string) => CATALOG.find((c) => c.slug === slug)!;

/** A fixed moment in the past, so saved progress is the same on every run. */
export const T = Date.parse('2026-01-15T12:00:00Z');
const DAY = 86_400_000;

export const EMPTY: ProgressData = { read: {}, solved: {}, quiz: {}, bookmarks: {}, lastVisit: null };

/** Part-way through: one lesson mastered, two completed with imperfect scores, two bookmarks, caching open. */
export const PARTIAL: ProgressData = {
  read: { 'load-balancing': T - 5 * DAY, caching: T - 2 * DAY, 'consistent-hashing': T - 3 * DAY, 'vertical-vs-horizontal': T - 4 * DAY, 'replication-lag': T - DAY },
  solved: { 'load-balancing': T - 5 * DAY, 'consistent-hashing': T - 3 * DAY },
  quiz: {
    'load-balancing': { correct: 3, total: 3, at: T - 5 * DAY },
    'consistent-hashing': { correct: 2, total: 3, at: T - 3 * DAY },
    'vertical-vs-horizontal': { correct: 1, total: 3, at: T - 4 * DAY },
  },
  bookmarks: { quorums: T - DAY, 'consistent-hashing': T - 2 * DAY },
  lastVisit: { slug: 'caching', section: 'simulation', at: T },
};

/** The stored text for a progress record. */
export const record = (data: unknown, version = 2) => JSON.stringify({ state: data, version });
