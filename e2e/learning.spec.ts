/** Coverage 8 and 9: quiz completion, mastery, recommendations and resuming. */
import { openLesson, takeQuiz } from './support/actions';
import { bySlug, CATALOG, PARTIAL, T } from './support/data';
import { expect, open, saved, test } from './support/fixtures';
import { QUIZ_ANSWERS } from './support/answers';

const lb = bySlug('load-balancing');
const answers = QUIZ_ANSWERS[lb.slug];

test('finishing a quiz records the best score', { tag: '@smoke' }, async ({ page }) => {
  await openLesson(page, lb);
  const total = await takeQuiz(page, (i) => (answers[i] + 1) % 2);
  const first = (await saved(page)).quiz[lb.slug];
  expect(first.total).toBe(total);
  expect(first.correct).toBeLessThan(total);
  await page.reload();
  await openLesson(page, lb);
  await takeQuiz(page, (i) => answers[i]);
  expect((await saved(page)).quiz[lb.slug].correct).toBe(total);
});

test('reading, the lab and any quiz score complete a lesson; full marks master it', async ({ page, seed }) => {
  await seed({ read: { [lb.slug]: T }, solved: { [lb.simId!]: T }, quiz: { [lb.slug]: { correct: 1, total: 3, at: T } }, bookmarks: {}, lastVisit: null });
  await openLesson(page, lb);
  await expect(page.locator('article > header').getByText('Completed', { exact: true })).toBeVisible();
  await takeQuiz(page, (i) => answers[i]);
  await expect(page.locator('article > header').getByText('Mastered', { exact: true })).toBeVisible();
});

test('the dashboard counts completed and mastered separately', async ({ page, seed }) => {
  await seed(PARTIAL);
  await open(page, '/');
  const metric = (label: string) => page.locator('dl > div', { has: page.getByText(label, { exact: true }) }).locator('dd');
  await expect(metric('Lessons completed')).toContainText(`3 of ${CATALOG.length}`);
  await expect(metric('Lessons mastered')).toContainText(`1 of ${CATALOG.length}`);
});

test('recommendations say what to revise and why', async ({ page, seed }) => {
  await seed(PARTIAL);
  await open(page, '/');
  const next = page.getByRole('region', { name: 'Next and to revise' });
  await expect(next).toContainText(bySlug('vertical-vs-horizontal').title);
  await expect(next).toContainText('Your best quiz score was 1/3');
  await expect(next).toContainText('its lab is not solved yet');
});

test('Continue learning returns to the section left open', { tag: '@smoke' }, async ({ page, seed }) => {
  await seed(PARTIAL);
  await open(page, '/');
  await page.getByRole('link', { name: 'Continue learning' }).click();
  await expect(page.getByRole('heading', { level: 1, name: bySlug('caching').title })).toBeVisible();
  await expect.poll(() => page.locator('#simulation').evaluate((el) => el.getBoundingClientRect().top)).toBeLessThan(250);
  await expect(page).not.toHaveURL(/resume=/);
});

test('the last lesson and section opened become the resume point', async ({ page }) => {
  const quorums = bySlug('quorums');
  await openLesson(page, quorums);
  await page.getByRole('button', { name: 'Go to the quiz' }).click();
  await expect.poll(async () => (await saved(page)).lastVisit?.section).toBe('quiz');
  await open(page, '/');
  await expect(page.getByRole('heading', { name: quorums.title }).first()).toBeVisible();
});
