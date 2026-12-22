/** Coverage 3: search, filters and their keyboard behaviour. */
import { LABS, PARTIAL } from './support/data';
import { expect, open, test } from './support/fixtures';

test('search opens from the keyboard, groups results and follows the arrow keys', { tag: '@smoke' }, async ({ page }) => {
  await open(page, '/about');
  await page.keyboard.press('Control+k');
  const box = page.getByRole('combobox');
  await box.fill('cache');
  const options = page.getByRole('option');
  await expect(page.getByRole('group', { name: 'Lessons' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Labs' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Glossary' })).toBeVisible();
  const count = await options.count();
  for (let i = 0; i < count; i++) {
    await expect(box).toHaveAttribute('aria-activedescendant', (await options.nth(i).getAttribute('id'))!);
    await box.press('ArrowDown');
  }
  await box.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).not.toHaveURL(/#\/about$/);
});

test('Escape closes search and returns focus to the button', async ({ page }) => {
  await open(page, '/about');
  const opener = page.getByRole('button', { name: /^Search/ });
  await opener.focus();
  await opener.press('Enter');
  await expect(page.getByRole('combobox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});

test('curriculum filters by progress and text, and the address keeps them', { tag: '@smoke' }, async ({ page, seed }) => {
  await seed(PARTIAL);
  await open(page, '/curriculum');
  const rows = page.getByRole('list', { name: /^Activities in/ });
  for (const [name, count] of [['Completed', 3], ['In progress', 2], ['Not started', 49]] as const) {
    await page.getByRole('radio', { name: new RegExp(`^${name}`) }).click();
    await expect(rows).toHaveCount(count);
  }
  await page.getByRole('radio', { name: /^All/ }).click();
  await page.getByRole('searchbox').fill('checkout');
  await expect(page.getByRole('link', { name: /^Load balancing/ }).first()).toBeVisible();
  await expect(page).toHaveURL(/q=checkout/);
  await page.getByRole('searchbox').fill('zzzz');
  await page.getByRole('button', { name: 'Show all lessons' }).click();
  await expect(page.getByRole('button', { name: 'Expand all' })).toBeVisible();
});

test('typing in the middle of the curriculum search keeps the cursor', async ({ page }) => {
  await open(page, '/curriculum');
  const box = page.getByRole('searchbox');
  await box.pressSequentially('cahe');
  for (const key of ['ArrowLeft', 'ArrowLeft', 'c', 'X']) await box.press(key);
  await expect(box).toHaveValue('cacXhe');
});

test('filters and module panels work from the keyboard', async ({ page }) => {
  await open(page, '/curriculum');
  await page.getByRole('radio', { name: /^All/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: /^In progress/ })).toBeChecked();
  await page.getByRole('radio', { name: /^All/ }).click();
  const second = page.getByRole('button', { name: /^Databases and Replication/ });
  await second.focus();
  await page.keyboard.press('Enter');
  await expect(second).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Space');
  await expect(second).toHaveAttribute('aria-expanded', 'false');
});

test('playground filters labs by solved state', async ({ page, seed }) => {
  await seed(PARTIAL);
  await open(page, '/playground');
  const cards = page.getByRole('main').locator('a[href^="#/playground/"]');
  await expect(cards).toHaveCount(LABS.length);
  await page.getByRole('radio', { name: `All (${LABS.length})` }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(cards).toHaveCount(LABS.length - 2);
  await page.getByRole('radio', { name: 'Solved (2)' }).click();
  await expect(cards).toHaveCount(2);
});
