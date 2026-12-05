import { expect, test } from '@playwright/test';
import { apiToken, createEmployee, isMobile, navigate, signIn, takeSelfie, watchConsole } from './helpers';

test('employee clocks in and out with a selfie, then sees it in the log', async ({ page, request }) => {
  const errors = watchConsole(page);
  const me = await createEmployee(request, 'Sinta Rahayu');
  await signIn(page, me.email, me.password);
  await navigate(page, 'Live Attendance', 'Attendance');
  await expect(page.getByRole('heading', { name: 'Live Attendance' })).toBeVisible();
  await expect(page.getByText('No activity yet')).toBeVisible();
  await expect(page.getByText('At home: Work From Home')).toBeVisible();
  await expect(page.getByText(/16 m from your home location/)).toBeVisible();

  // Clock in
  await page.getByRole('button', { name: 'Clock In' }).click();
  const dialog = page.getByRole('dialog', { name: 'Clock In' });
  await expect(dialog.getByRole('button', { name: 'Clock In' })).toBeDisabled(); // no photo yet
  await takeSelfie(page);
  const note = dialog.getByLabel('Note (optional)');
  await note.fill('n'.repeat(300));
  await expect(note).toHaveValue('n'.repeat(255));
  await expect(dialog.getByText('255/255')).toBeVisible();
  await note.fill('Working from home, Bogor');
  await dialog.getByRole('button', { name: 'Clock In' }).click();
  await expect(page.getByText(/^Clocked in at \d\d:\d\d WIB · WFH$/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Clock In' })).toBeDisabled();
  await expect(page.locator('.log li')).toHaveCount(1);
  await expect(page.locator('.log img.log-photo')).toHaveCount(1); // the photo loads back from the server
  await expect(page.locator('.log li').first().getByText('WFH')).toBeVisible();

  // Clock out
  await page.getByRole('button', { name: 'Clock Out' }).click();
  const out = page.getByRole('dialog', { name: 'Clock Out' });
  await takeSelfie(page);
  // Before 18:00 WIB the button warns that this is an early clock-out (Nielsen #5).
  const early = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: 'numeric', hourCycle: 'h23' }).format(new Date())) < 18;
  if (early) await expect(out.getByText(/Your shift ends at 18:00/)).toBeVisible();
  await out.getByRole('button', { name: early ? 'Clock out early' : 'Clock Out', exact: true }).click();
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
  await takeSelfie(page);
  await page.getByRole('dialog', { name: 'Clock In' }).getByRole('button', { name: 'Clock In' }).click();
  await expect(page.locator('.log li')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.log li')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Clock In' })).toBeDisabled();
});

test('outside home and office: allowed, clearly labelled, and HR sees it as Outside', async ({ page, context, request }) => {
  const me = await createEmployee(request, 'Lina Marlina');
  await context.setGeolocation({ latitude: -7.2575, longitude: 112.7521, accuracy: 20 }); // Surabaya
  await signIn(page, me.email, me.password);
  await page.goto('/live-attendance');
  await expect(page.getByText('Outside your home and office')).toBeVisible();
  await expect(page.getByText(/km from your home\. You can still clock in/)).toBeVisible();
  await page.getByRole('button', { name: 'Clock In' }).click();
  await takeSelfie(page);
  await page.getByRole('dialog', { name: 'Clock In' }).getByRole('button', { name: 'Clock In' }).click();
  await expect(page.locator('.log li').first().getByText('Outside')).toBeVisible();

  const hr = await apiToken(request);
  const list = await (await request.get(`/api/attendance?search=${me.employeeCode}`, { headers: { authorization: `Bearer ${hr}` } })).json();
  expect(list.data[0]).toMatchObject({ workMode: 'OUTSIDE', clockInLocation: { mode: 'OUTSIDE', place: 'Home' } });
  expect(JSON.stringify(list)).not.toMatch(/atitude|ongitude/); // HR gets the result, never the coordinates
});

test('location blocked: clock-in is disabled and the fix is explained for this OS', async ({ browser, request }) => {
  const me = await createEmployee(request, 'Tono Wijaya');
  const context = await browser.newContext({ permissions: ['camera'] }); // no geolocation permission
  const page = await context.newPage();
  await signIn(page, me.email, me.password);
  await page.goto('/live-attendance');
  await expect(page.getByText('Location access is blocked')).toBeVisible();
  await expect(page.getByText('In the browser:')).toBeVisible();
  await expect(page.getByText(/^On (macOS|Windows|Linux|Android|iPhone\/iPad|ChromeOS|your device):$/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Clock In' })).toBeDisabled();
  await context.close();
});

test('phone camera: full screen, shutter in the thumb zone, portrait photo', async ({ page, request }) => {
  test.skip(!isMobile(page), 'phone layout only');
  const me = await createEmployee(request, 'Putri Ayu');
  await signIn(page, me.email, me.password);
  await page.goto('/live-attendance');
  await page.getByRole('button', { name: 'Clock In' }).click();
  const camera = page.getByRole('dialog', { name: 'Take your attendance photo' });
  await expect(camera).toBeVisible();
  const view = page.viewportSize()!;
  const cam = await camera.boundingBox();
  expect(cam).toMatchObject({ x: 0, y: 0, width: view.width, height: view.height }); // full screen
  const shutter = (await page.getByRole('button', { name: 'Take photo' }).boundingBox())!;
  expect(shutter.y + shutter.height / 2).toBeGreaterThan(view.height * 0.8); // bottom fifth: where the thumb rests
  expect(Math.abs(shutter.x + shutter.width / 2 - view.width / 2)).toBeLessThan(2); // centred
  expect(shutter.width).toBeGreaterThanOrEqual(64);
  await page.getByRole('button', { name: 'Take photo' }).click();
  const use = (await page.getByRole('button', { name: 'Use photo' }).boundingBox())!;
  expect(use.y).toBeGreaterThan(view.height * 0.8); // confirm sits in the same zone
  await page.getByRole('button', { name: 'Use photo' }).click();
  const size = await page.getByRole('img', { name: 'Your attendance photo' }).evaluate((img: HTMLImageElement) => ({ w: img.naturalWidth, h: img.naturalHeight }));
  expect(size.h / size.w).toBeCloseTo(4 / 3, 1); // 3:4 portrait
});
