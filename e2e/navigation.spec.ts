/** Coverage 1: Home, Curriculum, module and lesson navigation. */
import { bySlug, CATALOG, MODULES, PARTIAL } from './support/data';
import { expect, open, ready, test } from './support/fixtures';

test('a first visit leads into the first lesson', { tag: '@smoke' }, async ({ page }) => {
  await open(page, '/');
  await page.getByRole('link', { name: 'Start learning' }).click();
  await expect(page.getByRole('heading', { level: 1, name: CATALOG[0].title })).toBeVisible();
});

test('a returning learner sees their dashboard', { tag: '@smoke' }, async ({ page, seed }) => {
  await seed(PARTIAL);
  await open(page, '/');
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Continue learning' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your modules' })).toBeVisible();
});

test('curriculum to module to lesson, then next and previous', { tag: '@smoke' }, async ({ page }) => {
  await open(page, '/curriculum');
  await page.getByRole('link', { name: /Module overview.*Scaling/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: MODULES[0].title })).toBeVisible();
  await page.getByRole('main').getByRole('link', { name: new RegExp(`^${CATALOG[0].title}`) }).first().click();
  await ready(page);
  await expect(page.getByRole('heading', { level: 1, name: CATALOG[0].title })).toBeVisible();
  const lessonNav = page.getByRole('navigation', { name: 'Lesson navigation' });
  await lessonNav.getByRole('link', { name: /Next/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: CATALOG[1].title })).toBeVisible();
  await lessonNav.getByRole('link', { name: /Previous/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: CATALOG[0].title })).toBeVisible();
});

test('the breadcrumb goes back to the module and the curriculum', async ({ page }) => {
  await open(page, `/learn/scaling/${bySlug('caching').slug}`);
  const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' });
  await crumbs.getByRole('link', { name: MODULES[0].title }).click();
  await expect(page.getByRole('heading', { level: 1, name: MODULES[0].title })).toBeVisible();
  await page.goBack();
  await crumbs.getByRole('link', { name: 'Curriculum' }).click();
  await expect(page.getByRole('searchbox')).toBeVisible();
});

test('a route change moves focus to the new page', async ({ page }) => {
  await open(page, '/');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Progress' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});

test('an unknown address shows the not-found page', async ({ page }) => {
  await open(page, '/learn/scaling/no-such-lesson');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/not found|does not exist/i);
});
