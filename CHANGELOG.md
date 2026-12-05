# Changelog

## v1.1.0

- **Talenta-style mobile app:** bottom tab bar with Live Attendance in the middle, sheet dialogs, cards instead of tables; installable to the home screen (PWA).
- **Vercel + Render + Neon:** the web app is on Vercel, the API on Render, all data (photos too) on Neon. A sleeping API shows "Waking up the server" and retries; photos are resized in the browser before upload.
- **Input limits:** one table of limits shared by the forms and the API, tested at every boundary.
- **Browser tests:** Playwright on desktop and a phone profile in CI, checking flows, layout and console errors.
- **Performance:** load-test script; native bcrypt makes sign-in about 4x faster; Lighthouse 96-100 on mobile and 100 on desktop.
- **Documentation:** DOCUMENTATION.md.

## v1.0.0

First complete version of the Dexa Group fullstack skill test.

- **Employee WFH attendance:** sign in, clock in and out with a selfie (webcam, or upload as a fallback) on server time, and see your own attendance log.
- **HR monitoring:** dashboard with today's counts, employee directory (add, edit, deactivate; adding someone also creates their login), and view-only attendance monitoring with photos.
- **Backend:** NestJS gateway plus auth, employee and attendance microservices over TCP, one database per service with versioned migrations, on MySQL or PostgreSQL.
- **Delivery:** CI on every pull request (unit, build, end-to-end on both databases, release image) and continuous deployment to Render with Neon PostgreSQL.
