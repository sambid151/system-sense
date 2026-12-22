/** Coverage 10: persistence, migration, export, import and the safety copy. */
import type { Page } from '@playwright/test';
import { bookmarkButton, openLesson } from './support/actions';
import { bySlug, PARTIAL, T } from './support/data';
import { BACKUP_KEY, downloadedText, expect, open, rawRecord, saved, test } from './support/fixtures';

const fileInput = (page: Page) => page.getByLabel('Choose a progress backup file');
const jsonFile = (value: unknown) => ({ name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(value)) });

async function resetProgress(page: Page) {
  await page.getByRole('button', { name: 'Reset progress' }).click();
  await page.getByRole('button', { name: 'Yes, reset everything' }).click();
  await expect(page.getByText(/^Progress reset/)).toBeVisible();
}

test('progress survives a reload', { tag: '@smoke' }, async ({ page }) => {
  const c = bySlug('caching');
  await openLesson(page, c);
  await bookmarkButton(page).click();
  expect((await saved(page)).bookmarks[c.slug]).toBeTruthy();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Bookmarked' })).toBeVisible();
});

test('a version 1 record is upgraded without loss, keeping the original', async ({ page, seed }) => {
  const v1 = { read: { caching: T }, solved: { 'load-balancing': T }, quiz: { caching: { correct: 2, total: 3 } }, bookmarks: { quorums: T } };
  await seed(JSON.stringify({ state: v1, version: 1 }));
  await open(page, '/');
  const now = await saved(page);
  expect(now).toMatchObject(v1);
  expect(JSON.parse((await rawRecord(page))!).version).toBe(2);
  expect(JSON.parse((await rawRecord(page, BACKUP_KEY))!)).toMatchObject({ reason: 'migration', schemaVersion: 1, data: v1 });
});

test('export, reset and import give back exactly what was there', { tag: '@smoke' }, async ({ page, seed }) => {
  await seed(PARTIAL);
  await open(page, '/progress');
  const before = await saved(page);
  const file = JSON.parse(await downloadedText(page, () => page.getByRole('button', { name: 'Export progress' }).click()));
  expect(file).toMatchObject({ app: 'systemsense', schemaVersion: 2, data: before });
  await resetProgress(page);
  expect((await saved(page)).read).toEqual({});
  await fileInput(page).setInputFiles(jsonFile(file));
  await page.getByRole('button', { name: 'Replace my progress' }).click();
  await expect(page.getByText(/^Progress imported/)).toBeVisible();
  expect(await saved(page)).toEqual(before);
});

test('a file that is not a backup changes nothing', async ({ page, seed }) => {
  await seed(PARTIAL);
  await open(page, '/progress');
  const before = await rawRecord(page);
  await fileInput(page).setInputFiles(jsonFile({ nope: true }));
  await expect(page.getByRole('alert').filter({ hasText: 'not a SystemSense' })).toBeVisible();
  expect(await rawRecord(page)).toBe(before);
});

test('the safety copy brings back what a reset removed', async ({ page, seed }) => {
  await seed(PARTIAL);
  await open(page, '/progress');
  const before = await saved(page);
  await resetProgress(page);
  await page.getByRole('button', { name: /Restore safety copy/ }).click();
  await page.getByRole('button', { name: 'Replace my progress' }).click();
  await expect(page.getByText(/^Progress restored/)).toBeVisible();
  expect(await saved(page)).toEqual(before);
});
