/**
 * Reading and writing the live progress record. The record keeps the same `{ state, version }` shape as before.
 * Nothing here holds state between calls: every read goes to storage, because another tab may have written.
 */
import { saveBackup } from './backupStorage';
import { emptyProgress, isEmptyProgress, parseProgress, PROGRESS_SCHEMA_VERSION, type ProgressData } from './progressData';

export const STORAGE_KEY = 'systemsense:progress';
/** Where unreadable stored text is parked, so a corrupted record is never just overwritten. */
export const CORRUPT_KEY = 'systemsense:progress:corrupt';

/**
 * ok           the record can be read and written
 * newer        a newer version of the app wrote it: never written here
 * blocked      it is unreadable and could not be copied aside: never written here
 * unavailable  the browser gives no access to storage
 */
export type StoredKind = 'ok' | 'newer' | 'blocked' | 'unavailable';

export interface Stored {
  kind: StoredKind;
  data: ProgressData;
  /** The text in storage, or null when there is none. */
  raw: string | null;
  /** Set when writing would change the shape or leave entries out: the original to copy first. */
  original?: { state: unknown; version: number };
}

function browserStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Copy unreadable text aside without replacing an earlier, different copy. */
function park(ls: Storage, raw: string): boolean {
  try {
    const held = ls.getItem(CORRUPT_KEY);
    if (held === raw) return true;
    ls.setItem(held === null ? CORRUPT_KEY : `${CORRUPT_KEY}:${Date.now()}`, raw);
    return true;
  } catch {
    return false;
  }
}

export function readStored(): Stored {
  const none = (kind: StoredKind, raw: string | null = null): Stored => ({ kind, data: emptyProgress(), raw });
  const ls = browserStorage();
  if (!ls) return none('unavailable');
  let raw: string | null;
  try {
    raw = ls.getItem(STORAGE_KEY);
  } catch {
    return none('unavailable');
  }
  if (raw === null) return none('ok');

  let record: { state?: unknown; version?: unknown } | null = null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && 'state' in parsed) record = parsed;
  } catch {
    /* handled below */
  }
  const version = record?.version ?? PROGRESS_SCHEMA_VERSION;
  if (!record || typeof version !== 'number') return none(park(ls, raw) ? 'ok' : 'blocked', raw);

  const read = parseProgress(record.state, 'lenient');
  if (version > PROGRESS_SCHEMA_VERSION) return { kind: 'newer', data: read.data, raw };
  const changes = record.version !== PROGRESS_SCHEMA_VERSION || read.dropped > 0;
  const worthKeeping = read.dropped > 0 || !isEmptyProgress(read.data);
  return { kind: 'ok', data: read.data, raw, original: changes && worthKeeping ? { state: record.state, version } : undefined };
}

/** The progress in a record's text, or null when this version cannot use it. No record at all is empty progress. */
export function readRecord(raw: string | null): ProgressData | null {
  if (raw === null) return emptyProgress();
  try {
    const record = JSON.parse(raw) as { state?: unknown; version?: unknown } | null;
    if (!record || typeof record !== 'object' || !('state' in record)) return null;
    if (typeof record.version === 'number' && record.version > PROGRESS_SCHEMA_VERSION) return null;
    return parseProgress(record.state, 'lenient').data;
  } catch {
    return null;
  }
}

const serializeRecord = (data: ProgressData): string => JSON.stringify({ state: data, version: PROGRESS_SCHEMA_VERSION });

/**
 * Write `data` over the record that `stored` describes. An original that is about to be reshaped is copied to the
 * safety slot first; if that fails, nothing is written. Returns false when nothing was written.
 */
export function writeStored(stored: Stored, data: ProgressData): boolean {
  if (stored.kind !== 'ok') return false;
  if (stored.original && !saveBackup('migration', stored.original.state, stored.original.version)) return false;
  try {
    const ls = browserStorage();
    if (!ls) return false;
    ls.setItem(STORAGE_KEY, serializeRecord(data));
    return true;
  } catch {
    return false;
  }
}

/** The stored text exactly as it is, for the learner to download when this version cannot use it. */
export function storedRecordText(): string | null {
  try {
    return browserStorage()?.getItem(STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}
