/** Coverage 15: no storage, refused writes, older browsers and records from a newer version. */
import { bookmarkButton, openLesson } from './support/actions';
import { bySlug, PARTIAL, record } from './support/data';
import { BACKUP_KEY, downloadedText, expect, horizontalOverflow, open, rawRecord, saved, test } from './support/fixtures';

const lb = bySlug('load-balancing');

test('works in memory and says so when storage is unavailable', async ({ context, page }) => {
  await context.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }));
  await openLesson(page, lb);
  await expect(page.getByRole('alert')).toContainText('not allowing storage');
  await bookmarkButton(page).click();
  await expect(page.getByRole('button', { name: 'Bookmarked' })).toBeVisible();
});

test('a refused write is announced, and saved once writing works again', async ({ context, page }) => {
  await context.addInitScript(() => {
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if ((window as unknown as { refuse?: boolean }).refuse && key === 'systemsense:progress') throw new DOMException('full', 'QuotaExceededError');
      return real.call(this, key, value);
    };
  });
  await openLesson(page, lb);
  await expect.poll(async () => (await saved(page)).lastVisit?.slug).toBe(lb.slug);
  await page.evaluate(() => ((window as unknown as { refuse: boolean }).refuse = true));
  await bookmarkButton(page).click();
  await expect(page.getByRole('alert')).toContainText('could not be saved');
  expect((await rawRecord(page))!).not.toContain('"bookmarks":{"load-balancing"');
  await page.evaluate(() => ((window as unknown as { refuse: boolean }).refuse = false));
  await page.getByRole('button', { name: 'Mark as read' }).first().click();
  await expect(page.getByRole('alert')).toBeEmpty();
  const now = await saved(page);
  expect(now.bookmarks[lb.slug]).toBeTruthy();
  expect(now.read[lb.slug]).toBeTruthy();
});

test('a browser without Web Locks still saves', async ({ context, page }) => {
  await context.addInitScript(() => Object.defineProperty(Navigator.prototype, 'locks', { get: () => undefined, configurable: true }));
  await openLesson(page, lb);
  await bookmarkButton(page).click();
  await expect.poll(async () => (await saved(page)).bookmarks[lb.slug]).toBeTruthy();
});

for (const width of [1280, 390]) {
  test(`a record from a newer version is left exactly as it is (${width} px)`, async ({ page, seed }) => {
    const newer = record({ ...PARTIAL, futureThing: { keep: 'me' } }, 3);
    await page.setViewportSize({ width, height: 844 });
    await seed(newer);
    await open(page, '/progress');
    await expect(page.getByRole('alert')).toContainText('newer version');
    await expect(page.getByRole('button', { name: 'Export progress' })).toBeDisabled();
    await expect(page.getByRole('button', { name: /Import progress/ })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Reset progress' })).toBeHidden();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    expect(await downloadedText(page, () => page.getByRole('button', { name: 'Download saved record' }).click())).toBe(newer);
    await openLesson(page, lb);
    await bookmarkButton(page).click();
    await page.reload();
    await openLesson(page, lb);
    expect(await rawRecord(page)).toBe(newer);
    expect(await rawRecord(page, BACKUP_KEY)).toBeNull();
  });
}
