import { AlertTriangle, Download } from 'lucide-react';
import { useProgress, type StorageStatus } from '../store/progress';
import { storedRecordText } from '../store/progressStorage';

const MESSAGE: Record<Exclude<StorageStatus, 'ok'>, string> = {
  newer: 'Your saved progress was written by a newer version of SystemSense. It is left exactly as it is, and nothing you do in this tab will be saved. Reload to get the newer version.',
  blocked: 'Your saved progress could not be read or copied aside. It is left exactly as it is, and nothing you do in this tab will be saved.',
  unavailable: 'This browser is not allowing storage, so your progress will be lost when you close this tab.',
  waiting: 'Your latest progress is waiting for another SystemSense tab. It is kept, and will be added to your record when that tab responds. Closing your other SystemSense tabs also does it.',
  unsaved: 'Your latest progress could not be saved (browser storage may be full or blocked). Export it from the Progress page to keep it.',
};

const BUTTON = 'inline-flex min-h-11 items-center gap-2 rounded-control border border-line bg-surface px-3 text-sm font-semibold text-ink hover:border-primary';

function download(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'systemsense-saved-record.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Says so, on every page, whenever what is on screen is not being saved. */
export function StorageNotice() {
  const status = useProgress((s) => s.storageStatus);
  const raw = status === 'newer' || status === 'blocked' ? storedRecordText() : null;
  return (
    // The region is always present so that a message appearing later is announced.
    <div role="alert">
      {status !== 'ok' && (
        <div className="border-b border-line bg-surface-2">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
            <AlertTriangle className="size-5 shrink-0 text-warn-text" aria-hidden />
            <p className="min-w-0 flex-1 basis-64 text-sm text-ink">{MESSAGE[status]}</p>
            {raw !== null && (
              <button type="button" onClick={() => download(raw)} className={BUTTON}>
                <Download className="size-4" aria-hidden /> Download saved record
              </button>
            )}
            {status === 'newer' && (
              <button type="button" onClick={() => window.location.reload()} className={BUTTON}>
                Reload
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
