import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { CheckCircle2, ChevronDown, Circle, List } from 'lucide-react';
import { scrollToSection } from '../../lib/scrollSpy';

export interface NavEntry {
  id: string;
  label: string;
  done: boolean;
}

function DoneIcon({ done }: { done: boolean }) {
  return done ? <CheckCircle2 className="size-4 shrink-0 text-accent-strong" aria-label="done" /> : <Circle className="size-4 shrink-0 text-muted" aria-label="not done" />;
}

/** "On this page" list for large screens. The entry for the section being read is highlighted. */
export function SectionToc({ entries, activeId }: { entries: NavEntry[]; activeId: string | null }) {
  return (
    <ul className="space-y-1">
      {entries.map((t) => {
        const active = t.id === activeId;
        return (
          <li key={t.id}>
            {/* A button, not href="#id": with hash routing a "#id" link would be read as a route. */}
            <button
              type="button"
              onClick={() => scrollToSection(t.id)}
              aria-current={active ? 'location' : undefined}
              className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition ${active ? 'bg-primary-soft font-semibold text-primary' : 'text-ink hover:bg-surface-2'}`}
            >
              <DoneIcon done={t.done} />
              {t.label}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

interface BarProps {
  entries: NavEntry[];
  activeId: string | null;
  read: boolean;
  onMarkRead: () => void;
}

/**
 * Below the lg breakpoint the table of contents is gone, so this bar replaces it: it sits inline under the
 * lesson title and pins under the site header once the reader scrolls. Any section is two taps away
 * (open the list, pick a section), and "Mark as read" is always in reach.
 */
export function MobileSectionBar({ entries, activeId, read, onMarkRead }: BarProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const panelId = useId();
  const current = entries.find((e) => e.id === activeId);
  const position = current ? entries.indexOf(current) + 1 : 0;

  useEffect(() => {
    if (!open) return;
    const items = listRef.current?.querySelectorAll<HTMLElement>('button');
    (listRef.current?.querySelector<HTMLElement>('[aria-current]') ?? items?.[0])?.focus();
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const moveFocus = (e: KeyboardEvent<HTMLUListElement>) => {
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button'));
    const at = items.indexOf(document.activeElement as HTMLElement);
    const to = e.key === 'ArrowDown' ? at + 1 : e.key === 'ArrowUp' ? at - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    items[(to + items.length) % items.length]?.focus();
  };

  return (
    <div ref={rootRef} className="sticky top-16 z-30 -mx-4 border-b border-line bg-bg/90 px-4 py-1.5 backdrop-blur-lg sm:-mx-6 sm:px-6 lg:hidden">
      <div className="flex items-center gap-2">
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-left text-sm font-medium text-ink transition hover:border-primary"
        >
          <List className="size-4 shrink-0 text-primary" aria-hidden />
          <span className="sr-only">Jump to section: </span>
          <span className="truncate">{current ? current.label : 'Sections'}</span>
          {position > 0 && <span className="ml-auto shrink-0 text-xs text-muted"> {position}/{entries.length}</span>}
          <ChevronDown className={`size-4 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''} ${position > 0 ? '' : 'ml-auto'}`} aria-hidden />
        </button>
        <span role="status" className="shrink-0">
          {read ? (
            <span className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-accent-strong">
              <CheckCircle2 className="size-4" aria-hidden /> Read
            </span>
          ) : (
            <button
              type="button"
              onClick={onMarkRead}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-ink transition hover:border-primary"
            >
              <CheckCircle2 className="size-4 text-muted" aria-hidden /> Mark as read
            </button>
          )}
        </span>
      </div>

      {open && (
        <div id={panelId} className="absolute inset-x-0 top-full max-h-[calc(100dvh-8rem)] overflow-y-auto border-b border-line bg-surface px-4 py-2 shadow-lg sm:px-6">
          <p className="px-2 pt-1 pb-1 text-xs font-semibold tracking-widest text-muted uppercase">On this page</p>
          <ul ref={listRef} onKeyDown={moveFocus}>
            {entries.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  aria-current={t.id === activeId ? 'location' : undefined}
                  onClick={() => {
                    setOpen(false);
                    scrollToSection(t.id);
                  }}
                  className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-2 text-left text-sm ${t.id === activeId ? 'bg-primary-soft font-semibold text-primary' : 'text-ink hover:bg-surface-2'}`}
                >
                  <DoneIcon done={t.done} />
                  {t.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
