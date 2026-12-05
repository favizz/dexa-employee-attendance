import { expect, test } from '@playwright/test';
import { isMobile, PASSWORD, signIn, watchConsole } from './helpers';

test('wrong password shows one generic message', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('hr@dexa.test');
  await page.getByLabel('Password', { exact: true }).fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText('Invalid email or password');
});

test('sign-in fields stop at their maximum length', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('a'.repeat(300));
  await expect(page.getByLabel('Email')).toHaveValue('a'.repeat(254)); // RFC 5321
  await page.getByLabel('Password', { exact: true }).fill('p'.repeat(100));
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('p'.repeat(64)); // NIST SP 800-63B
});

test('HR signs in and sees the layout for this screen size', async ({ page }) => {
  const errors = watchConsole(page);
  await signIn(page, 'hr@dexa.test', PASSWORD);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Rina');
  if (isMobile(page)) {
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
    await expect(page.locator('.sidebar')).toBeHidden();
  } else {
    await expect(page.locator('.sidebar')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
  }
  await expect(page.getByRole('navigation', { name: "Today's numbers" })).toBeVisible();
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(errors).toEqual([]);
});
