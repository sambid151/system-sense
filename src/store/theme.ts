import { useCallback, useEffect, useState } from 'react';

const KEY = 'systemsense:theme';

/** Dark only when the learner chose it. Missing or unrecognised values mean light; the system setting is ignored. Mirrored by the inline script in index.html. */
export function resolveDark(saved: string | null): boolean {
  return saved === 'dark';
}

export function useTheme() {
  // index.html has already applied the class before React starts, so there is no flash.
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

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
