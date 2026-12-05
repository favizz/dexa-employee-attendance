# Changelog

## v1.0.0

First complete version of the Dexa Group fullstack skill test.

- **Employee WFH attendance:** sign in, clock in and out with a selfie (webcam, or upload as a fallback) on server time, and see your own attendance log.
- **HR monitoring:** dashboard with today's counts, employee directory (add, edit, deactivate; adding someone also creates their login), and view-only attendance monitoring with photos.
- **Backend:** NestJS gateway plus auth, employee and attendance microservices over TCP, one database per service with versioned migrations, on MySQL or PostgreSQL.
- **Delivery:** CI on every pull request (unit, build, end-to-end on both databases, release image) and continuous deployment to Render with Neon PostgreSQL.
