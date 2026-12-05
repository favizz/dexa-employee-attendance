import { expect, test } from '@playwright/test';
import { apiToken, createEmployee, navigate, PASSWORD, signIn, watchConsole } from './helpers';

test('HR adds an employee: the form explains each limit before saving', async ({ page }) => {
  const errors = watchConsole(page);
  await signIn(page, 'hr@dexa.test', PASSWORD);
  await navigate(page, 'Employee Directory', 'Employees');
  await page.getByRole('button', { name: 'Add employee' }).click();
  const form = page.getByRole('dialog', { name: 'Add employee' });
  const save = form.getByRole('button', { name: 'Add employee' });

  await save.click(); // empty form
  await expect(form.getByText('Enter at least 2 characters').first()).toBeVisible();
  await expect(form.getByText('Enter the email')).toBeVisible();
  await expect(form.getByText('At least 8 characters')).toBeVisible();
  await expect(form.getByText('Choose the home area')).toBeVisible();

  await form.getByLabel('Full name').fill('X'.repeat(80));
  await expect(form.getByLabel('Full name')).toHaveValue('X'.repeat(60)); // civil registry limit
  await form.getByLabel('Full name').fill('Budi 2');
  await expect(form.getByText('Use letters, spaces, dots, apostrophes and hyphens only')).toBeVisible();
  await form.getByLabel('Phone (optional)').fill('0812abc');
  await expect(form.getByText('Start with 0 or +, then digits, spaces or dashes')).toBeVisible();
  await form.getByLabel('Phone (optional)').fill('02112345');
  await expect(form.getByText('Too short: 8 digits, at least 9')).toBeVisible();

  const email = `ui-hr-${Date.now()}@dexa.test`;
  await form.getByLabel('Full name').fill("Siti Nur'aini");
  await form.getByLabel('Email (used to sign in)').fill(email);
  await form.getByLabel('Phone (optional)').fill('0812-3456-7890');
  await form.getByLabel('Job position').fill('Data Analyst');
  await form.getByLabel('Initial password').fill('Welcome123');
  await form.getByLabel('Home area').selectOption('Beji, Depok');
  await expect(form.getByLabel('Latitude')).toHaveValue('-6.402'); // filled from the area
  await save.click();
  await expect(page.getByText(/^Siti Nur'aini added as DXA-\d{4}$/)).toBeVisible();

  // Edit: change the position
  await page.getByLabel('Search employees').fill(email);
  await page.getByText(email).click();
  const edit = page.getByRole('dialog', { name: "Edit Siti Nur'aini" });
  await edit.getByLabel('Job position').fill('Senior Data Analyst');
  await edit.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText("Siti Nur'aini updated")).toBeVisible();
  await expect(page.getByText('Senior Data Analyst')).toBeVisible();
  expect(errors).toEqual([]);
});

test('HR monitors attendance read-only and opens the selfie', async ({ page, request }) => {
  const emp = await createEmployee(request, 'Agus Setiawan');
  const token = await apiToken(request, emp.email, emp.password);
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  const res = await request.post('/api/attendance/clock-in', {
    headers: { authorization: `Bearer ${token}` },
    multipart: { photo: { name: 'selfie.jpg', mimeType: 'image/jpeg', buffer: jpeg }, note: 'Monitoring test', latitude: '-6.2341', longitude: '106.9901', accuracy: '15' },
  });
  expect(res.status()).toBe(201);

  await signIn(page, 'hr@dexa.test', PASSWORD);
  await navigate(page, 'Attendance Monitoring', 'Monitoring');
  await expect(page.getByText('View only')).toBeVisible();
  await page.getByLabel('Search employees').fill(emp.employeeCode);
  const row = page.locator('tbody tr', { hasText: 'Agus Setiawan' });
  await expect(row).toHaveCount(1);
  await expect(row.getByText('Monitoring test')).toBeVisible();
  await expect(row.getByText('WFH')).toBeVisible();
  await expect(row.getByText('16 m from home')).toBeVisible();
  await row.getByRole('button', { name: 'View clock-in photo' }).click();
  await expect(page.getByRole('dialog', { name: /Agus Setiawan · Clock-in photo/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /edit|delete/i })).toHaveCount(0);
});

test('employees cannot open HR pages', async ({ page, request }) => {
  const emp = await createEmployee(request, 'Joko Susilo');
  await signIn(page, emp.email, emp.password);
  await page.goto('/employees');
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('link', { name: /Employee Directory|Employees/ })).toHaveCount(0);
});
