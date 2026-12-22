/** Things a learner does, shared between test files. */
import type { Page } from '@playwright/test';
import { lesson } from './data';
import { expect, open, ready } from './fixtures';

export async function openLesson(page: Page, c: { moduleSlug: string; slug: string; title: string }) {
  await open(page, lesson(c));
  await expect(page.getByRole('heading', { level: 1, name: c.title, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Submit answer' }).first()).toBeAttached();
}

/** Move to another lesson inside an already loaded tab. */
export async function goToLesson(page: Page, c: { moduleSlug: string; slug: string; title: string }) {
  await page.evaluate((hash) => (location.hash = hash), lesson(c));
  await expect(page.getByRole('heading', { level: 1, name: c.title, exact: true })).toBeVisible();
  await ready(page);
}

export const bookmarkButton = (page: Page) => page.getByRole('button', { name: 'Bookmark', exact: true });

/** Answer every question with the option `pick` chooses, and submit each. */
export async function takeQuiz(page: Page, pick: (question: number) => number = () => 0) {
  const questions = page.locator('#quiz fieldset');
  await expect(questions.first()).toBeVisible();
  const count = await questions.count();
  for (let i = 0; i < count; i++) {
    await questions.nth(i).getByRole('radio').nth(pick(i)).click();
    await questions.nth(i).getByRole('button', { name: 'Submit answer' }).click();
  }
  return count;
}
