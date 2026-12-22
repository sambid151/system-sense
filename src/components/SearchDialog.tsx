import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, FlaskConical, Search, Tag, X } from 'lucide-react';
import { CONCEPT_BY_SLUG, CONCEPTS, conceptForSim } from '../data/catalog';
import { GLOSSARY } from '../data/glossary';
import { MODULE_BY_SLUG } from '../data/modules';
import { GROUP_LABEL, groupResults, searchResults, type SearchResult } from '../lib/search';
import { SIMS } from '../sims/registry';

const moduleTitle = (moduleSlug?: string) => (moduleSlug ? MODULE_BY_SLUG[moduleSlug]?.title : undefined);

const INDEX: SearchResult[] = [
  ...CONCEPTS.map((c) => ({ kind: 'Lesson' as const, title: c.title, module: moduleTitle(c.moduleSlug), sub: c.summary, also: c.analogy.title, to: `/learn/${c.moduleSlug}/${c.slug}` })),
  ...SIMS.map((s) => ({ kind: 'Lab' as const, title: s.title, module: moduleTitle(conceptForSim(s.id)?.moduleSlug), sub: s.tagline, to: `/playground/${s.id}` })),
  ...GLOSSARY.map((g) => ({ kind: 'Term' as const, title: g.term, module: moduleTitle(g.concept ? CONCEPT_BY_SLUG[g.concept]?.moduleSlug : undefined), sub: g.definition, to: `/glossary?q=${encodeURIComponent(g.term)}` })),
];

const ICON = { Lesson: BookOpen, Lab: FlaskConical, Term: Tag };

const FOCUSABLE = 'input, button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

/**
 * Modal search following the WAI-ARIA combobox-with-listbox pattern. DOM focus stays in the input while
 * aria-activedescendant points at the highlighted result. Tab is trapped inside the dialog while it is open,
 * Escape closes it from anywhere, and focus returns to whatever opened it.
 */
export function SearchDialog({ open, onClose, returnFocusRef }: { open: boolean; onClose: () => void; returnFocusRef: RefObject<HTMLElement | null> }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  // Picking a result navigates, and the route change then owns focus; closing without a pick returns it to the opener.
  const restoreFocus = useRef(true);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const navigate = useNavigate();
  const listId = useId();
  const optionId = (i: number) => `${listId}-option-${i}`;

  const results = useMemo(() => searchResults(INDEX, q), [q]);

  useEffect(() => {
    if (!open) return;
    restoreFocus.current = true;
    setQ('');
    setActive(0);
    inputRef.current?.focus();

    // Document-level so Escape works wherever focus is, not only while the input has it.
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      const back = returnFocusRef.current;
      if (restoreFocus.current && back?.isConnected) back.focus();
    };
  }, [open, returnFocusRef]);

  useEffect(() => {
    if (open && results.length > 0) document.getElementById(optionId(active))?.scrollIntoView({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, open, results]);

  if (!open) return null;

  const go = (r: SearchResult) => {
    restoreFocus.current = false;
    onClose();
    navigate(r.to);
  };

  const trapTab = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return;
    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    const here = document.activeElement;
    const inside = dialogRef.current?.contains(here);
    if (e.shiftKey && (here === first || !inside)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (here === last || !inside)) {
      e.preventDefault();
      first.focus();
    }
  };

  const hasResults = results.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/30 p-4 pt-[12vh] backdrop-blur-sm" onClick={onClose} role="presentation">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="w-full max-w-xl animate-fade-up overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={trapTab}
      >
        <div className="flex items-center gap-2 border-b border-line pr-1.5 pl-4">
          <Search className="size-4 shrink-0 text-muted" aria-hidden />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Search lessons, labs and terms"
            aria-autocomplete="list"
            aria-expanded={hasResults}
            aria-controls={listId}
            aria-activedescendant={hasResults ? optionId(active) : undefined}
            autoComplete="off"
            spellCheck={false}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === 'Enter' && results[active]) {
                e.preventDefault();
                go(results[active]);
              }
            }}
            placeholder="Search lessons, labs and terms…"
            // The global :focus-visible ring is kept (it is the focus indicator) but drawn inside the field so the
            // dialog's overflow-hidden edge does not clip it.
            style={{ outlineOffset: -2 }}
            className="h-14 min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-muted"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-muted transition hover:bg-surface-2 hover:text-ink"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <p role="status" className="sr-only">
          {hasResults ? `${results.length} ${q.trim() ? 'results' : 'suggested lessons'}` : 'No results'}
        </p>
        {hasResults ? (
          <div id={listId} className="max-h-[55vh] overflow-y-auto px-2 pb-2" role="listbox" aria-label="Search results">
            {groupResults(results).map((group) => (
              <div key={group.kind} role="group" aria-labelledby={`${listId}-${group.kind}`}>
                <div id={`${listId}-${group.kind}`} role="presentation" className="sticky top-0 bg-surface px-3 pt-3 pb-1 text-meta font-semibold text-muted">
                  {GROUP_LABEL[group.kind]}
                </div>
                {group.items.map(({ result: r, index: i }) => {
                  const Icon = ICON[r.kind];
                  return (
                    <div
                      key={`${r.kind}-${r.title}`}
                      id={optionId(i)}
                      role="option"
                      aria-selected={i === active}
                      // Keep focus in the input while a result is clicked.
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => go(r)}
                      className={`flex scroll-mt-9 cursor-pointer items-start gap-3 rounded-control px-3 py-2 text-left ${i === active ? 'bg-primary-soft' : ''}`}
                    >
                      <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-ink">{r.title}</span>
                        {r.module && <span className="block text-meta font-medium text-primary">{r.module}</span>}
                        <span className="block truncate text-meta text-muted">{r.sub}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ) : (
          <p className="px-3 py-8 text-center text-sm text-muted">No matches for “{q}”.</p>
        )}
      </div>
    </div>
  );
}
