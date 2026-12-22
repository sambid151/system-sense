/**
 * Changes that are not yet in the record. Each is saved under its own key the moment it is made, so it cannot overwrite
 * anything and survives the tab closing, crashing or reloading. Whoever next holds the write lock puts it into the
 * record and removes the key.
 */
import { emptyProgress, parseProgress, type ProgressData } from './progressData';
import { STORAGE_KEY } from './progressStorage';

export type Op =
  | { type: 'read'; slug: string; at: number }
  | { type: 'solved'; id: string; at: number }
  | { type: 'quiz'; slug: string; correct: number; total: number; at: number }
  | { type: 'bookmark'; slug: string; add: boolean; at: number }
  | { type: 'visit'; slug: string; section: string | null; at: number };

export interface Pending {
  op: Op;
  /** When it was made, finer than a millisecond within one tab, so changes keep their order. */
  order: number;
  /** Where it is saved, or null when storage would not take it. */
  key: string | null;
}

const PREFIX = `${STORAGE_KEY}:pending:`;
/** Changes made before this moment were replaced by a reset, an import or a restore. */
const REPLACED_KEY = `${STORAGE_KEY}:replaced`;
/** Re-saving the same lesson and section within this window is skipped, to avoid needless writes. */
const VISIT_REFRESH_MS = 60_000;

let last = 0;
export const stamp = (): number => (last = Math.max(Date.now(), last + 0.001));

/** Apply one change. Returns the object it was given when there is nothing to change. */
export function applyOp(d: ProgressData, op: Op): ProgressData {
  switch (op.type) {
    case 'read':
      return d.read[op.slug] ? d : { ...d, read: { ...d.read, [op.slug]: op.at } };
    case 'solved':
      return d.solved[op.id] ? d : { ...d, solved: { ...d.solved, [op.id]: op.at } };
    case 'quiz':
      // Keep the best attempt, whichever tab made it.
      return d.quiz[op.slug] && d.quiz[op.slug].correct >= op.correct ? d : { ...d, quiz: { ...d.quiz, [op.slug]: { correct: op.correct, total: op.total, at: op.at } } };
    case 'bookmark': {
      // What was asked for, add or remove, not a flip of whatever is stored.
      if (Boolean(d.bookmarks[op.slug]) === op.add) return d;
      const bookmarks = { ...d.bookmarks };
      if (op.add) bookmarks[op.slug] = op.at;
      else delete bookmarks[op.slug];
      return { ...d, bookmarks };
    }
    case 'visit': {
      const lv = d.lastVisit;
      // Opening a lesson again must not forget the section the learner had reached in it.
      const section = lv && lv.slug === op.slug && op.section === null ? lv.section : op.section;
      if (lv && lv.slug === op.slug && lv.section === section && op.at - lv.at < VISIT_REFRESH_MS) return d;
      return { ...d, lastVisit: { slug: op.slug, section, at: op.at } };
    }
  }
}

/** Stored text is never trusted: a change must pass the same rules as the progress it would become part of. */
function validOp(value: unknown): value is Op {
  if (typeof value !== 'object' || value === null) return false;
  const op = value as Record<string, unknown>;
  const patch: Record<string, unknown> = { ...emptyProgress() };
  if (op.type === 'read') patch.read = { [String(op.slug)]: op.at };
  else if (op.type === 'solved') patch.solved = { [String(op.id)]: op.at };
  else if (op.type === 'quiz') patch.quiz = { [String(op.slug)]: { correct: op.correct, total: op.total, at: op.at } };
  else if (op.type === 'bookmark' && typeof op.add === 'boolean') patch.bookmarks = { [String(op.slug)]: op.at };
  else if (op.type === 'visit') patch.lastVisit = { slug: op.slug, section: op.section, at: op.at };
  else return false;
  return parseProgress(patch, 'strict').errors.length === 0;
}

export function writeJournal(op: Op, order: number): string | null {
  const key = `${PREFIX}${order}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    localStorage.setItem(key, JSON.stringify({ v: 2, order, op }));
    return key;
  } catch {
    return null;
  }
}

/** Saved changes waiting to go into the record, oldest first. Entries written by a newer version are left alone. */
export function readJournal(): Pending[] {
  const found: Pending[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(PREFIX)) continue;
      try {
        const entry = JSON.parse(localStorage.getItem(key) ?? '') as { v?: unknown; order?: unknown; op?: unknown };
        if (entry.v === 2 && typeof entry.order === 'number' && validOp(entry.op)) found.push({ op: entry.op, order: entry.order, key });
      } catch {
        /* unreadable: leave it */
      }
    }
  } catch {
    return [];
  }
  return found.sort((a, b) => a.order - b.order);
}

export function removeJournal(entries: Pending[]): void {
  for (const { key } of entries) {
    if (!key) continue;
    try {
      localStorage.removeItem(key);
    } catch {
      /* it will be applied again, which changes nothing */
    }
  }
}

export function replacedAt(): number {
  try {
    return Number(localStorage.getItem(REPLACED_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function markReplaced(order: number): void {
  try {
    localStorage.setItem(REPLACED_KEY, String(order));
  } catch {
    /* only matters for a change left behind by a tab that crashed */
  }
}
