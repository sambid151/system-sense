import { useEffect } from 'react';

const SITE_NAME = 'SystemSense';
/** The title in index.html, used for the home page. */
export const DEFAULT_TITLE = `${SITE_NAME} · System design with analogies and simulations`;

/** "Load balancing · SystemSense"; with no page name, the site-wide default. */
export function formatTitle(page?: string): string {
  const name = page?.trim();
  return name ? `${name} · ${SITE_NAME}` : DEFAULT_TITLE;
}

/** Keeps the browser tab title (and a screen reader's page name) in step with the current route. */
export function usePageTitle(page?: string): void {
  useEffect(() => {
    document.title = formatTitle(page);
  }, [page]);
}
