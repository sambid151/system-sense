import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useTheme } from '../store/theme';
import { StorageNotice } from './StorageNotice';

/** The search dialog and its index (every lesson, lab and glossary term) load the first time search is wanted. */
const loadSearch = () => import('./SearchDialog');
type SearchDialogType = Awaited<ReturnType<typeof loadSearch>>['SearchDialog'];

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/curriculum', label: 'Curriculum' },
  { to: '/playground', label: 'Playground' },
  { to: '/build', label: 'Build a system' },
  { to: '/progress', label: 'Progress' },
  { to: '/glossary', label: 'Glossary' },
  { to: '/about', label: 'About' },
];

export function Logo() {
  return (
    <Link to="/" className="flex min-h-11 items-center gap-2 font-bold tracking-tight text-ink" aria-label="SystemSense home">
      <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
          <circle cx="6" cy="7" r="2.2" />
          <circle cx="18" cy="7" r="2.2" />
          <circle cx="12" cy="17" r="2.2" />
          <path d="M7.2 8.8 11 15.2M16.8 8.8 13 15.2" />
        </svg>
      </span>
      <span>
        System<span className="text-gradient">Sense</span>
      </span>
    </Link>
  );
}

export function Layout() {
  const { dark, toggle } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [SearchView, setSearchView] = useState<SearchDialogType | null>(null);
  // Remembered when search is opened: making the page inert (below) can blur the opener before the dialog could read it.
  const searchOpener = useRef<HTMLElement | null>(null);
  const openSearch = useCallback(() => {
    searchOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Open only once the dialog's code is here, so the page never goes inert with nothing in front of it.
    loadSearch()
      .then((m) => {
        setSearchView(() => m.SearchDialog);
        setSearchOpen(true);
      })
      .catch(() => undefined);
  }, []);
  const warmSearch = useCallback(() => void loadSearch().catch(() => undefined), []);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const [announcement, setAnnouncement] = useState('');
  const lastPath = useRef(location.pathname);

  useEffect(() => {
    setMenuOpen(false);
    if (!location.hash) window.scrollTo({ top: 0 });
  }, [location.pathname, location.hash]);

  // A client-side route change does not move focus or tell a screen reader anything, so do both here: focus the
  // new page's h1 (or <main>) and announce its title. Skipped on first load and for hash/query-only changes.
  // Pages set document.title in a child effect, which has already run by the time this parent effect does.
  useEffect(() => {
    if (lastPath.current === location.pathname) return;
    lastPath.current = location.pathname;
    const target = document.querySelector<HTMLElement>('#main h1') ?? document.getElementById('main');
    if (target) {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
    setAnnouncement(document.title);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Pressing the modifier is the first half of Ctrl+K: start fetching while the second key is on its way.
      if (e.key === 'Control' || e.key === 'Meta') warmSearch();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openSearch, warmSearch]);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition lg:min-h-0 ${isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:text-ink'}`;

  return (
    <div className="flex min-h-screen flex-col">
      {/* A button, not href="#main": with hash routing "#main" would be read as a route and open the 404 page. */}
      <button
        type="button"
        inert={searchOpen}
        onClick={() => {
          const main = document.getElementById('main');
          main?.focus();
          main?.scrollIntoView({ block: 'start' });
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-primary-fill focus:px-3 focus:py-2 focus:text-on-primary"
      >
        Skip to content
      </button>
      <header inert={searchOpen} className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Logo />
          <nav aria-label="Main" className="ml-4 hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={linkClass}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={openSearch}
              onPointerEnter={warmSearch}
              onFocus={warmSearch}
              aria-keyshortcuts="Control+K Meta+K"
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm text-muted transition hover:border-primary sm:min-h-10"
            >
              <Search className="size-4" aria-hidden />
              {/* Visually hidden on narrow screens, still the button's accessible name. */}
              <span className="max-sm:sr-only">Search</span>
              <kbd className="hidden rounded border border-line px-1 text-xs whitespace-nowrap sm:inline" aria-hidden>Ctrl K</kbd>
            </button>
            <button type="button" onClick={toggle} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} className="inline-flex size-11 items-center justify-center rounded-xl border border-line bg-surface text-muted transition hover:border-primary hover:text-ink sm:size-10">
              {dark ? <Sun className="size-4" aria-hidden /> : <Moon className="size-4" aria-hidden />}
            </button>
            <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-label="Menu" aria-expanded={menuOpen} className="inline-flex size-11 items-center justify-center rounded-xl border border-line bg-surface text-muted sm:size-10 lg:hidden">
              {menuOpen ? <X className="size-4" aria-hidden /> : <Menu className="size-4" aria-hidden />}
            </button>
          </div>
        </div>
        {/* The header is pinned, so a menu taller than the screen (a phone held sideways, 200% zoom) scrolls in the space under it. */}
        {menuOpen && (
          <nav aria-label="Mobile" className="grid max-h-[calc(100dvh-4rem)] gap-1 overflow-y-auto overscroll-contain border-t border-line px-4 py-3 lg:hidden">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={linkClass}>
                {n.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main id="main" inert={searchOpen} tabIndex={-1} className="flex-1">
        <StorageNotice />
        <Outlet />
      </main>

      <footer inert={searchOpen} className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted sm:px-6">
          <Logo />
          <p>Your progress is saved only in this browser. Built for personal study.</p>
        </div>
      </footer>
      {/* While search is open the page behind it is inert: out of the tab order and the accessibility tree, and not clickable. */}
      {SearchView && <SearchView open={searchOpen} onClose={() => setSearchOpen(false)} returnFocusRef={searchOpener} />}
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
