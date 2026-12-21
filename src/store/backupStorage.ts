/**
 * The one automatic safety copy of learner progress, kept in localStorage beside the live data.
 * It is written before anything that replaces or discards progress (import, restore, reset, migration),
 * so those actions can always be undone from the Progress page.
 */
import { PROGRESS_SCHEMA_VERSION } from './progressData';

export const BACKUP_SLOT = 'systemsense:progress:backup';

export type BackupReason = 'import' | 'restore' | 'reset' | 'migration';

export interface StoredBackup {
  reason: BackupReason;
  savedAt: number;
  /** Schema the data was saved under. The data itself is untrusted until it passes strict parsing. */
  schemaVersion: number;
  data: unknown;
}

const REASONS: BackupReason[] = ['import', 'restore', 'reset', 'migration'];

function slot(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * Returns false when the copy could not be written: storage full, blocked or unavailable, or the slot holds a copy
 * from a newer version of the app, which is never overwritten.
 */
export function saveBackup(reason: BackupReason, data: unknown, schemaVersion = PROGRESS_SCHEMA_VERSION, now = Date.now()): boolean {
  const ls = slot();
  if (!ls) return false;
  const held = readBackup();
  if (held && held.schemaVersion > PROGRESS_SCHEMA_VERSION) return false;
  try {
    const record: StoredBackup = { reason, savedAt: now, schemaVersion, data };
    ls.setItem(BACKUP_SLOT, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export function readBackup(): StoredBackup | null {
  const ls = slot();
  if (!ls) return null;
  try {
    const raw = ls.getItem(BACKUP_SLOT);
    if (raw === null) return null;
    const v: unknown = JSON.parse(raw);
    if (typeof v !== 'object' || v === null) return null;
    const r = v as Record<string, unknown>;
    if (!REASONS.includes(r.reason as BackupReason) || typeof r.savedAt !== 'number' || !Number.isFinite(r.savedAt) || typeof r.schemaVersion !== 'number') return null;
    return { reason: r.reason as BackupReason, savedAt: r.savedAt, schemaVersion: r.schemaVersion, data: r.data };
  } catch {
    return null;
  }
}

export function clearBackup(): void {
  try {
    slot()?.removeItem(BACKUP_SLOT);
  } catch {
    /* nothing to clear */
  }
}
