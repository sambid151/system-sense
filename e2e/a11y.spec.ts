/** Coverage 12: axe scans of representative pages and open states. */
import { openLesson } from './support/actions';
import { bySlug, lesson, PARTIAL, record } from './support/data';
import { axeViolations, expect, open, test } from './support/fixtures';

const lb = bySlug('load-balancing');
const ROUTES = ['/', '/curriculum', '/learn/scaling', lesson(lb), '/playground', '/playground/load-balancing', '/build', '/progress', '/glossary', '/about', '/no-such-page'];

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} theme`, { tag: scheme === 'dark' ? ['@a11y', '@chromium-only'] : '@a11y' }, () => {
    test.use({ colorScheme: scheme });
    for (const route of ROUTES) {
      test(`no violations on ${route}`, async ({ page, seed }) => {
        await seed(PARTIAL);
        await open(page, route);
        expect(await axeViolations(page)).toEqual([]);
      });
    }
  });
}

test.describe('open states', { tag: '@a11y' }, () => {
  test('first visit, on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/');
    expect(await axeViolations(page)).toEqual([]);
  });

  test('search dialog', async ({ page }) => {
    await open(page, '/about');
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox').fill('cache');
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
  });

  test('diagram viewer', async ({ page }) => {
    await openLesson(page, lb);
    await page.getByRole('button', { name: /^Expand picture/ }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await axeViolations(page, 'dialog')).toEqual([]);
  });

  test('section list on a phone, and the storage warning', async ({ page, seed }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seed(record(PARTIAL, 3));
    await openLesson(page, lb);
    await page.getByRole('button', { name: /^Jump to section/ }).click();
    await expect(page.getByRole('alert')).toContainText('newer version');
    expect(await axeViolations(page)).toEqual([]);
  });
});
