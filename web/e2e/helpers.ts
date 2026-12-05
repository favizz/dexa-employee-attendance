import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const PASSWORD = 'Password123!';
/** Demo home used by test employees; the browser's position (playwright.config) is 16 m from it. */
export const HOME = { homeLabel: 'Bekasi Barat, Bekasi', homeLatitude: -6.234, homeLongitude: 106.99 };
export const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1280) <= 860;

let seq = 0;
const unique = () => `${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export async function apiToken(request: APIRequestContext, email = 'hr@dexa.test', password = PASSWORD) {
  const res = await request.post('/api/auth/login', { data: { email, password } });
  expect(res.status()).toBe(200);
  return (await res.json()).accessToken as string;
}

/** A fresh employee per test, so tests never share attendance state. */
export async function createEmployee(request: APIRequestContext, name = 'Uji Coba') {
  const token = await apiToken(request);
  const email = `ui-${unique()}@dexa.test`;
  const res = await request.post('/api/employees', {
    headers: { authorization: `Bearer ${token}` },
    data: { fullName: name, email, departmentId: 2, jobPosition: 'QA Engineer', employmentStatus: 'CONTRACT', joinDate: '2026-12-01', password: 'Welcome123', ...HOME },
  });
  expect(res.status()).toBe(201);
  return { email, password: 'Welcome123', ...(await res.json()) } as { email: string; password: string; id: number; fullName: string; employeeCode: string };
}

export async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

/** Opens a page through the navigation a real user would use: sidebar on desktop, tab bar on a phone. */
export async function navigate(page: Page, desktopLabel: string, mobileLabel: string) {
  const nav = isMobile(page) ? page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: mobileLabel, exact: true })
    : page.locator('.sidebar').getByRole('link', { name: desktopLabel });
  await nav.click();
}

/** Fails the test on uncaught errors or console errors. */
export function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}

export async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, 'page scrolls sideways').toBeLessThanOrEqual(0);
  // Also catch content that is cut off by an overflow:hidden parent rather than scrolling.
  const offscreen = await page.evaluate(() => [...document.querySelectorAll('.content *')]
    .filter((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || r.right <= window.innerWidth + 1) return false;
      // Content inside a deliberate scroll container (the wide desktop table) is fine.
      for (let p = el.parentElement; p; p = p.parentElement) if (['auto', 'scroll'].includes(getComputedStyle(p).overflowX)) return false;
      return true;
    })
    .slice(0, 5).map((el) => `${el.tagName.toLowerCase()}.${el.className}`));
  expect(offscreen, 'elements extend past the right edge of the screen').toEqual([]);
}

/** Takes the attendance selfie: inline on desktop; on a phone, the full-screen camera and then "Use photo". */
export async function takeSelfie(page: Page) {
  await page.getByRole('button', { name: 'Take photo' }).click();
  if (isMobile(page)) await page.getByRole('button', { name: 'Use photo' }).click();
  await expect(page.getByRole('img', { name: 'Your attendance photo' })).toBeVisible();
}
