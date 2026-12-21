import { useCallback, useEffect, useState } from 'react';

const KEY = 'systemsense:theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

/** A saved choice always wins; with none saved, follow the system setting. Mirrored by the inline script in index.html. */
export function resolveDark(saved: string | null, systemDark: boolean): boolean {
  if (saved === 'dark') return true;
  if (saved === 'light') return false;
  return systemDark;
}

function readSaved(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function useTheme() {
  // index.html has already applied the class before React starts, so there is no flash.
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  // Follow the operating system while the learner has not picked a theme themselves.
  useEffect(() => {
    const query = window.matchMedia(DARK_QUERY);
    const onChange = (e: MediaQueryListEvent) => {
      if (readSaved() === null) setDark(e.matches);
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const toggle = useCallback(() => {
    const next = !dark;
    setDark(next);
    try {
      localStorage.setItem(KEY, next ? 'dark' : 'light');
    } catch {
      /* storage unavailable: the theme still applies for this visit */
    }
  }, [dark]);

  return { dark, toggle };
}
