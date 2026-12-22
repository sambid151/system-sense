/** Coverage 4: light by default, dark only by the learner's choice. */
import { expect, open, test } from './support/fixtures';

const THEME_KEY = 'systemsense:theme';
const PROGRESS_KEY = 'systemsense:progress';

for (const scheme of ['light', 'dark'] as const) {
  test(`starts light with a ${scheme} system setting and nothing saved`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page, '/');
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
  });
}

test('the system setting never changes the theme, before or after a choice', { tag: '@smoke' }, async ({ page }) => {
  const html = page.locator('html');
  await page.emulateMedia({ colorScheme: 'light' });
  await open(page, '/');
  await expect(html).not.toHaveClass(/dark/);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(html).not.toHaveClass(/dark/);
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(html).toHaveClass(/dark/);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(html).toHaveClass(/dark/);
});

test('a chosen dark theme and a chosen light theme both survive a reload', async ({ page }) => {
  const html = page.locator('html');
  await open(page, '/');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(html).toHaveClass(/dark/);
  await page.reload();
  await expect(html).toHaveClass(/dark/);
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(html).not.toHaveClass(/dark/);
  await page.reload();
  await expect(html).not.toHaveClass(/dark/);
});

for (const [saved, dark] of [['dark', true], ['light', false]] as const) {
  test(`an existing saved ${saved} choice is respected, even against the system setting`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: dark ? 'light' : 'dark' });
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [THEME_KEY, saved]);
    await open(page, '/');
    if (dark) await expect(page.locator('html')).toHaveClass(/dark/);
    else await expect(page.locator('html')).not.toHaveClass(/dark/);
  });
}

for (const bad of ['sepia', '', 'DARK', 'null']) {
  test(`an invalid saved theme (${JSON.stringify(bad)}) falls back to light`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [THEME_KEY, bad]);
    await open(page, '/');
    await expect(page.locator('html')).not.toHaveClass(/dark/);
  });
}

test('the page is light from the first paint, with no dark flash for a new visitor', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  // The inline script runs before anything renders: record the class at the very first document-ready moment.
  await page.addInitScript(() => {
    (window as unknown as { __dark: boolean[] }).__dark = [];
    new MutationObserver(() => (window as unknown as { __dark: boolean[] }).__dark.push(document.documentElement.classList.contains('dark')))
      .observe(document, { attributes: true, attributeFilter: ['class'], subtree: true });
  });
  await open(page, '/');
  expect(await page.evaluate(() => (window as unknown as { __dark: boolean[] }).__dark.some(Boolean))).toBe(false);
});

test('choosing a theme leaves learning progress untouched', async ({ page }) => {
  await open(page, '/');
  await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ state: { read: {}, solved: {}, quiz: {}, bookmarks: { quorums: 1 }, lastVisit: null }, version: 2 })), PROGRESS_KEY);
  const before = await page.evaluate((k) => localStorage.getItem(k), PROGRESS_KEY);
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await page.reload();
  expect(await page.evaluate((k) => localStorage.getItem(k), PROGRESS_KEY)).toBe(before);
});
