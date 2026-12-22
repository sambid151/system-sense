/**
 * Export and import of learner progress as a versioned JSON file. Pure functions only: reading a file
 * never touches the store, so a file that fails any check changes nothing. File contents are only ever
 * parsed as data with JSON.parse and copied field by field after validation; they are never evaluated.
 */
import { conceptStatus, isEmptyProgress, parseProgress, PROGRESS_SCHEMA_VERSION, type ProgressData } from './progressData';

export const BACKUP_APP = 'systemsense';
export const BACKUP_KIND = 'progress-backup';
/** Version of the file wrapper below, separate from the schema of the progress inside it. */
export const BACKUP_FORMAT_VERSION = 1;
/** Real files are a few KB. Anything near this size is not a progress backup. */
export const MAX_BACKUP_CHARS = 1_000_000;

export interface BackupFile {
  app: typeof BACKUP_APP;
  kind: typeof BACKUP_KIND;
  formatVersion: number;
  schemaVersion: number;
  exportedAt: string;
  data: ProgressData;
}

export function createBackup(data: ProgressData, now: Date = new Date()): BackupFile {
  return { app: BACKUP_APP, kind: BACKUP_KIND, formatVersion: BACKUP_FORMAT_VERSION, schemaVersion: PROGRESS_SCHEMA_VERSION, exportedAt: now.toISOString(), data };
}

export const serializeBackup = (file: BackupFile): string => `${JSON.stringify(file, null, 2)}\n`;

const pad = (n: number) => String(n).padStart(2, '0');

/** systemsense-progress-2026-12-21.json, using the learner's local date. */
export const backupFilename = (now: Date = new Date()): string => `systemsense-progress-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;

export type ImportErrorCode = 'too-large' | 'not-json' | 'not-a-backup' | 'newer-format' | 'newer-schema' | 'invalid-data';

export type ImportResult =
  | { ok: true; data: ProgressData; schemaVersion: number; exportedAt: Date | null }
  | { ok: false; code: ImportErrorCode; message: string; details: string[] };

const fail = (code: ImportErrorCode, message: string, details: string[] = []): ImportResult => ({ ok: false, code, message, details: details.slice(0, 5) });

/** Validate the text of a chosen file. Either every check passes and the data is returned, or nothing is. */
export function parseBackup(text: string): ImportResult {
  if (text.length > MAX_BACKUP_CHARS) return fail('too-large', 'This file is too large to be a SystemSense progress backup.');
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return fail('not-json', 'This file is not valid JSON, so it cannot be a SystemSense backup. It may be damaged or cut short.');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return fail('not-a-backup', 'This file is not a SystemSense progress backup.');
  const f = parsed as Record<string, unknown>;
  if (f.app !== BACKUP_APP || f.kind !== BACKUP_KIND) return fail('not-a-backup', 'This file is not a SystemSense progress backup.');

  if (!Number.isInteger(f.formatVersion) || (f.formatVersion as number) < 1) return fail('invalid-data', 'The backup file header is damaged (unreadable format version).');
  if ((f.formatVersion as number) > BACKUP_FORMAT_VERSION) return fail('newer-format', 'This backup was made by a newer version of SystemSense. Update the app, then import it again.');

  if (!Number.isInteger(f.schemaVersion) || (f.schemaVersion as number) < 1) return fail('invalid-data', 'The backup file header is damaged (unreadable data version).');
  if ((f.schemaVersion as number) > PROGRESS_SCHEMA_VERSION) return fail('newer-schema', 'This backup holds progress saved in a newer format than this version of SystemSense understands. Update the app, then import it again.');

  const headerProblems: string[] = [];
  for (const k of Object.keys(f)) if (!['app', 'kind', 'formatVersion', 'schemaVersion', 'exportedAt', 'data'].includes(k)) headerProblems.push(`${k}: unexpected field`);
  if (typeof f.exportedAt !== 'string' || f.exportedAt.length > 40) headerProblems.push('exportedAt: must be a date string');
  if (typeof f.data !== 'object' || f.data === null) headerProblems.push('data: missing');
  if (headerProblems.length) return fail('invalid-data', 'The backup file is not in the expected layout, so nothing was imported.', headerProblems);

  const result = parseProgress(f.data, 'strict');
  if (result.errors.length) {
    return fail('invalid-data', `The progress inside this file failed validation (${result.errors.length} problem${result.errors.length === 1 ? '' : 's'}), so nothing was imported.`, result.errors);
  }
  const when = new Date(f.exportedAt as string);
  return { ok: true, data: result.data, schemaVersion: f.schemaVersion as number, exportedAt: Number.isNaN(when.getTime()) ? null : when };
}

export interface ProgressDigest {
  conceptsRead: number;
  conceptsDone: number;
  labsSolved: number;
  buildScenarios: number;
  quizzesAttempted: number;
  quizzesPerfect: number;
  bookmarks: number;
  /** Entries that do not match any lesson or lab in this version of the curriculum. They are kept but not counted. */
  unrecognised: number;
  empty: boolean;
}

interface CatalogRef {
  slug: string;
  simId?: string;
}

/** Plain-language counts of a progress record, measured against the live catalog, for import and restore previews. */
export function digestProgress(data: ProgressData, concepts: CatalogRef[], labIds: string[]): ProgressDigest {
  const slugs = new Set(concepts.map((c) => c.slug));
  const labs = new Set(labIds);
  const solvedLabs = Object.keys(data.solved).filter((k) => labs.has(k));
  const solvedBuilds = Object.keys(data.solved).filter((k) => k.startsWith('build:'));
  const known = (keys: string[]) => keys.filter((k) => slugs.has(k)).length;
  const attempted = Object.keys(data.quiz).filter((k) => slugs.has(k));
  const unrecognised =
    Object.keys(data.read).length - known(Object.keys(data.read)) +
    Object.keys(data.solved).length - solvedLabs.length - solvedBuilds.length +
    Object.keys(data.quiz).length - attempted.length +
    Object.keys(data.bookmarks).length - known(Object.keys(data.bookmarks));
  return {
    conceptsRead: known(Object.keys(data.read)),
    conceptsDone: concepts.filter((c) => conceptStatus(data, c.slug, c.simId).done).length,
    labsSolved: solvedLabs.length,
    buildScenarios: solvedBuilds.length,
    quizzesAttempted: attempted.length,
    quizzesPerfect: attempted.filter((k) => data.quiz[k].correct === data.quiz[k].total).length,
    bookmarks: known(Object.keys(data.bookmarks)),
    unrecognised,
    empty: isEmptyProgress(data),
  };
}
