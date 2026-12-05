# Dexa HR: documentation

A work-from-home attendance system for the Dexa Group fullstack skill test, modelled on Mekari Talenta's Live Attendance. Employees clock in and out with a selfie; HR manages employee data and monitors attendance (view only). It works on phones and desktops.

## 1. Links and demo accounts

| What | Where |
| --- | --- |
| Web app (Vercel) | https://dexa-employee-attendance.vercel.app |
| API (Render) | https://dexa-employee-attendance.onrender.com/api/health |
| Code | https://github.com/favizz/dexa-employee-attendance |

Every demo account uses the password `Password123!`.

| Role | Email |
| --- | --- |
| HR admin | `hr@dexa.test` |
| Employee | `budi@dexa.test`, `sari@dexa.test`, `andi@dexa.test`, `dewi@dexa.test` |

The API runs on Render's free plan, which sleeps after 15 idle minutes. The first visit after that takes up to a minute; the app shows "Waking up the server" and retries on its own.

## 2. Features

**Employee (Aplikasi Absensi WFH Karyawan)**
- Sign in with company email and password.
- Live Attendance: a clock synced to the server, today's schedule (09:00-18:00), Clock In and Clock Out.
- Each clock-in and clock-out needs a selfie from the camera (or an uploaded photo if the camera is blocked) and takes an optional note.
- The server records the date and time, so changing the phone's clock cannot fake attendance. Clock-ins after 09:00 (Asia/Jakarta) are marked Late.
- My Attendance Log: past days with times, work hours, status and photos.

**HR admin (Aplikasi Monitoring Karyawan)**
- Dashboard: active employees, clocked in today, late, not clocked in, clocked out.
- Employee Directory: search and filter; add an employee (this also creates their login); edit details, change access, reset the password, deactivate.
- Attendance Monitoring (view only): filter by date range, name or ID, department and status; open each selfie.

**Mobile and desktop.** On a phone the app looks like Talenta's mobile app: blue top bar, bottom tab bar with Live Attendance as the big middle button, dialogs as bottom sheets, tables as cards. On a desktop it uses Talenta's web layout: white sidebar and top bar. It can be installed to the home screen (PWA).

| Phone | Desktop |
| --- | --- |
| ![Live attendance on a phone](docs/screenshots/mobile-live-attendance.png) | ![HR dashboard on a desktop](docs/screenshots/desktop-dashboard.png) |
| ![Employee directory on a phone](docs/screenshots/mobile-employees.png) | ![Attendance monitoring on a desktop](docs/screenshots/desktop-attendance.png) |

## 3. How it works

```
 Phone / desktop browser
        │  HTTPS, JWT bearer token
        ▼
 Vercel (static React app)        Render (one container)                         Neon PostgreSQL
                                  ┌──────────────────────────────┐
        ───── /api/* ───────────▶ │ gateway (HTTP)               │
                                  │   │ TCP                      │
                                  │   ├──▶ auth-service ─────────┼──────────▶ dexa_auth        users
                                  │   ├──▶ employee-service ─────┼──────────▶ dexa_employee    departments, employees
                                  │   └──▶ attendance-service ───┼──────────▶ dexa_attendance  attendances, attendance_photos
                                  └──────────────────────────────┘
```

- **Gateway:** the only public API. It checks input, verifies the JWT and the role, accepts photo uploads, and combines answers from the services.
- **Three microservices** (NestJS, TCP transport), each with its **own database**. No service reads another's tables; links between them are plain IDs.
- **Two services, one action:** adding an employee writes the profile (employee-service) and the login (auth-service). If the second write fails, the gateway removes the first (a compensating step).
- **Locally**, Docker Compose runs every service in its own container plus MySQL and nginx. On Render's free plan there is no private network, so the four services run as four processes in one container, still talking over TCP.

## 4. Technology choices

| Need | Chosen | Other options considered | Why |
| --- | --- | --- | --- |
| Backend | NestJS 11 (TypeScript) | Express, Fastify, Go, Rust (Axum) | Required by the brief; built-in microservice transports, DI and validation |
| Service-to-service | NestJS TCP transport | Redis, NATS, RabbitMQ, Kafka, gRPC | No extra infrastructure for 3 services; the message patterns would carry over to a broker |
| Database | MySQL 8.4 locally, PostgreSQL 17 (Neon) in the cloud | Oracle, SQL Server, MongoDB | The brief prefers MySQL/Oracle. Neon has a free managed tier; the same code runs on both (`DB_TYPE`), and CI tests both |
| ORM and schema | TypeORM with versioned migrations | Prisma, raw SQL | Supports MySQL, PostgreSQL and Oracle; migrations run when each service starts |
| Frontend | React 18 + Vite, plain CSS | Next.js, Angular, Tailwind, MUI | Required by the brief (React); a small app needs no server rendering; hand-written CSS to match Talenta |
| Photos | Stored in the attendance database | Object storage (S3, R2) | Containers keep no files, so redeploys lose nothing; one less service. Section 10 covers when to move them |
| Hosting | Vercel (web), Render (API), Neon (data) | Railway, Fly.io, a VPS | Free tiers, Git-based deploys, Singapore regions close to Jakarta |
| Tests | Jest, Vitest, Playwright, shell smoke test | Cypress | Playwright runs desktop and phone profiles with a fake camera |

## 5. Data and persistence

- All data lives in Neon PostgreSQL (Singapore), one database per service. Photos are stored in `attendance_photos`, so nothing is kept on the Render container's disk.
- Each service creates and updates its own tables with TypeORM migrations when it starts (`backend/apps/*/src/migrations`), including the demo data.
- Times are stored in UTC. The work day and the late rule use the company time zone (Asia/Jakarta).
- The database enforces the key rules even if the code had a bug: one attendance per employee per day (unique key), unique email and employee code, valid department (foreign key), allowed values for role, employment status and attendance status (check constraints).
- **Persistence was checked in production:** an employee clocked in on commit `55e83db`; after the next deploy (commit `0776b06`) the record and its photo were still there, read back through the API.

## 6. Input rules

The same limits apply in the forms and in the API. They live in one file (`limits.ts`), copied to the backend and the web app; CI fails if the two copies differ.

| Field | Rule | Form behaviour |
| --- | --- | --- |
| Full name | 2-120 characters; letters, spaces, `.` `'` `-` | Stops typing at 120; message on submit |
| Email | Valid address, at most 150 characters (64 before `@`) | Stops at 150 |
| Phone | Optional; 6-20 characters; digits, spaces, dashes, leading `+` | Phone keyboard on mobile; stops at 20 |
| Job position | 2-100 characters | Stops at 100 |
| Password | 8-72 characters (bcrypt reads at most 72 bytes) | Stops at 72 |
| Join date | 1990-01-01 to one year from today | Date picker limited to that range |
| Attendance note | Optional, at most 255 characters | Counter `n/255`, stops at 255 |
| Search | At most 100 characters | Stops at 100 |
| Photo | JPEG, PNG or WebP, at most 5 MB, checked by its content (not the file name) | Resized in the browser to at most 1280 px |
| Page size | At most 100 rows per request | - |

Unknown fields are rejected (`400`). Every limit is tested at min-1, min, max and max+1 (section 7).

## 7. Testing

| Level | Tool | What it covers | Count |
| --- | --- | --- | --- |
| Unit (API) | Jest | Input limits at each boundary, CORS allow-list, late rule, Jakarta work day, duplicate clock-in, fake images | 22 tests |
| Unit (web) | Vitest | Form validation at each boundary | 27 tests |
| End to end (API) | `backend/scripts/smoke-test.mjs` | Sign-in, HR create/update/deactivate, clock in/out with photos, roles, input limits | 37 checks |
| Browser | Playwright, desktop 1280x800 and Pixel 7 | Sign-in, clock in/out with a fake camera, HR add/edit with limit messages, read-only monitoring, roles, no sideways scrolling or clipped content, no console errors, PWA files | 12 tests x 2 screens |
| Production | `backend/scripts/prod-check.mjs` and the read-only Playwright tests | Runs after each deploy; changes no data | 10 checks, 14 browser runs |

CI (GitHub Actions) runs on every pull request: backend build and unit tests; web type check, build and unit tests; the smoke test on MySQL and on PostgreSQL; the browser tests; and the release image on PostgreSQL. `main` only accepts pull requests that pass all of them.

Run them locally:

```bash
cd backend && npm ci && npm test                      # API unit tests
cd ../web && npm ci && npm test                       # web unit tests
cd .. && docker compose up --build -d                 # whole stack on http://localhost:8080
node backend/scripts/wait-for-api.mjs http://localhost:8080/api
node backend/scripts/smoke-test.mjs http://localhost:8080/api
cd web && npx playwright install chromium && npx playwright test
```

## 8. Performance

**Load test** (`node backend/scripts/load-test.mjs <api> --concurrency N --requests M`):

Local Docker on a laptop, 20 concurrent:

| Endpoint | req/s | p50 | p95 |
| --- | --- | --- | --- |
| GET /health | 2143 | 6 ms | 25 ms |
| GET /attendance/today | 665 | 26 ms | 58 ms |
| GET /employees?search=a | 483 | 39 ms | 59 ms |
| GET /attendance (monitoring) | 446 | 43 ms | 62 ms |
| GET /dashboard/summary | 653 | 25 ms | 37 ms |
| POST /auth/login | 31.6 | 575 ms | 737 ms |

Production (Render free plan, 0.1 CPU, plus Neon), 5 concurrent:

| Endpoint | req/s | p50 | p95 |
| --- | --- | --- | --- |
| GET /health | 32.2 | 57 ms | 531 ms |
| GET /attendance/today | 30.3 | 139 ms | 348 ms |
| GET /employees?search=a | 22.8 | 197 ms | 400 ms |
| GET /attendance (monitoring) | 19.2 | 289 ms | 388 ms |
| GET /dashboard/summary | 19.0 | 232 ms | 689 ms |
| POST /auth/login | 2.1 | 2262 ms | 2861 ms |

Production is slower than the laptop because the free Render instance has 0.1 CPU and every query crosses to Neon. Sign-in, which is CPU-bound by design (bcrypt), is the slowest: about 2 per second on this instance (it was 1.5 per second before the native bcrypt change). A paid instance with 1 CPU would remove most of this gap.

**Sign-in fix.** The load test showed sign-in as the bottleneck: the pure-JavaScript bcrypt library hashed on the main thread, so one sign-in blocked every other request in the auth service. Switching to native bcrypt (same hash format, runs on a thread pool) raised sign-in throughput from 7.6 to 31.6 per second locally (p50 2.4 s to 0.58 s).

**Web app** (Lighthouse on the Vercel deploy, sign-in page):

| Device | Performance | Accessibility | Best practices | SEO | First paint | Largest paint | Blocking time | Layout shift |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Mobile (slow 4G, mid-range phone) | 96 | 100 | 100 | 100 | 2.1 s | 2.2 s | 0 ms | 0 |
| Desktop | 100 | 100 | 100 | 100 | 0.5 s | 0.5 s | 0 ms | 0 |

The first Lighthouse run scored 92 / 94 / 100 / 91 on mobile. It flagged a render-blocking font, grey text slightly below the 4.5:1 contrast ratio, and a missing robots.txt; all three were fixed.

- JavaScript bundle: 219 KB (69 KB gzipped); CSS 17 KB (4 KB gzipped). Hashed assets are cached for a year; the service worker keeps the app shell for fast reopening.
- Photos are resized to at most 1280 px before upload, so a 4-8 MB phone photo uploads as a few hundred KB.

## 9. Security

- Passwords hashed with bcrypt (cost 10). Sign-in gives the same message for a wrong email or a wrong password.
- JWT (8 hours) signed by auth-service; the gateway checks it and the role on every request. HR-only routes return 403 to employees.
- Photos are served only to their owner and to HR, with the token; never as public URLs.
- Uploads are checked by their first bytes, limited to 5 MB and one file.
- CORS only allows the Vercel domain and this project's preview deploys.
- HR cannot deactivate themselves or remove their own HR access. Deactivated employees cannot sign in.
- Secrets (database password, JWT secret, Render API key) are in Render and GitHub settings, never in the repository.

## 10. Scalability

**Today.** The services hold no state: no sessions (JWT) and no files (photos in the database). Any of them can run as several copies behind a load balancer. Database queries use indexes (work date, employee per day, name, department) and pages of at most 100 rows. The free plan is the limit: one container with 0.1 CPU and 512 MB, and a database compute of 0.25 CU that sleeps when idle.

**At 10x (a few thousand employees, morning clock-in peak):**
- Paid Render instances (no sleep, more CPU) and one container per service, scaled on its own; the attendance service takes the 08:00-09:00 peak.
- Neon autoscaling and its connection pooler (already used).
- Keep the frontend on Vercel's CDN; nothing to change.

**At 100x (tens of thousands of employees, several companies):**
- Move photos to object storage (S3 or R2) with signed URLs; keep only the key in the database. Rows stay small and photos are served from a CDN.
- Replace TCP with a message broker (NATS, RabbitMQ or Kafka) for retries and back-pressure, and publish events (employee created, clocked in) instead of calling services directly.
- Read replicas for monitoring and reports; partition `attendances` by month.
- Rate limiting at the gateway; cache the dashboard counts for a few seconds.
- Add a company ID to every table for multiple companies.

## 11. Deployment and workflow

```
 issue ─▶ branch ─▶ pull request ─▶ CI (all checks) ─▶ merge to main
                                    Vercel preview deploy
 main ─▶ CI ─▶ Deploy workflow ─▶ Render deploys that exact commit ─▶ /api/health shows it ─▶ production check
      └─▶ Vercel production deploy
```

- Every change starts as a GitHub issue and lands through a pull request; `main` is protected and requires every CI check.
- Render (API): deployed by the GitHub Actions "Deploy" workflow through the Render API, only after CI passes on `main`.
- Vercel (web): production deploy from `main`; a preview deploy for each pull request.
- Neon (data): migrations run when the services start, so a deploy also updates the schema.
- Releases are tagged (`v1.0.0`, `v1.1.0`) with notes in `CHANGELOG.md`. More detail: [CONTRIBUTING.md](CONTRIBUTING.md).

## 12. Run it locally

```bash
docker compose up --build          # MySQL + 4 services + web on http://localhost:8080
# same stack on PostgreSQL:
docker compose -f docker-compose.yml -f docker-compose.postgres.yml up --build
```

For development with hot reload, see the README.

## 13. Known limits

- Free hosting: the API sleeps after 15 idle minutes (first request up to a minute), and Render's free instance has 0.1 CPU, so production is slower than the local numbers.
- One fixed shift (09:00-18:00) for everyone; no leave, overtime or shift patterns.
- No location check (GPS) or face matching on the selfie; the photo is proof for HR to review.
- The app shell works offline, but clocking in needs a connection; there is no offline queue.
