import { expect, test } from '@playwright/test';
import { createEmployee, navigate, signIn, watchConsole } from './helpers';

test('employee clocks in and out with a selfie, then sees it in the log', async ({ page, request }) => {
  const errors = watchConsole(page);
  const me = await createEmployee(request, 'Sinta Rahayu');
  await signIn(page, me.email, me.password);
  await navigate(page, 'Live Attendance', 'Attendance');
  await expect(page.getByRole('heading', { name: 'Live Attendance' })).toBeVisible();
  await expect(page.getByText('No activity yet')).toBeVisible();

  // Clock in
  await page.getByRole('button', { name: 'Clock In' }).click();
  const dialog = page.getByRole('dialog', { name: 'Clock In' });
  await expect(dialog.getByRole('button', { name: 'Clock In' })).toBeDisabled(); // no photo yet
  await dialog.getByRole('button', { name: 'Take photo' }).click();
  const note = dialog.getByLabel('Note (optional)');
  await note.fill('n'.repeat(300));
  await expect(note).toHaveValue('n'.repeat(255));
  await expect(dialog.getByText('255/255')).toBeVisible();
  await note.fill('Working from home, Bogor');
  await dialog.getByRole('button', { name: 'Clock In' }).click();
  await expect(page.getByText(/^Clocked in at \d\d:\d\d$/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Clock In' })).toBeDisabled();
  await expect(page.locator('.log li')).toHaveCount(1);
  await expect(page.locator('.log img.log-photo')).toHaveCount(1); // the photo loads back from the server

  // Clock out
  await page.getByRole('button', { name: 'Clock Out' }).click();
  const out = page.getByRole('dialog', { name: 'Clock Out' });
  await out.getByRole('button', { name: 'Take photo' }).click();
  await out.getByRole('button', { name: 'Clock Out' }).click();
  await expect(page.getByText("You're done for today. Thanks!")).toBeVisible();
  await expect(page.locator('.log img.log-photo')).toHaveCount(2);

  // Attendance log page
  await navigate(page, 'My Attendance Log', 'My Log');
  await expect(page.locator('.photo-cell img')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('a reload keeps the attendance, because it comes from the server', async ({ page, request }) => {
  const me = await createEmployee(request, 'Rudi Hartono');
  await signIn(page, me.email, me.password);
  await page.goto('/live-attendance');
  await page.getByRole('button', { name: 'Clock In' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Take photo' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Clock In' }).click();
  await expect(page.locator('.log li')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.log li')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Clock In' })).toBeDisabled();
});
