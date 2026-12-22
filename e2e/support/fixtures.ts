/**
 * Shared fixtures. Every test gets its own browser context, so storage never carries over, and fails if any page in it
 * logs an error.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type BrowserContext, type Page } from '@playwright/test';
import { record, type ProgressData } from './data';

export { expect };

export const KEY = 'systemsense:progress';
export const BACKUP_KEY = 'systemsense:progress:backup';
const PENDING = 'systemsense:progress:pending:';
const WRITE_LOCK = 'systemsense:progress';

interface Fixtures {
  /** Set the stored record before the app first loads. Reloads and new tabs keep what the app has saved since. */
  seed: (data: ProgressData | string) => Promise<void>;
  /** Errors logged by any page. Asserted empty after each test. */
  errors: string[];
}

function watch(context: BrowserContext, errors: string[]) {
  const attach = (page: Page) => {
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  };
  context.pages().forEach(attach);
  context.on('page', attach);
}

export const test = base.extend<Fixtures>({
  errors: [
    async ({ context }, use) => {
      const errors: string[] = [];
      watch(context, errors);
      await use(errors);
      expect(errors, 'errors logged by the app').toEqual([]);
    },
    { auto: true },
  ],
  seed: async ({ context }, use) => {
    await use(async (data) => {
      await context.addInitScript(
        ([key, value]) => {
          try {
            if (localStorage.getItem('e2e:seeded')) return;
            localStorage.setItem('e2e:seeded', '1');
            localStorage.setItem(key, value);
          } catch {
            /* a page with no storage, such as about:blank */
          }
        },
        [KEY, typeof data === 'string' ? data : record(data)] as const,
      );
    });
  },
});

/** Wait until the current page has finished rendering, lazy content included. */
export async function ready(page: Page) {
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await expect(page.locator('main [aria-busy="true"], main .animate-pulse')).toHaveCount(0);
}

export async function open(page: Page, route: string) {
  await page.goto(`/#${route}`);
  await ready(page);
}

/**
 * Wait until nothing is left to write: no saved change outside the record, and nobody holding the write lock.
 * Polled from the test side on purpose: page.waitForFunction would accept the promise itself as "true".
 */
export async function settle(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        async ([prefix, lock]) => {
          if (Object.keys(localStorage).some((k) => k.startsWith(prefix))) return false;
          if (!navigator.locks) return true;
          const { held = [], pending = [] } = await navigator.locks.query();
          return ![...held, ...pending].some((l) => l.name === lock);
        },
        [PENDING, WRITE_LOCK] as const,
      ),
    )
    .toBe(true);
}

export const rawRecord = (page: Page, key = KEY) => page.evaluate((k) => localStorage.getItem(k), key);

/** The progress in storage, once it has settled. */
export async function saved(page: Page): Promise<ProgressData> {
  await settle(page);
  const raw = await rawRecord(page);
  return raw ? (JSON.parse(raw).state as ProgressData) : { read: {}, solved: {}, quiz: {}, bookmarks: {}, lastVisit: null };
}

/**
 * A second tab that takes the write lock and keeps it, like a tab the browser has frozen. `release` lets the lock go at
 * once; closing the page lets it go too, but some engines take seconds over it.
 */
export async function holdWriteLock(context: BrowserContext) {
  const page = await context.newPage();
  await page.goto('/favicon.svg');
  await page.evaluate(
    (name) =>
      new Promise<void>((held) => {
        void navigator.locks.request(name, () => {
          held();
          return new Promise<void>((release) => ((window as unknown as { release: () => void }).release = release));
        });
      }),
    WRITE_LOCK,
  );
  return { page, release: () => page.evaluate(() => (window as unknown as { release: () => void }).release()) };
}

/** Text of the file the page offers for download when `trigger` runs. */
export async function downloadedText(page: Page, trigger: () => Promise<void>): Promise<string> {
  await page.evaluate(() => {
    const real = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob: Blob | MediaSource) => {
      (window as unknown as { e2eBlob: Blob }).e2eBlob = blob as Blob;
      return real(blob);
    };
  });
  const download = page.waitForEvent('download');
  await trigger();
  await download;
  return page.evaluate(() => (window as unknown as { e2eBlob: Blob }).e2eBlob.text());
}

export async function axeViolations(page: Page, include?: string): Promise<string[]> {
  let builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']);
  if (include) builder = builder.include(include);
  const { violations } = await builder.analyze();
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`);
}

export const horizontalOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
