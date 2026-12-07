# Changelog

## v1.2.1

- **Fixes:** the dashboard greeting said "Good evening" from 15:00 (now from 18:00); "1 days recorded" and "1 employees"; shift times written one way everywhere (09:00–18:00); an open day reads "In 19:16, not clocked out".
- **Design audit:** checked every page on desktop and phone with the Impeccable detector (8 findings, now 0): no accent stripes on rounded cards, no cards inside cards, green badges pass WCAG AA contrast, a clearer type scale on phones.
- **Live demo data:** test records replaced with two working weeks of history for all demo accounts.
- **README:** a one-minute start for reviewers, current screenshots, the location endpoint and tables.

## v1.2.0

- **WFH or WFO from the location:** every clock-in and clock-out is checked against the employee's home (dummy demo areas) and the offices: WFH, WFO, Outside or Unverified. Coordinates are stored rounded and never returned by the API.
- **Input limits from standards:** name 60 (Permendagri 73/2022), email 254 (RFC 5321), phone 9-15 digits (E.164), password 8-64 characters and 72 bytes (NIST, bcrypt), join date 1969 to +90 days.
- **Phone camera:** full-screen 3:4 portrait camera, shutter in the thumb zone, Retake / Use photo in the same place.
- **Redesign:** calm HRIS style instead of template styling; each OS's own font; profile menu; dashboard numbers link to filtered lists.
- **Usability:** reviewed against Nielsen's 10 heuristics: confirms for deactivation, unsaved changes and early clock-out; date presets; remembered filters; `/` to search; offline notice; help page.
- **macOS, Windows, Linux:** Node scripts instead of Bash, LF line endings pinned, CI on macOS and Windows, OS-specific camera and location help.
- **Public vs private:** data classification, no stack details in headers, no caching of personal data, HR app kept out of search engines.
- **Fix:** location was blocked on the Vercel deploy by a Permissions-Policy header.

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
