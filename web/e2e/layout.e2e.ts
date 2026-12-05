import { expect, test } from '@playwright/test';
import { expectNoSidewaysScroll, PASSWORD, signIn, watchConsole } from './helpers';

const pages = [
  ['/dashboard', /Good (morning|afternoon|evening)/],
  ['/live-attendance', /Live Attendance/],
  ['/my-attendance', /My Attendance/],
  ['/employees', /Employee Directory/],
  ['/attendance', /Attendance Monitoring/],
  ['/help', /Help/],
] as const;

test('every page fits the screen with no sideways scrolling or console errors', async ({ page }) => {
  const errors = watchConsole(page);
  await signIn(page, 'hr@dexa.test', PASSWORD);
  for (const [path, heading] of pages) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    await page.waitForLoadState('networkidle');
    await expectNoSidewaysScroll(page);
  }
  await page.goto('/login'); // signed in: redirected
  await expect(page).toHaveURL(/\/dashboard$/);
  expect(errors).toEqual([]);
});

test('sign-in page fits the screen', async ({ page }) => {
  await page.goto('/login');
  await expectNoSidewaysScroll(page);
});

test('the app is installable: manifest and service worker are served', async ({ page, request }) => {
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest).toMatchObject({ short_name: 'Dexa HR', display: 'standalone', start_url: '/dashboard' });
  expect((await request.get('/sw.js')).status()).toBe(200);
  await page.goto('/login');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest');
});

test('pages load quickly (navigation timing budget)', async ({ page }) => {
  await signIn(page, 'hr@dexa.test', PASSWORD);
  await page.goto('/dashboard');
  await expect(page.getByRole('navigation', { name: "Today's numbers" })).toBeVisible();
  const t = await page.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    return { domContentLoaded: n.domContentLoadedEventEnd, load: n.loadEventEnd, transferKb: Math.round(n.transferSize / 1024) };
  });
  console.log(`dashboard timing: ${JSON.stringify(t)}`);
  expect(t.domContentLoaded).toBeLessThan(3000);
});
