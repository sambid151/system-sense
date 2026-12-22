/** Coverage 5: section navigation and scroll-spy, on a phone and on a wide screen. */
import type { Page } from '@playwright/test';
import { openLesson } from './support/actions';
import { bySlug } from './support/data';
import { expect, horizontalOverflow, saved, test } from './support/fixtures';

const lb = bySlug('load-balancing');
const top = (page: Page, selector: string) => page.locator(selector).evaluate((el) => el.getBoundingClientRect().top);

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the section bar jumps to a section and follows the scroll', { tag: '@smoke' }, async ({ page }) => {
    await openLesson(page, lb);
    const bar = page.getByRole('button', { name: /^Jump to section/ });
    await bar.click();
    await page.getByRole('button', { name: 'When to use it' }).click();
    await expect.poll(() => top(page, '#when')).toBeLessThan(250);
    await expect(bar).toContainText('When to use it');
    await page.locator('#takeaways').scrollIntoViewIfNeeded();
    await expect(bar).toContainText(/Key takeaways|Knowledge check/);
  });

  test('the menu navigates, and lessons do not overflow', async ({ page }) => {
    await openLesson(page, lb);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'Glossary' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Glossary|words|terms/i);
  });

  test('mark as read is saved', async ({ page }) => {
    await openLesson(page, lb);
    await page.getByRole('button', { name: 'Mark as read' }).first().click();
    expect((await saved(page)).read[lb.slug]).toBeTruthy();
  });
});

test('on a wide screen the jump buttons and the side list follow along', async ({ page }) => {
  await openLesson(page, lb);
  await page.getByRole('button', { name: 'Go to the lab' }).click();
  await expect.poll(() => top(page, '#simulation')).toBeLessThan(200);
  await expect(page.getByRole('complementary').locator('[aria-current="location"]')).toHaveText(/Simulation/);
  await page.evaluate(() => scrollTo(0, 0));
  await page.getByRole('button', { name: 'Go to the quiz' }).click();
  await expect.poll(() => top(page, '#quiz')).toBeLessThan(200);
});
