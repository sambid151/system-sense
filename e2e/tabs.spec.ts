/** Coverage 11: several tabs, taking turns, and what happens when a tab stalls, closes, reloads or crashes. */
import type { BrowserContext, Page } from '@playwright/test';
import { bookmarkButton, goToLesson, openLesson } from './support/actions';
import { CATALOG, PARTIAL, record } from './support/data';
import { BACKUP_KEY, expect, holdWriteLock, KEY, open, rawRecord, saved, test } from './support/fixtures';

const bookmarks = async (page: Page) => Object.keys((await saved(page)).bookmarks).sort();
const stored = async (page: Page, key = KEY) => JSON.parse((await rawRecord(page, key)) ?? 'null');

async function tabsOnLessons(context: BrowserContext, count: number, from = 0) {
  const pages: Page[] = [];
  for (let i = 0; i < count; i++) {
    const page = await context.newPage();
    await openLesson(page, CATALOG[from + i]);
    pages.push(page);
  }
  return pages;
}
const slugs = (count: number, from = 0) => CATALOG.slice(from, from + count).map((c) => c.slug).sort();

test('a change in one tab appears in another without a reload', { tag: '@smoke' }, async ({ context, page }) => {
  await open(page, '/progress');
  const [other] = await tabsOnLessons(context, 1);
  await other.getByRole('button', { name: 'Mark as read' }).first().click();
  await expect(page.getByRole('heading', { level: 2, name: 'Recent activity' }).locator('..')).toContainText(CATALOG[0].title);
});

test('a stale tab never removes what another tab saved', async ({ context }) => {
  const [a, b] = await tabsOnLessons(context, 2);
  await bookmarkButton(a).click();
  await bookmarkButton(b).click();
  await expect.poll(() => bookmarks(a)).toEqual(slugs(2));
  await a.getByRole('button', { name: 'Bookmarked' }).click();
  await goToLesson(b, CATALOG[2]);
  await bookmarkButton(b).click();
  await expect.poll(() => bookmarks(a)).toEqual([CATALOG[1].slug, CATALOG[2].slug].sort());
});

for (const count of [2, 3, 4]) {
  test(`changes queued by ${count} tabs at once are all saved`, async ({ context }) => {
    const pages = await tabsOnLessons(context, count);
    const holder = await holdWriteLock(context);
    // Every tab asks while the lock is taken, then they all compete for it when it is freed.
    for (const p of pages) await bookmarkButton(p).click();
    await holder.release();
    await expect.poll(() => bookmarks(pages[0])).toEqual(slugs(count));
  });

  test(`${count} tabs clicking at the same moment lose nothing`, async ({ context }) => {
    // Many page loads: the slower engines need the longer limit.
    test.slow();
    const pages = await tabsOnLessons(context, count, 8);
    for (let round = 0; round < 3; round++) {
      const from = 8 + round * count;
      for (const [i, p] of pages.entries()) await goToLesson(p, CATALOG[from + i]);
      // Each page clicks at the same clock time: the one place a timed start is the thing under test.
      const at = Date.now() + 300;
      await Promise.all(pages.map((p) => bookmarkButton(p).evaluate(async (button: HTMLButtonElement, when) => {
        await new Promise((r) => setTimeout(r, when - Date.now()));
        button.click();
      }, at)));
    }
    await expect.poll(() => bookmarks(pages[0])).toEqual(slugs(3 * count, 8));
  });
}

test('a reset is ordered between the changes made before and after it', async ({ context, page, seed }) => {
  await seed(PARTIAL);
  await open(page, '/progress');
  const [before, after] = await tabsOnLessons(context, 2, 20);
  await page.getByRole('button', { name: 'Reset progress' }).click();
  const holder = await holdWriteLock(context);
  await bookmarkButton(before).click();
  await page.getByRole('button', { name: 'Yes, reset everything' }).dispatchEvent('click');
  await bookmarkButton(after).dispatchEvent('click');
  await holder.release();
  await expect(page.getByText(/^Progress reset/)).toBeVisible();
  await expect.poll(() => bookmarks(page)).toEqual([CATALOG[21].slug]);
  const copy = await stored(page, BACKUP_KEY);
  expect(Object.keys(copy.data.bookmarks)).toContain(CATALOG[20].slug);
  expect((await saved(page)).read).toEqual({});
});

test('an import and a restore made together leave one in place and the other in the safety copy', async ({ context, page }) => {
  const only = (slug: string) => ({ read: { [slug]: 1 }, solved: {}, quiz: {}, bookmarks: {}, lastVisit: null });
  await open(page, '/progress');
  await page.evaluate(([key, backup, current, copy]) => {
    localStorage.setItem(key, current);
    localStorage.setItem(backup, copy);
  }, [KEY, BACKUP_KEY, record(only('caching')), JSON.stringify({ reason: 'reset', savedAt: 1, schemaVersion: 2, data: only('quorums') })]);
  const restore = await context.newPage();
  await open(page, '/progress');
  await open(restore, '/progress');
  await restore.getByRole('button', { name: /Restore safety copy/ }).click();
  const file = { app: 'systemsense', kind: 'progress-backup', formatVersion: 1, schemaVersion: 2, exportedAt: '2026-01-15T12:00:00.000Z', data: only('raft') };
  await page.getByLabel('Choose a progress backup file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  const holder = await holdWriteLock(context);
  // A queued replacement is refused after two seconds, so both presses are sent at once, without the usual checks
  // that slow down in background tabs.
  await page.getByRole('button', { name: 'Replace my progress' }).dispatchEvent('click');
  await restore.getByRole('button', { name: 'Replace my progress' }).dispatchEvent('click');
  await holder.release();
  await expect(page.getByText(/^Progress imported/)).toBeVisible();
  await expect(restore.getByText(/^Progress restored/)).toBeVisible();
  expect(Object.keys((await saved(page)).read)).toEqual(['quorums']);
  expect(Object.keys((await stored(page, BACKUP_KEY)).data.read)).toEqual(['raft']);
});

test('while another tab holds things up, nothing is written blind and the learner is told', async ({ context }) => {
  const [a] = await tabsOnLessons(context, 1);
  await saved(a);
  const before = await rawRecord(a);
  const holder = await holdWriteLock(context);
  await bookmarkButton(a).click();
  await expect(a.getByRole('button', { name: 'Bookmarked' })).toBeVisible();
  await expect(a.getByRole('alert')).toContainText('waiting for another SystemSense tab');
  expect(await rawRecord(a)).toBe(before);
  await holder.release();
  await expect(a.getByRole('alert')).toBeEmpty();
  expect(await bookmarks(a)).toEqual(slugs(1));
});

test('a change survives its tab being closed while it waits', async ({ context }) => {
  const [a, b] = await tabsOnLessons(context, 2);
  const holder = await holdWriteLock(context);
  await bookmarkButton(a).click();
  await a.close();
  await holder.release();
  await bookmarkButton(b).click();
  await expect.poll(() => bookmarks(b)).toEqual(slugs(2));
});

test('a change survives its tab being reloaded while it waits', async ({ context }) => {
  const [a] = await tabsOnLessons(context, 1);
  const holder = await holdWriteLock(context);
  await bookmarkButton(a).click();
  await a.reload();
  await expect(a.getByRole('button', { name: 'Bookmarked' })).toBeVisible();
  await holder.release();
  await expect.poll(() => bookmarks(a)).toEqual(slugs(1));
});

test('a crashed tab neither blocks the others nor loses its change', { tag: '@chromium-only' }, async ({ context }) => {
  const [a, b] = await tabsOnLessons(context, 2);
  const holder = await holdWriteLock(context);
  await bookmarkButton(a).click();
  const crashed = a.waitForEvent('crash');
  const devtools = await context.newCDPSession(a);
  void devtools.send('Page.crash').catch(() => {});
  await crashed;
  await holder.release();
  await bookmarkButton(b).click();
  await expect.poll(() => bookmarks(b)).toEqual(slugs(2));
  await expect(b.getByRole('alert')).toBeEmpty();
});

test('no markers are left behind and the tabs fall quiet', async ({ context }) => {
  const pages = await tabsOnLessons(context, 3);
  for (const p of pages) await bookmarkButton(p).click();
  await expect.poll(() => bookmarks(pages[0])).toEqual(slugs(3));
  const markers = () => pages[0].evaluate(async () => (await navigator.locks.query()).held!.filter((l) => l.name!.startsWith('systemsense:progress:written:')).length);
  await expect.poll(markers).toBeLessThanOrEqual(1);
  // Watching for writes that should not happen needs a window of time to watch.
  const writes = await pages[0].evaluate(() => new Promise<number>((resolve) => {
    let seen = 0;
    addEventListener('storage', () => seen++);
    setTimeout(() => resolve(seen), 1000);
  }));
  expect(writes).toBe(0);
  for (const p of pages.slice(1)) await p.close();
  // Leaving the app releases this tab's marker too. A reload would open the lesson again and save, leaving a new one.
  await pages[0].goto('/favicon.svg');
  await expect.poll(markers).toBe(0);
});

test('a record rewritten by a tab that takes no turns is not waited for', async ({ context }) => {
  const [a, b] = await tabsOnLessons(context, 2);
  await bookmarkButton(a).click();
  await saved(a);
  // As an older build would: the whole record, with no lock and no counter.
  await a.evaluate(([key, value]) => localStorage.setItem(key, value), [KEY, record(PARTIAL)]);
  await bookmarkButton(b).click();
  await expect.poll(() => bookmarks(b)).toEqual([...Object.keys(PARTIAL.bookmarks), CATALOG[1].slug].sort());
});
