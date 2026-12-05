import { defineConfig, devices } from '@playwright/test';

// Browser tests against a running stack (Docker Compose: http://localhost:8080, or set E2E_BASE_URL).
// Chrome's fake camera stands in for the webcam, so the selfie flow runs for real.
const fakeCamera = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'];

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4, // every test creates accounts (bcrypt); more workers just queue on the API
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:8080',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    permissions: ['camera', 'geolocation'],
    // Every test stands at the demo home of the employees it creates (Bekasi Barat), so clock-ins are WFH.
    geolocation: { latitude: -6.2341, longitude: 106.9901, accuracy: 15 },
    launchOptions: { args: fakeCamera },
    // PW_CHANNEL=chromium runs the full Chromium build instead of the headless shell (handy offline).
    ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
