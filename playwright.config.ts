/**
 * Browser regression tests. They run against a fresh production build served by `vite preview`.
 *
 * Tags: @smoke (fast subset), @a11y (accessibility scans), @chromium-only (layout or exhaustive checks that would add
 * little by repeating them in every engine).
 */
import { defineConfig, devices } from '@playwright/test';

const PORT = 4180;

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: true,
  // Several tabs per test make this suite heavy. More workers than this overload Firefox and WebKit into timeouts.
  workers: 4,
  // No retries: a test that only sometimes passes should be seen, and then fixed.
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { outputFolder: './playwright-report', open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Recording a trace screencasts every open tab. In Firefox and WebKit that slowed multi-tab tests past their limits,
    // so only Chromium records one. Add --trace=on to debug the others.
    trace: 'off',
    screenshot: 'only-on-failure',
    reducedMotion: 'reduce',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], trace: 'retain-on-failure' } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, grepInvert: /@chromium-only/, workers: 2 },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, grepInvert: /@chromium-only/, workers: 2 },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 240_000,
  },
});
