import { expect, test } from '@playwright/test';
import { createEmployee, navigate, PASSWORD, signIn } from './helpers';

// Safeguards from the Nielsen heuristics review (DOCUMENTATION.md, usability section).

test('#3 #5: closing a form with unsaved changes asks first; an untouched form just closes', async ({ page }) => {
  await signIn(page, 'hr@dexa.test', PASSWORD);
  await navigate(page, 'Employee Directory', 'Employees');
  await page.getByRole('button', { name: 'Add employee' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Add employee' })).toHaveCount(0); // nothing typed: closes

  await page.getByRole('button', { name: 'Add employee' }).click();
  await page.getByLabel('Full name').fill('Half Typed');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Discard changes?' })).toBeVisible();
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await expect(page.getByLabel('Full name')).toHaveValue('Half Typed');
  await page.getByRole('dialog', { name: 'Add employee' }).getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Discard changes' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('#5: deactivating an employee names the consequence and can be cancelled', async ({ page, request }) => {
  const emp = await createEmployee(request, 'Wawan Setiadi');
  await signIn(page, 'hr@dexa.test', PASSWORD);
  await page.goto('/employees');
  await page.getByLabel('Search employees').fill(emp.email);
  await page.getByText(emp.email).click();
  const form = page.getByRole('dialog', { name: 'Edit Wawan Setiadi' });
  await form.getByLabel('Status', { exact: true }).selectOption('0');
  await form.getByRole('button', { name: 'Save changes' }).click();
  const ask = page.getByRole('dialog', { name: 'Deactivate Wawan Setiadi?' });
  await expect(ask.getByText(/will not be able to sign in/)).toBeVisible();
  await ask.getByRole('button', { name: 'Cancel' }).click();
  await expect(form).toBeVisible(); // still editing, nothing saved
  await form.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('dialog', { name: 'Deactivate Wawan Setiadi?' }).getByRole('button', { name: 'Deactivate' }).click();
  await expect(page.getByText('Wawan Setiadi updated')).toBeVisible();
});

test('#7 #6: date presets, "/" to search, and filters remembered for the session', async ({ page }) => {
  await signIn(page, 'hr@dexa.test', PASSWORD);
  await page.goto('/attendance');
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Today', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel('Attendance status').selectOption('LATE');
  await page.getByLabel('Attendance status').blur(); // focus out of the select
  await page.keyboard.press('/');
  await expect(page.getByLabel('Search employees')).toBeFocused();
  await page.goto('/dashboard');
  await page.goto('/attendance');
  await expect(page.getByLabel('Attendance status')).toHaveValue('LATE');
  await expect(page.getByRole('button', { name: 'Today', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('#1 #9: going offline is announced with what it means', async ({ page, context }) => {
  await signIn(page, 'hr@dexa.test', PASSWORD);
  await context.setOffline(true);
  await expect(page.getByText('You are offline. Nothing can be sent until your connection is back.')).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText(/You are offline/)).toHaveCount(0);
});

test('#10: help explains location labels, OS settings and what data is kept', async ({ page }) => {
  await signIn(page, 'hr@dexa.test', PASSWORD);
  await page.goto('/help');
  await page.getByText('What do WFH, WFO, Outside and Unverified mean?').click();
  await expect(page.getByText(/less precise than ±200 m/)).toBeVisible();
  await page.getByText('What does Dexa HR store about me, and who sees it?').click();
  await expect(page.getByText(/Stored rounded to about 11 m/)).toBeVisible();
  await page.getByText('My location does not work').click();
  await page.locator('#location-problems').getByText('Other devices').click();
  for (const os of ['macOS', 'Windows', 'Linux', 'Android', 'iPhone/iPad']) await expect(page.locator('#location-problems td', { hasText: new RegExp(`^${os.replace('/', '\\/')}$`) })).toBeVisible();
});
