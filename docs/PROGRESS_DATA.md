# Learner progress: data, migration and backup

Progress is stored only in the learner's browser (localStorage). Nothing is sent anywhere. This note is the
reference for the stored shape, how older data is migrated, and how backup and restore work. The code lives in
`src/store/`.

## Storage keys

| Key | Holds | Written by |
| --- | --- | --- |
| `systemsense:progress` | The live record: `{ "state": <ProgressData>, "version": 2 }` (zustand `persist` envelope) | `progress.ts` |
| `systemsense:progress:backup` | One automatic safety copy: `{ reason, savedAt, schemaVersion, data }` | `backupStorage.ts` |
| `systemsense:progress:corrupt` | Raw text of a stored record that could not be read, parked instead of overwritten | `progress.ts` |
| `systemsense:theme` | Theme preference. Separate from progress and never touched by migration, import or reset | `theme.ts` |

## Schema

```ts
interface ProgressData {
  read:      Record<string, number>;                         // lesson slug -> time first read (ms since epoch)
  solved:    Record<string, number>;                         // lab id or "build:<scenario>" -> time solved
  quiz:      Record<string, { correct: number; total: number; at?: number }>; // best attempt per lesson
  bookmarks: Record<string, number>;                         // lesson slug -> time bookmarked
  lastVisit: { slug: string; section: string | null; at: number } | null;   // v2: where "continue" resumes
}
```

| Version | Shape |
| --- | --- |
| 1 | `read`, `solved`, `quiz` (`correct`, `total`), `bookmarks` |
| 2 | v1 plus `lastVisit`, and an optional `at` on quiz records (only set for results recorded from v2 on) |

Rules enforced by `parseProgress` (`progressData.ts`): keys match `^[A-Za-z0-9][A-Za-z0-9:_-]{0,79}$` and are not
`constructor`, `prototype` and similar; timestamps are finite numbers above 0; quiz scores are whole numbers with
`0 <= correct <= total`; `section` matches `^[a-z][a-z-]{0,39}$`; at most 2000 entries per map.

Entries for lessons or labs that are no longer in the catalog are kept (they are simply not counted), so removing
a lesson never deletes a learner's history.

## Derived learning states

These are worked out from the saved data each time (`conceptStatus` in `progressData.ts`, labels in
`curriculum.ts`). Nothing about them is stored, so changing the rule changes no saved record.

| State | Rule |
| --- | --- |
| Not started | no `read`, `solved` or `quiz` entry (a bookmark or `lastVisit` alone does not count) |
| In progress | some of the lesson's activities, not all |
| Completed | read, lab solved where the lesson has one, and a `quiz` record with any score |
| Mastered | completed, and `correct === total` |

Before slice 5B, "done" also required full marks. `quiz` still holds the best attempt, as before.

## Migration (v1 to v2)

There is no separate "upgrade step": every version is read by the same tolerant reader, `migrateProgress`.

- Every valid entry is carried over exactly, timestamps included. Old quiz records get no invented `at`.
- `lastVisit` starts as `null`. "Continue learning" then falls back to the most recently read unfinished lesson.
- Invalid entries (wrong type, negative timestamp, bad key) are left out one by one; they never cause valid
  entries to be dropped, and the function never throws.
- It is repeatable: migrating already-migrated data returns the same result.

`progress.ts` wires this in two places, because zustand only calls `migrate` when the stored version differs:

- `migrate` runs for any other stored version (1, or a newer one).
- `merge` runs on **every** load, so even current-version data is validated and never trusted.

Before anything is rewritten or any entry is left out, the untouched stored data is copied to the safety slot
(reason `migration`). Data from a newer build (version above 2) is read for the fields this build knows, and the
original is kept in the safety slot first. An unreadable stored string, or valid JSON that is not a
`{ state, version }` record, is parked under `systemsense:progress:corrupt` and the app starts empty.

## Export and import

The exported file (`systemsense-progress-YYYY-MM-DD.json`) is:

```json
{
  "app": "systemsense",
  "kind": "progress-backup",
  "formatVersion": 1,
  "schemaVersion": 2,
  "exportedAt": "2026-12-21T10:30:00.000Z",
  "data": { "read": {}, "solved": {}, "quiz": {}, "bookmarks": {}, "lastVisit": null }
}
```

`formatVersion` is the wrapper; `schemaVersion` is the progress inside it.

Import (`backup.ts`, `parseBackup`) is all-or-nothing and **strict**, unlike the tolerant load path:

1. Reject files over 1,000,000 characters, text that is not JSON, and JSON that is not a SystemSense progress backup.
2. Reject a newer `formatVersion` or `schemaVersion` with a message to update the app.
3. Reject unexpected fields at every level and any invalid entry. The first five problems are shown.
4. Only a fully valid file reaches the preview. File contents are only parsed with `JSON.parse` and copied field by
   field; they are never evaluated, and are rendered as text.

The Progress page then shows a before/after table and warns when the file holds less than the current progress.
Nothing changes until the learner confirms.

## Safety copy

`replaceProgress` (import and restore) and `reset` first copy the current progress to
`systemsense:progress:backup`. If that copy cannot be written, an import or restore changes nothing. After
the replacement the write is verified, and if the browser refused it the previous progress is put back.
A copy is not written when there is nothing to protect, so an empty reset or import never overwrites an earlier
useful copy. The Progress page offers "Restore safety copy", which is itself undoable because restoring saves
the state it replaces.

Only one copy is kept (the most recent that held progress).

## Changing the schema (checklist for v3)

1. Bump `PROGRESS_SCHEMA_VERSION` and extend `ProgressData` and `parseProgress` (lenient and strict).
2. Add a fixture of real v2 data to `progressFixtures.ts` and tests that it migrates unchanged.
3. Decide whether `BACKUP_FORMAT_VERSION` must change (only if the wrapper changes).
4. Run `npm test`: `progressData.test.ts`, `progress.store.test.ts` and `backup.test.ts` cover migration, reloads,
   damaged data, failed writes and import validation.
