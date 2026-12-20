import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, FlaskConical, Search, Tag } from 'lucide-react';
import { CONCEPTS } from '../data/catalog';
import { GLOSSARY } from '../data/glossary';
import { SIMS } from '../sims/registry';

interface Result {
  kind: 'Lesson' | 'Lab' | 'Term';
  title: string;
  sub: string;
  to: string;
}

const INDEX: Result[] = [
  ...CONCEPTS.map((c) => ({ kind: 'Lesson' as const, title: c.title, sub: `${c.analogy.title} · ${c.summary}`, to: `/learn/${c.moduleSlug}/${c.slug}` })),
  ...SIMS.map((s) => ({ kind: 'Lab' as const, title: s.title, sub: s.tagline, to: `/playground/${s.id}` })),
  ...GLOSSARY.map((g) => ({ kind: 'Term' as const, title: g.term, sub: g.definition, to: `/glossary?q=${encodeURIComponent(g.term)}` })),
];

const ICON = { Lesson: BookOpen, Lab: FlaskConical, Term: Tag };

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return INDEX.filter((r) => r.kind === 'Lesson').slice(0, 8);
    return INDEX.filter((r) => `${r.title} ${r.sub}`.toLowerCase().includes(needle))
      .sort((a, b) => Number(b.title.toLowerCase().includes(needle)) - Number(a.title.toLowerCase().includes(needle)))
      .slice(0, 12);
  }, [q]);

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  if (!open) return null;

  const go = (r: Result) => {
    onClose();
    navigate(r.to);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/30 p-4 pt-[12vh] backdrop-blur-sm" onClick={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="w-full max-w-xl animate-fade-up overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search className="size-4 text-muted" aria-hidden />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'ArrowDown') setActive((a) => Math.min(a + 1, results.length - 1));
              if (e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, 0));
              if (e.key === 'Enter' && results[active]) go(results[active]);
            }}
            placeholder="Search lessons, labs and terms…"
            className="h-12 flex-1 bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
          />
          <kbd className="rounded border border-line px-1.5 text-[10px] text-muted">Esc</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
          {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted">No matches for “{q}”.</li>}
          {results.map((r, i) => {
            const Icon = ICON[r.kind];
            return (
              <li key={`${r.kind}-${r.title}`} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(r)}
                  className={`flex w-full items-start gap-3 rounded-xl px-3 py-2 text-left ${i === active ? 'bg-primary-soft' : ''}`}
                >
                  <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-ink">
                      {r.title} <span className="ml-1 text-[10px] font-semibold tracking-wide text-muted uppercase">{r.kind}</span>
                    </span>
                    <span className="block truncate text-xs text-muted">{r.sub}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
