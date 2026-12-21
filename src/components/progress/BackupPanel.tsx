import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { AlertTriangle, Download, RotateCcw, Upload } from 'lucide-react';
import { CONCEPTS } from '../../data/catalog';
import { SIMS } from '../../sims/registry';
import { backupFilename, createBackup, digestProgress, MAX_BACKUP_CHARS, parseBackup, serializeBackup, type ProgressDigest } from '../../store/backup';
import { readBackup, type BackupReason } from '../../store/backupStorage';
import { useProgress } from '../../store/progress';
import { parseProgress, PROGRESS_SCHEMA_VERSION, type ProgressData } from '../../store/progressData';
import { Card } from '../ui';

const SIM_IDS = SIMS.map((s) => s.id);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const REASON_TEXT: Record<BackupReason, string> = {
  import: 'before an import',
  restore: 'before a restore',
  reset: 'before a reset',
  migration: 'before an update to the saved format',
};

interface Pending {
  source: 'import' | 'restore';
  data: ProgressData;
  label: string;
  /** Entries in a safety copy that were unusable and will be left out. Always 0 for imported files, which are all-or-nothing. */
  dropped: number;
}

interface Notice {
  tone: 'ok' | 'error';
  text: string;
  details?: string[];
}

const buttonClass = 'inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:border-primary disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-10';

const ROWS: { label: string; get: (d: ProgressDigest) => number }[] = [
  { label: 'Concepts complete', get: (d) => d.conceptsDone },
  { label: 'Lessons read', get: (d) => d.conceptsRead },
  { label: 'Labs solved', get: (d) => d.labsSolved },
  { label: 'Build scenarios solved', get: (d) => d.buildScenarios },
  { label: 'Quizzes taken', get: (d) => d.quizzesAttempted },
  { label: 'Bookmarks', get: (d) => d.bookmarks },
];

/** Export, import, restore and reset. Nothing here changes saved progress until the learner confirms a preview. */
export function BackupPanel() {
  const data = useProgress(useShallow((s): ProgressData => ({ read: s.read, solved: s.solved, quiz: s.quiz, bookmarks: s.bookmarks, lastVisit: s.lastVisit })));
  const replaceProgress = useProgress((s) => s.replaceProgress);
  const reset = useProgress((s) => s.reset);
  // A record this version must not touch cannot be exported, replaced or reset from here.
  const locked = useProgress((s) => s.storageStatus === 'newer' || s.storageStatus === 'blocked');
  const [pending, setPending] = useState<Pending | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  /** A replacement or reset is waiting to be saved; stops a second press. */
  const [busy, setBusy] = useState(false);
  const [backupTick, setBackupTick] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // The safety copy lives in localStorage, not in the store: re-read it after anything here, or in another tab, may
  // have written it.
  const backup = useMemo(() => readBackup(), [backupTick, data]);
  const current = useMemo(() => digestProgress(data, CONCEPTS, SIM_IDS), [data]);
  const incoming = useMemo(() => (pending ? digestProgress(pending.data, CONCEPTS, SIM_IDS) : null), [pending]);
  const backupDigest = useMemo(() => (backup ? digestProgress(parseProgress(backup.data, 'lenient').data, CONCEPTS, SIM_IDS) : null), [backup]);

  useEffect(() => {
    if (pending) previewRef.current?.focus();
  }, [pending]);

  const onExport = () => {
    const now = new Date();
    const name = backupFilename(now);
    const url = URL.createObjectURL(new Blob([serializeBackup(createBackup(data, now))], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice({ tone: 'ok', text: `Saved ${name}. Keep it somewhere safe. You can import it here, on any device, to bring your progress back.` });
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = ''; // so choosing the same file again still fires
    if (!file) return;
    setNotice(null);
    setPending(null);
    if (file.size > MAX_BACKUP_CHARS * 2) {
      setNotice({ tone: 'error', text: 'This file is too large to be a SystemSense progress backup. Nothing was imported.' });
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      setNotice({ tone: 'error', text: 'This file could not be read. Nothing was imported.' });
      return;
    }
    const result = parseBackup(text);
    if (!result.ok) {
      setNotice({ tone: 'error', text: result.message, details: result.details });
      return;
    }
    const when = result.exportedAt ? ` · exported ${result.exportedAt.toLocaleDateString()}` : '';
    setPending({ source: 'import', data: result.data, label: `${file.name}${when}`, dropped: 0 });
  };

  const onRestore = () => {
    if (!backup) return;
    if (backup.schemaVersion > PROGRESS_SCHEMA_VERSION) {
      setNotice({ tone: 'error', text: 'This safety copy was saved by a newer version of SystemSense and cannot be restored here.' });
      return;
    }
    setNotice(null);
    const parsed = parseProgress(backup.data, 'lenient');
    setPending({ source: 'restore', data: parsed.data, label: `the safety copy from ${new Date(backup.savedAt).toLocaleString()}`, dropped: parsed.dropped });
  };

  const onConfirm = async () => {
    if (!pending || busy) return;
    setBusy(true);
    const result = await replaceProgress(pending.data, pending.source);
    setBusy(false);
    if (result.ok) {
      setNotice({ tone: 'ok', text: `Progress ${pending.source === 'import' ? 'imported' : 'restored'}. What you had before was saved as a safety copy, so this can be undone.` });
      setPending(null);
    } else {
      setNotice({ tone: 'error', text: result.error });
    }
    setBackupTick((t) => t + 1);
  };

  const onReset = async () => {
    if (busy) return;
    setBusy(true);
    const result = await reset();
    setBusy(false);
    setConfirmingReset(false);
    setPending(null);
    setNotice(result.ok ? { tone: 'ok', text: 'Progress reset. A safety copy was saved, so you can bring it back with "Restore safety copy" below.' } : { tone: 'error', text: result.error });
    setBackupTick((t) => t + 1);
  };

  const losing = incoming ? ROWS.filter((r) => r.get(incoming) < r.get(current)).map((r) => r.label.toLowerCase()) : [];

  return (
    <Card className="p-5">
      <h2 className="font-semibold text-ink">Backup and restore</h2>
      <p className="mt-1 text-sm text-muted">Your progress is saved only in this browser. Export it to keep a copy or move it to another device.</p>

      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={onExport} disabled={current.empty || locked} className={buttonClass}>
          <Download className="size-4" aria-hidden /> Export progress
        </button>
        <button type="button" onClick={() => fileInput.current?.click()} disabled={locked} className={buttonClass}>
          <Upload className="size-4" aria-hidden /> Import progress…
        </button>
        <input ref={fileInput} type="file" accept=".json,application/json" onChange={onFile} className="hidden" aria-label="Choose a progress backup file" tabIndex={-1} />
      </div>
      {locked ? (
        <p className="mt-2 text-sm text-muted">Export, import and reset are off while your saved progress cannot be used by this version. See the message at the top of the page.</p>
      ) : (
        current.empty && <p className="mt-2 text-xs text-muted">There is nothing to export yet.</p>
      )}

      <div role="status" className={notice?.tone === 'ok' ? 'mt-4' : undefined}>
        {notice?.tone === 'ok' && <p className="rounded-xl border border-accent/30 bg-accent-soft p-3 text-sm text-ink">{notice.text}</p>}
      </div>
      {notice?.tone === 'error' && (
        <div role="alert" className="mt-4 rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm text-ink">
          <p className="flex items-start gap-2 font-medium"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger-text" aria-hidden /> {notice.text}</p>
          {notice.details && notice.details.length > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-9 font-mono text-xs text-muted">
              {notice.details.map((d) => <li key={d}>{d}</li>)}
            </ul>
          )}
          <p className="mt-2 pl-6 text-muted">Your saved progress was not changed.</p>
        </div>
      )}

      {pending && incoming && (
        <div ref={previewRef} tabIndex={-1} className="mt-4 rounded-xl border border-primary/40 bg-primary-soft/40 p-4" aria-labelledby="restore-preview-title">
          <h3 id="restore-preview-title" className="font-semibold text-ink">Replace your progress with {pending.label}?</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Your current progress compared with the progress to be restored</caption>
              <thead>
                <tr className="text-xs text-muted">
                  <th scope="col" className="py-1 pr-4 font-medium">&nbsp;</th>
                  <th scope="col" className="py-1 pr-4 font-medium">Now</th>
                  <th scope="col" className="py-1 font-medium">After</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => {
                  const before = r.get(current);
                  const after = r.get(incoming);
                  return (
                    <tr key={r.label} className="border-t border-line">
                      <th scope="row" className="py-1.5 pr-4 font-normal text-ink">{r.label}</th>
                      <td className="py-1.5 pr-4 font-mono text-ink">{before}</td>
                      <td className={`py-1.5 font-mono ${after < before ? 'font-semibold text-danger-text' : 'text-ink'}`}>
                        {after}
                        {after < before && <span className="block font-sans text-xs font-normal">fewer</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {losing.length > 0 && !current.empty && (
            <p className="mt-3 flex items-start gap-2 text-sm text-ink"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn-text" aria-hidden /> This has less than you have now ({losing.join(', ')}). Your current progress is saved as a safety copy first, so you can switch back.</p>
          )}
          {incoming.empty && <p className="mt-3 text-sm text-ink">This contains no progress at all, so confirming will clear yours (after saving a safety copy).</p>}
          {incoming.unrecognised > 0 && <p className="mt-3 text-sm text-muted">{incoming.unrecognised} entr{incoming.unrecognised === 1 ? 'y does' : 'ies do'} not match any lesson or lab in this version. They are kept but not counted.</p>}
          {pending.dropped > 0 && <p className="mt-3 text-sm text-muted">{pending.dropped} unreadable entr{pending.dropped === 1 ? 'y' : 'ies'} in this copy will be left out.</p>}
          <p className="mt-3 text-sm text-muted">Nothing changes until you confirm.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" onClick={onConfirm} disabled={busy} className="inline-flex min-h-11 items-center rounded-xl bg-primary-fill px-4 text-sm font-semibold text-on-primary transition hover:bg-primary-fill-hover sm:min-h-10">Replace my progress</button>
            <button type="button" onClick={() => setPending(null)} className={buttonClass}>Cancel</button>
          </div>
        </div>
      )}

      {backup && backupDigest && !pending && !locked && (
        <div className="mt-5 border-t border-line pt-4">
          <h3 className="text-sm font-semibold text-ink">Safety copy</h3>
          <p className="mt-1 text-sm text-muted">
            Saved {new Date(backup.savedAt).toLocaleString()} {REASON_TEXT[backup.reason]}: {plural(backupDigest.conceptsDone, 'concept')} complete, {plural(backupDigest.conceptsRead, 'lesson')} read, {plural(backupDigest.labsSolved, 'lab')} solved, {plural(backupDigest.quizzesAttempted, 'quiz', 'quizzes')} taken.
          </p>
          <button type="button" onClick={onRestore} className={`${buttonClass} mt-3`}>
            <RotateCcw className="size-4" aria-hidden /> Restore safety copy…
          </button>
        </div>
      )}

      <div className="mt-5 border-t border-line pt-4" hidden={locked}>
        {confirmingReset ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-ink">This clears all saved progress in this browser. A safety copy is kept so you can restore it.</p>
            <button type="button" onClick={onReset} disabled={busy} className="rounded-lg bg-danger-fill px-3 py-1.5 text-sm font-medium text-on-primary max-sm:min-h-11">Yes, reset everything</button>
            <button type="button" onClick={() => setConfirmingReset(false)} className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink max-sm:min-h-11">Cancel</button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmingReset(true)} className="inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-muted hover:text-danger-text max-sm:min-h-11">
            <RotateCcw className="size-4" aria-hidden /> Reset progress
          </button>
        )}
      </div>
    </Card>
  );
}
