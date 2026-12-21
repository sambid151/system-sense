/**
 * The shape of saved learner progress, and the only code that decides whether a value read from
 * localStorage, a backup or an imported file is acceptable. Everything here is pure: no DOM, no storage.
 *
 * Schema history
 *   v1  { read, solved, quiz: {correct,total}, bookmarks }
 *   v2  v1 plus `lastVisit` (the lesson and section last open) and an optional `at` timestamp on quiz records
 *
 * Both versions are read by the same tolerant reader, so a v1 record is migrated by reading it. Existing
 * values are carried over exactly as they were; nothing valid is ever reset or rewritten.
 */

export const PROGRESS_SCHEMA_VERSION = 2;

export interface QuizRecord {
  correct: number;
  total: number;
  /** When this best score was reached. Absent on records saved before v2. */
  at?: number;
}

export interface LastVisit {
  slug: string;
  /** Section id within the lesson (for example "simulation"), or null when only the lesson was opened. */
  section: string | null;
  at: number;
}

export interface ProgressData {
  read: Record<string, number>;
  solved: Record<string, number>;
  quiz: Record<string, QuizRecord>;
  bookmarks: Record<string, number>;
  lastVisit: LastVisit | null;
}

export const emptyProgress = (): ProgressData => ({ read: {}, solved: {}, quiz: {}, bookmarks: {}, lastVisit: null });

export function isEmptyProgress(d: ProgressData): boolean {
  return (
    d.lastVisit === null &&
    Object.keys(d.read).length === 0 &&
    Object.keys(d.solved).length === 0 &&
    Object.keys(d.quiz).length === 0 &&
    Object.keys(d.bookmarks).length === 0
  );
}

/** Limits that keep a corrupted or hostile file from producing absurd state. Real progress is far below them. */
export const MAX_ENTRIES = 2000;
const KEY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9:_-]{0,79}$/;
const SECTION_PATTERN = /^[a-z][a-z-]{0,39}$/;
const RESERVED = new Set(['constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty']);
const MAX_QUESTIONS = 1000;
/** Largest value a Date can hold. */
const MAX_TIME = 8.64e15;

const isKey = (k: unknown): k is string => typeof k === 'string' && KEY_PATTERN.test(k) && !RESERVED.has(k);
const isStamp = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= MAX_TIME;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export type ParseMode = 'lenient' | 'strict';

export interface ParseResult {
  data: ProgressData;
  /** Strict mode: every problem found (and `data` must not be used when there are any). */
  errors: string[];
  /** Lenient mode: how many entries were unusable and left out. */
  dropped: number;
}

/**
 * Read progress from untrusted input.
 *
 * lenient: for data this app saved itself. Keep every valid entry, skip the rest, never throw.
 * strict:  for files a person hands us. Any problem is reported and nothing is accepted.
 */
export function parseProgress(input: unknown, mode: ParseMode): ParseResult {
  const strict = mode === 'strict';
  const errors: string[] = [];
  let dropped = 0;
  const bad = (path: string, why: string) => {
    if (strict) errors.push(`${path}: ${why}`);
    else dropped++;
  };

  if (!isRecord(input)) {
    if (strict) errors.push('progress data must be an object');
    else if (input !== undefined && input !== null) dropped++;
    return { data: emptyProgress(), errors, dropped };
  }

  const out = emptyProgress();

  /** Maps of key -> value. Keys that are not plain identifiers are refused, which also blocks "__proto__". */
  const readMap = <T>(name: 'read' | 'solved' | 'quiz' | 'bookmarks', accept: (v: unknown, path: string) => T | undefined): Record<string, T> => {
    const raw = input[name];
    const target: Record<string, T> = {};
    if (raw === undefined) {
      if (strict) errors.push(`${name}: missing`);
      return target;
    }
    if (!isRecord(raw)) {
      bad(name, 'must be an object');
      return target;
    }
    let count = 0;
    for (const key of Object.keys(raw)) {
      const path = `${name}.${key}`;
      if (!isKey(key)) {
        bad(path, 'not a valid identifier');
        continue;
      }
      if (count >= MAX_ENTRIES) {
        bad(name, `more than ${MAX_ENTRIES} entries`);
        break;
      }
      const v = accept(raw[key], path);
      if (v === undefined) continue;
      target[key] = v;
      count++;
    }
    return target;
  };

  const stamp = (v: unknown, path: string) => {
    if (isStamp(v)) return v;
    bad(path, 'not a valid timestamp');
    return undefined;
  };

  out.read = readMap('read', stamp);
  out.solved = readMap('solved', stamp);
  out.bookmarks = readMap('bookmarks', stamp);
  out.quiz = readMap<QuizRecord>('quiz', (v, path) => {
    if (!isRecord(v)) {
      bad(path, 'must be an object');
      return undefined;
    }
    const { correct, total, at } = v;
    const valid =
      Number.isInteger(correct) && Number.isInteger(total) && (total as number) >= 1 && (total as number) <= MAX_QUESTIONS && (correct as number) >= 0 && (correct as number) <= (total as number);
    if (!valid) {
      bad(path, 'needs whole numbers with 0 <= correct <= total');
      return undefined;
    }
    if (strict) for (const k of Object.keys(v)) if (!['correct', 'total', 'at'].includes(k)) errors.push(`${path}.${k}: unexpected field`);
    if (at !== undefined && !isStamp(at)) {
      bad(`${path}.at`, 'not a valid timestamp');
      return { correct: correct as number, total: total as number };
    }
    return at === undefined ? { correct: correct as number, total: total as number } : { correct: correct as number, total: total as number, at };
  });

  const lv = input.lastVisit;
  if (lv !== undefined && lv !== null) {
    if (isRecord(lv) && isKey(lv.slug) && isStamp(lv.at) && (lv.section === null || (typeof lv.section === 'string' && SECTION_PATTERN.test(lv.section)))) {
      out.lastVisit = { slug: lv.slug, section: lv.section as string | null, at: lv.at };
    } else bad('lastVisit', 'must be null or { slug, section, at }');
  }

  if (strict) {
    const known = ['read', 'solved', 'quiz', 'bookmarks', 'lastVisit'];
    for (const k of Object.keys(input)) if (!known.includes(k)) errors.push(`${k}: unexpected field`);
  }

  return { data: out, errors, dropped };
}

/**
 * Bring any saved version (0, 1 or 2) to the current schema. Pure, repeatable (migrating twice gives the
 * same result) and tolerant: it keeps all valid entries and never throws, so a bad value can never cost
 * the learner the good ones.
 */
export function migrateProgress(persisted: unknown): ProgressData {
  return parseProgress(persisted, 'lenient').data;
}

export interface ConceptStatus {
  read: boolean;
  solved: boolean;
  quizAttempted: boolean;
  quizPerfect: boolean;
  hasSim: boolean;
  /** Any reading, lab or quiz activity. */
  started: boolean;
  /** Completed: read, lab solved (where the lesson has one) and quiz taken, whatever the score. */
  done: boolean;
  /** Completed with full marks on the quiz. */
  mastered: boolean;
}

/**
 * Status of one concept, derived from saved data and never stored. Lives here (not in the store) so pure code
 * such as import previews can use it.
 */
export function conceptStatus(state: Pick<ProgressData, 'read' | 'solved' | 'quiz'>, slug: string, simId?: string): ConceptStatus {
  const read = Boolean(state.read[slug]);
  const hasSim = Boolean(simId);
  const solved = Boolean(simId && state.solved[simId]);
  const q = state.quiz[slug];
  const quizAttempted = Boolean(q);
  const quizPerfect = Boolean(q && q.correct === q.total);
  const done = read && (solved || !hasSim) && quizAttempted;
  return { read, solved, quizAttempted, quizPerfect, hasSim, started: read || solved || quizAttempted, done, mastered: done && quizPerfect };
}
