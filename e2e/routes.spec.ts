/** Coverage 2: every lesson and lab route renders. One engine is enough: the routes do not differ by browser. */
import { CATALOG, LABS, lesson, MODULES } from './support/data';
import { expect, ready, test } from './support/fixtures';

test.describe('every route', { tag: '@chromium-only' }, () => {
  for (const m of MODULES) {
    test(`lessons and labs in ${m.title}`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.goto('/#/about');
      for (const c of CATALOG.filter((x) => x.moduleSlug === m.slug)) {
        await page.evaluate((hash) => (location.hash = hash), lesson(c));
        await expect(page.getByRole('heading', { level: 1, name: c.title, exact: true })).toBeVisible();
        await expect(page.locator('#quiz')).toBeAttached();
        await expect(page.locator('#everyday figure').first()).toBeAttached();
        await expect(page.locator('#simulation')).toHaveCount(c.simId ? 1 : 0);
        if (!c.simId) continue;
        await page.evaluate((hash) => (location.hash = hash), `/playground/${c.simId}`);
        await ready(page);
        await expect(page.getByText(/^(Your challenge|Challenge solved)$/)).toBeVisible();
        await expect(page.getByText('This simulation hit an error.')).toHaveCount(0);
      }
    });
  }

  test('the curriculum links every lesson and lab', async ({ page }) => {
    await page.goto('/#/curriculum');
    await page.getByRole('button', { name: 'Expand all' }).click();
    const links = await page.getByRole('main').getByRole('link').evaluateAll((all) => all.map((a) => a.getAttribute('href')));
    const missing = [...CATALOG.map((c) => `#${lesson(c)}`), ...LABS.map((c) => `#${lesson(c)}?resume=simulation`)].filter((h) => !links.includes(h));
    expect(missing).toEqual([]);
  });
});
