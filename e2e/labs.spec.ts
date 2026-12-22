/** Coverage 7: lab simulations and Build a system. */
import { bySlug, LABS } from './support/data';
import { expect, holdWriteLock, open, saved, test } from './support/fixtures';

test('meeting the load balancer challenge marks it solved', { tag: '@smoke' }, async ({ page }) => {
  await open(page, '/playground/load-balancing');
  await page.getByRole('switch').first().click();
  await page.getByRole('radio', { name: 'Least connections' }).click();
  const step = page.getByRole('button', { name: 'Step 100 ms' });
  // Twenty simulated seconds, a tenth at a time. Pressed in one go: each press queues on the one before.
  await step.evaluate((button: HTMLButtonElement) => {
    for (let i = 0; i < 215; i++) button.click();
  });
  await expect(page.getByText('Challenge solved', { exact: true })).toBeVisible();
  expect((await saved(page)).solved['load-balancing']).toBeTruthy();
});

test('a server can be crashed and restored from the keyboard', async ({ page }) => {
  await open(page, '/playground/load-balancing');
  const server = page.getByRole('button', { name: /^Server 2/ });
  await server.focus();
  await server.press('Enter');
  await expect(server).toHaveAccessibleName(/Crashed/);
  await server.press('Space');
  await expect(server).toHaveAccessibleName(/Healthy/);
});

test('lab charts answer to their controls', { tag: '@chromium-only' }, async ({ page }) => {
  for (const [sim, chart] of [['rate-limiter', 'Request timeline'], ['failure-detection', 'Heartbeat timeline'], ['slo-burn', 'Error rate over a day'], ['dns-failover', 'Share of users moved over time']] as const) {
    await open(page, `/playground/${sim}`);
    const svg = page.getByRole('img', { name: chart });
    const before = await svg.innerHTML();
    const other = page.getByRole('main').getByRole('radio', { checked: false });
    if (await other.count()) await other.first().click();
    else await page.getByRole('slider').first().press('End');
    await expect.poll(() => svg.innerHTML(), { message: sim }).not.toBe(before);
  }
});

test('the lab comes before its analogy, which is one press away', async ({ page }) => {
  await open(page, `/playground/${LABS[0].simId}`);
  await page.getByRole('button', { name: 'See the analogy' }).click();
  const heading = page.getByRole('heading', { name: new RegExp(bySlug('load-balancing').analogy.title) });
  await expect(heading).toBeInViewport();
  await page.getByText('Show pictures').click();
  await expect(page.getByRole('button', { name: /Expand Real-life picture/ })).toBeVisible();
});

test.describe('Build a system', () => {
  const goals = /^Goals: /;

  test('a winning design meets every goal and is saved', { tag: '@smoke' }, async ({ page }) => {
    await open(page, '/build');
    const heading = page.getByRole('heading', { name: goals });
    await expect(heading).toHaveText('Goals: 1 of 3 met');
    await page.getByRole('switch').first().click();
    for (const [label, value] of [['Load balancers', '2'], ['App servers', '12'], ['Cache', '8'], ['Read replicas', '1']]) {
      await page.getByRole('slider', { name: new RegExp(`^${label}`) }).fill(value);
    }
    await expect(heading).toHaveText('Goals: 3 of 3 met');
    await expect(page.getByText('Met', { exact: true })).toHaveCount(3);
    expect((await saved(page)).solved['build:photo-app']).toBeTruthy();
  });

  test('scenarios are a keyboard radio group, and reselecting keeps the design', async ({ page }) => {
    await open(page, '/build');
    const apps = page.getByRole('slider', { name: /^App servers/ });
    await apps.fill('9');
    const first = page.getByRole('radio', { name: /^Photo-sharing/ });
    await first.click();
    await expect(apps).toHaveValue('9');
    await first.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: /^Festival/ })).toBeChecked();
    await expect(apps).toHaveValue('4');
  });
});

test('a solved lab is kept even while another tab holds things up', async ({ page, context }) => {
  await open(page, '/build');
  const holder = await holdWriteLock(context);
  await page.getByRole('switch').first().click();
  for (const [label, value] of [['Load balancers', '2'], ['App servers', '12'], ['Cache', '8'], ['Read replicas', '1']]) {
    await page.getByRole('slider', { name: new RegExp(`^${label}`) }).fill(value);
  }
  await expect(page.getByRole('alert')).toContainText('waiting for another SystemSense tab');
  await holder.release();
  await expect(page.getByRole('alert')).toBeEmpty();
  expect((await saved(page)).solved['build:photo-app']).toBeTruthy();
});
