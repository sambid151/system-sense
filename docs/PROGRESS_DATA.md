# Learner progress: data, migration and backup

Progress is stored only in the learner's browser (localStorage). Nothing is sent anywhere. This note is the
reference for the stored shape, how older data is migrated, and how backup and restore work. The code lives in
`src/store/`.

## Storage keys

| Key | Holds | Written by |
| --- | --- | --- |
| `systemsense:progress` | The live record: `{ "state": <ProgressData>, "version": 2 }` | `progressStorage.ts` |
| `systemsense:progress:backup` | One automatic safety copy: `{ reason, savedAt, schemaVersion, data }` | `backupStorage.ts` |
| `systemsense:progress:corrupt` | Raw text of a record that could not be read, parked instead of overwritten. A second, different one goes to `…:corrupt:<time>` | `progressStorage.ts` |
| `systemsense:progress:rev` | A counter of locked writes of the record, used to tell whether a tab's copy is behind | `progressLock.ts` |
| `systemsense:progress:pending:<order>-<random>` | One change not yet in the record. Removed once it is | `progressJournal.ts` |
| `systemsense:progress:replaced` | When the record was last reset, imported or restored; older pending changes are dropped | `progressJournal.ts` |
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

`progressStorage.ts` validates on **every** read, so even current-version data is never trusted. Before anything is
rewritten in a new shape or any entry is left out, the untouched stored data is copied to the safety slot (reason
`migration`). If that copy fails, the record is not rewritten. An unreadable stored string, or JSON that is not a
`{ state, version }` record, is parked under `systemsense:progress:corrupt` and the app starts empty; if it cannot be
parked, it is left in place and nothing is written.

## A record from a newer version

A record whose `version` is above 2 is **never written**, by any action, including by a tab that was
already open when it appeared.

- The fields this build knows are shown. Changes made in the tab stay in memory only.
- A warning on every page says so, offers Reload, and offers "Download saved record" (the stored text, unchanged).
- Export, import, restore and reset are off.
- A safety copy saved by a newer version is never overwritten, even after going back to an older build. Reset, import
  and restore are refused while it is there.

A newer build **must raise the version number** whenever it changes the shape: unknown fields in a version 2 record
are not detected, and are lost on the next write.

## Several tabs

A tab never writes its own memory over the record. Each action reads the record as stored now, applies only its own
change, and writes only if something changed. Tabs follow each other through the `storage` event (and `pageshow`);
following never writes, so tabs cannot loop.

| Change | When tabs disagree |
| --- | --- |
| Read, lab solved | Kept from either tab; the earlier time wins |
| Quiz | The better score wins |
| Bookmark | What the learner asked for in that tab (add or remove), applied to the stored record |
| Resume position | The last one written |
| Reset, import, restore | Replace the whole record. Other tabs' later actions apply on top, so reset records do not return |

### Taking turns (Web Locks)

Where the browser has `navigator.locks` (Chrome and Edge 69+, Firefox 96+, Safari and iOS Safari 15.4+, "widely
available" since March 2022, and only in a secure context: HTTPS or localhost), **the record is written only while
holding the exclusive lock `systemsense:progress`**. That covers lesson, lab, quiz, bookmark and resume changes, import,
restore, reset, the upgrade of an old record, and the safety copies taken by all of these.

**A change is saved first, then put in the record.** The moment it is made it is written under its own
`pending` key, which overwrites nothing. Whoever next holds the lock applies every pending change made before its turn,
writes the record and removes those keys. So closing, reloading or crashing a tab loses nothing, and no write ever has
to happen without the lock.

**Knowing a copy is current.** localStorage has no transactions, and each tab reads a cached copy that can be behind
even when the lock is granted. After writing, a tab bumps `…:rev` and holds a second lock named
`systemsense:progress:written:<rev>`. Locks are shared accurately, so the next writer waits until its own copy shows at
least that number. A tab holds at most one such marker, lets it go when a later write arrives, and the browser releases
it when the tab goes.

* **Order.** Each change and replacement asks for the lock on its own, and the browser grants in the order asked. A
  change made before a reset is erased by it (and is in the safety copy); one made after it survives.
* **On screen.** A change appears at once. Import, restore and reset report success only after they are saved.
* **When another tab holds things up** (frozen, for example): a change waits as long as it takes, and after 2 s a
  message says it is waiting. A replacement gives up after 2 s and changes nothing.
* **When this tab's copy stays behind** for 5 s, nothing is written. The change stays pending, the message shows, and it
  is tried again when storage next changes or another change is made.

**After a crash or a full disk (checked in Phase 6D).** The record is written first and the pending keys are removed
afterwards, in the order they were made. A tab that dies between the two leaves keys whose changes the record already
holds; the next writer applies them again, which changes nothing, because every change is idempotent (a first read
or solve time is kept, the best quiz score is kept, a bookmark is set to what was asked for, a lesson visit within a
minute of the same one is skipped). Leftover changes are always replayed in order together with any newer ones, so a
bookmark added and then removed ends removed. A reset, import or restore removes the earlier keys itself and records a
cut-off, so a key that survives (say, the cut-off could not be stored) still cannot bring an old change back.
If the record cannot be written, the pending keys stay and nothing is lost; if a pending key cannot be written, the
record is still written from memory; if neither can, the change shows on screen with an "unsaved" message and is
retried on the next change. Two tabs acting in the same millisecond cannot be ordered; the later is then counted as
earlier, which for a reset means it goes into the safety copy rather than being lost.

### Where this does not reach

* Browsers without Web Locks, and pages served over plain HTTP from a host other than localhost. There, each change is
  applied to the stored record at once, and two tabs writing in the same instant can still collide.
* Tabs still running an older build. A build from before 6A writes its whole memory over the record. Builds from 6A on
  apply changes to the record but do not take turns (or, for 6A.1, can write after a 2 s wait without the lock). A tab
  on top of such a collision merges the two records (`mergeProgress.ts`; an empty record wins).
* A tab closed within milliseconds of writing, while another writes: its marker goes with it, so the other tab does not
  know to wait for that last write.
* A change left pending by a crashed tab is only added when another change is made or the app is opened again.
* In WebKit, closing a tab may run no page events. That no longer matters: nothing needs to happen as a tab closes.

## Writes that fail

The change stays on screen, a warning says it is unsaved, and it is applied again with the next successful write. It
is dropped if progress is reset in another tab. If the browser denies storage altogether, the app works in memory and
says so.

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
`systemsense:progress:backup`. If that copy cannot be written, **nothing is changed or deleted**. The same applies if
the new record cannot be written.
A copy is not written when there is nothing to protect, so an empty reset or import never overwrites an earlier
useful copy. The Progress page offers "Restore safety copy", which is itself undoable because restoring saves
the state it replaces.

Only one copy is kept (the most recent that held progress).

## Changing the schema (checklist for v3)

1. Bump `PROGRESS_SCHEMA_VERSION` and extend `ProgressData` and `parseProgress` (lenient and strict).
2. Add a fixture of real v2 data to `progressFixtures.ts` and tests that it migrates unchanged.
3. Decide whether `BACKUP_FORMAT_VERSION` must change (only if the wrapper changes).
4. Run `npm test`: `progressData.test.ts`, `progress.store.test.ts`, `progress.sync.test.ts`, `mergeProgress.test.ts`
   and `backup.test.ts` cover migration, reloads, several tabs, newer and damaged data, failed writes and imports.
5. Extend `mergeProgress` for any new field.
