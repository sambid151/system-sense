/** Coverage 16: what the app downloads, and when. */
import type { Page, Response } from '@playwright/test';
import { CATALOG } from './support/data';
import { expect, open, test } from './support/fixtures';

/** A sentence that exists only inside the load balancing lesson, so seeing it downloaded means the lesson content came. */
const LESSON_TEXT = 'A busy supermarket has';

/** Remembers every script the page downloads, and whether it held the lesson text. */
function watchScripts(page: Page) {
  const scripts: { url: string; lesson: boolean }[] = [];
  const pending: Promise<void>[] = [];
  page.on('response', (response: Response) => {
    if (!/\/assets\/.*\.js$/.test(response.url())) return;
    pending.push(
      response
        .text()
        .then((body) => void scripts.push({ url: response.url(), lesson: body.includes(LESSON_TEXT) }))
        .catch(() => undefined),
    );
  });
  return {
    settled: async () => {
      await Promise.all(pending);
      return scripts;
    },
  };
}

test('a lab does not download lesson text until its pictures are opened', { tag: '@smoke' }, async ({ page }) => {
  const watch = watchScripts(page);
  await open(page, '/playground/load-balancing');
  await expect(page.getByRole('heading', { level: 1, name: 'Load balancer lab' })).toBeVisible();
  expect((await watch.settled()).filter((s) => s.lesson)).toEqual([]);

  await page.getByText('Show pictures').click();
  await expect(page.getByRole('figure').first()).toBeVisible();
  await expect.poll(async () => (await watch.settled()).some((s) => s.lesson)).toBe(true);
});

test('a lesson downloads its content, and the picture panel on a lab then needs no second download', async ({ page }) => {
  const watch = watchScripts(page);
  await open(page, `/learn/scaling/${CATALOG[0].slug}`);
  await expect.poll(async () => (await watch.settled()).some((s) => s.lesson)).toBe(true);
  const lessonDownloads = (await watch.settled()).filter((s) => s.lesson).length;

  await page.getByRole('link', { name: /Playground/ }).first().click();
  await page.getByRole('link', { name: /Load balancer lab/ }).click();
  await page.getByText('Show pictures').click();
  await expect(page.getByRole('figure').first()).toBeVisible();
  expect((await watch.settled()).filter((s) => s.lesson)).toHaveLength(lessonDownloads);
});

test('search code is fetched when search is wanted, not before', { tag: '@smoke' }, async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (r) => requested.push(r.url()));
  await open(page, '/');
  expect(requested.some((u) => /SearchDialog/.test(u))).toBe(false);

  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog', { name: 'Search' })).toBeVisible();
  expect(requested.some((u) => /SearchDialog/.test(u))).toBe(true);
  await expect(page.getByRole('combobox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  // The page is usable again: nothing is left inert, and search still opens.
  await expect(page.getByRole('link', { name: 'Start learning' })).toBeEnabled();
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog', { name: 'Search' })).toBeVisible();
});
