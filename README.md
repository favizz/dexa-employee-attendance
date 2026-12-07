# Dexa Employee Attendance

My submission for the Dexa Group fullstack developer skill test. It is a WFH attendance system modelled on Mekari Talenta's Live Attendance, for phones and desktops:

- **Employee app (Aplikasi Absensi WFH Karyawan):** employees sign in, then clock in and out with a selfie as proof of working from home. The server records the date and time.
- **HR app (Aplikasi Monitoring Karyawan):** HR admins add and update employee master data, and view submitted attendance read-only, with photos.

**Stack:** NestJS 11 (TypeScript) microservices over TCP, MySQL 8.4 (PostgreSQL also supported), React 18 + Vite. Everything runs with Docker Compose.

## Try it in one minute

**Live demo:** https://dexa-employee-attendance.vercel.app (web on Vercel, API on Render, data on Neon)

| Role | Email | Password |
| --- | --- | --- |
| HR admin | `hr@dexa.test` | `Password123!` |
| Employee | `budi@dexa.test` (also `sari@`, `andi@`, `dewi@`) | `Password123!` |

- The free API sleeps when idle. The first visit after a quiet spell shows "Waking up the server" for up to a minute.
- The demo holds two working weeks of history (23 Nov to 4 Dec 2026) for all five accounts: mostly on time, a few late, a mix of WFH and WFO. Today starts empty, so you can clock in yourself. The demo selfies are plain avatars with each person's initials.
- As an employee: **Live Attendance** → allow camera and location → **Clock In**. As HR: **Attendance Monitoring** shows it at once, with the photo and WFH/WFO tag.

**Full documentation** (features, technology choices, input rules, tests, performance, scalability): [DOCUMENTATION.md](DOCUMENTATION.md).

[![CI](https://github.com/favizz/dexa-employee-attendance/actions/workflows/ci.yml/badge.svg)](https://github.com/favizz/dexa-employee-attendance/actions/workflows/ci.yml)
[![Deploy](https://github.com/favizz/dexa-employee-attendance/actions/workflows/deploy.yml/badge.svg)](https://github.com/favizz/dexa-employee-attendance/actions/workflows/deploy.yml)

| Phone: Live Attendance | Phone: camera | Desktop: HR attendance monitoring |
| --- | --- | --- |
| ![Live attendance on a phone, at home](docs/screenshots/mobile-live-attendance.png) | ![Full-screen camera with the shutter in the thumb zone](docs/screenshots/mobile-camera.png) | ![Attendance monitoring on a desktop](docs/screenshots/desktop-attendance.png) |

On a phone the app uses a Talenta-style mobile layout (bottom tabs, sheet dialogs, cards instead of tables, full-screen portrait camera with the shutter in the thumb zone) and can be installed to the home screen. On a desktop it uses Talenta's web layout (sidebar, top bar, profile menu). Each clock-in is tagged **WFH**, **WFO** or **Outside** from the device location.

## Run it

### With Docker (one command)

```bash
docker compose up --build
```

Open http://localhost:8080 and sign in with one of the demo accounts above (password `Password123!`).

On the first start MySQL creates one empty database per service (`db/mysql/init.sql`); each service then creates its tables and demo data with its migrations. To start over with clean data, run `docker compose down -v`.

The same stack on PostgreSQL:

```bash
docker compose -f docker-compose.yml -f docker-compose.postgres.yml up --build
```

### Local development (macOS, Windows, Linux)

Requirements: Node 20 or later, and Docker: **Docker Desktop** on macOS and Windows (or Colima on macOS), **Docker Engine** with the Compose plugin on Linux. Every command below is the same on all three; the scripts are Node, so no Bash is needed on Windows (PowerShell or Command Prompt both work).

```bash
docker compose up -d mysql                    # MySQL on localhost:3307 (empty databases; services create the tables)

cd backend
npm install
npm run setup                                 # creates .env from .env.example
npm run dev                                   # auth :4001, employee :4002, attendance :4003, gateway :3000

cd ../web
npm install
npm run dev                                   # http://localhost:5173 (proxies /api to :3000)
```

On Windows, clone with Git's default settings; `.gitattributes` keeps LF line endings so the Docker builds work. On Linux, run Docker without `sudo` by adding yourself to the `docker` group.

### Tests

```bash
cd backend
npm test                                      # unit tests: input limits, location rules, CORS, late rule, work day, clock-in and photo rules
npm run smoke                                 # end-to-end API checks against http://localhost:3000/api
npm run smoke -- http://localhost:8080/api    # same, through the Docker web container
npm run prod-check -- https://dexa-employee-attendance.onrender.com/api   # read-only check of production
npm run load-test -- http://localhost:3000/api   # latency percentiles and throughput

cd ../web
npm test                                      # unit tests for the form rules and display formats
npx playwright install chromium && npx playwright test   # browser tests on desktop and a phone profile
```

CI runs all of this on every pull request, with the end-to-end tests on both MySQL and PostgreSQL and the unit tests also on macOS and Windows (see [CONTRIBUTING.md](CONTRIBUTING.md)). Results are in [DOCUMENTATION.md](DOCUMENTATION.md#10-testing).

## How the brief is covered

| Objective in the brief | Where |
| --- | --- |
| Proper database structure | Versioned migrations per service (`backend/apps/*/src/migrations`): one database per service, with keys, foreign keys, unique constraints (one attendance per employee per day), check constraints and indexes |
| Connect to a database | TypeORM in every service (`libs/common/src/database.ts`), on MySQL (mysql2) or PostgreSQL (pg) with the same code |
| API with the microservices concept | An HTTP gateway and 3 services talking over NestJS TCP transport (diagram below) |
| CRUD through the API | Employees: create, read, update, deactivate. Attendance: create (clock in), update (clock out), read |
| Pages in a JavaScript framework | React: login, dashboard, live attendance, my attendance log, employee directory, attendance monitoring |
| Call the API from the frontend | `web/src/api.ts` (token, errors, 401 handling) |
| Custom components | `DataTable`, `Modal`, `CameraCapture`, `LiveClock`, `AuthImage`, `PhotoCell`, `Toast`, `Field`, `Badge`, `Avatar` |

## Architecture

```
 Browser (React)
     │  HTTPS /api  (JWT bearer)
     ▼
 ┌──────────────┐  TCP   ┌──────────────┐   dexa_auth        users
 │   gateway    │──────▶│ auth-service  │──────────────────▶ (bcrypt, roles)
 │  HTTP :3000  │        └──────────────┘
 │ validation,  │  TCP   ┌──────────────┐   dexa_employee    departments, employees,
 │ JWT, roles,  │──────▶│employee-svc   │──────────────────▶ offices
 │ uploads      │        └──────────────┘
 │              │  TCP   ┌──────────────┐   dexa_attendance  attendances,
 │              │──────▶│attendance-svc │──────────────────▶ attendance_photos,
 └──────────────┘        └──────────────┘                    attendance_locations
```

- **Gateway** (`backend/apps/gateway`) is the only HTTP entry point. It validates input (class-validator), checks the JWT and role, receives uploads, and composes answers from several services, for example attendance rows enriched with employee names.
- **Database per service:** each service owns its own MySQL schema and no service reads another service's tables. Cross-service references such as `employee_id` are plain IDs.
- **Message contracts** live in one place (`libs/common/src/patterns.ts`). Services throw `RpcException({ status, message })`, and the gateway turns that back into the matching HTTP error.
- **Schema as code:** each service runs its own TypeORM migrations when it starts, including the demo data. The migrations are written once for both MySQL and PostgreSQL.
- **Consistency without distributed transactions:** creating an employee touches two services, the profile (employee) and the login (auth). If creating the login fails, the gateway deletes the profile again, a compensating step. Updates are reverted the same way.

## API

All routes are under `/api` and need `Authorization: Bearer <token>`, except login and health.

| Method | Path | Who | What |
| --- | --- | --- | --- |
| POST | `/auth/login` | public | Returns a token, the user and the employee profile |
| GET | `/me` | signed in | Current user and profile |
| GET | `/attendance/today` | signed in | Today's schedule, server time and own record |
| POST | `/attendance/location-check` | signed in | `latitude`, `longitude`, `accuracy`: answers WFH, WFO or Outside and the distance, before clocking in |
| POST | `/attendance/clock-in` | signed in | multipart: `photo` (JPEG, PNG or WebP, 5 MB max), `latitude`, `longitude`, `accuracy` and an optional `note` |
| POST | `/attendance/clock-out` | signed in | Same fields as clock-in |
| GET | `/attendance/me?from&to` | signed in | Own history (last 30 days by default) |
| GET | `/attendance/:id/photo/:in\|out` | owner or HR | The photo itself |
| GET | `/employees?search&departmentId&status&page&limit` | HR | Employee directory |
| GET / POST / PATCH | `/employees`, `/employees/:id` | HR | Read, create (also creates the login) or update (profile, home area, access, status, password reset) |
| GET | `/departments` | HR | Department list |
| GET | `/attendance?from&to&search&departmentId&status&page&limit` | HR | All attendance, read only |
| GET | `/dashboard/summary` | HR | Today's counts |

## Decisions worth knowing

- **The server sets attendance time.** The client never sends a timestamp, so changing the device clock cannot fake attendance. The live clock on the page is synced to the server time.
- **Work days follow the company time zone** (`APP_TIMEZONE=Asia/Jakarta`), not the server's: a clock-in at 06:30 WIB counts on that WIB date. Times are stored in UTC.
- **Late rule:** a clock-in after `SHIFT_START` (09:00) is marked late. Shift times come from environment settings.
- **WFH or WFO from the location:** each clock-in and clock-out is compared with the employee's home area and the offices, and tagged WFH, WFO, Outside or Unverified. Coordinates are stored rounded and never returned by the API; only the tag and the distance are.
- **One record per employee per day.** A unique key enforces it, even when two clock-ins race. Clock-out uses a conditional update for the same reason.
- **Photos are private and stored in the database.** They are checked by their file content, not only by the declared type, and saved by the attendance service in the same transaction as the clock-in or clock-out, so a record never lacks its photo and containers keep no state. Only the owner or HR can view them; the frontend loads them with the token (`AuthImage`).
- **HR cannot lock themselves out:** an HR admin cannot deactivate themselves or remove their own HR access. Deactivated employees cannot sign in, and their attendance history is kept.
- **Database choice:** the brief prefers Oracle or MySQL. MySQL is the default and runs anywhere with one Docker image. The live demo runs on PostgreSQL (Neon) because it has a free managed tier; `DB_TYPE` switches engines with no code changes, and CI tests both. TypeORM also supports Oracle, so adding it would mostly mean another driver and the column types in `columnTypes()`.

## Deployment

```
 PR ──▶ CI (build, unit, E2E on MySQL + PostgreSQL, browser tests, release image) + Vercel preview ──▶ merge to main
                                                                                                         │
 main ──▶ CI again ──▶ Deploy workflow ──▶ Render API: deploy this exact commit
                   │                 └──▶ wait for /api/health to report that commit ──▶ read-only production check
                   └──▶ Vercel production deploy of the web app
```

- **Web:** Vercel, from `web/` (`web/vercel.json`), with `VITE_API_URL` pointing at the API. Each pull request gets a preview deploy.
- **API:** one Render web service (free tier, Singapore) built from `deploy/Dockerfile` and described in `render.yaml`. Free instances have no private network, so the four services run as separate processes in one container (`deploy/run-all.mjs`), still talking over TCP. CORS allows only the Vercel domains. With Docker Compose, or on a paid plan, each service runs in its own container.
- **Database:** Neon PostgreSQL in Singapore, one database per service (`dexa_auth`, `dexa_employee`, `dexa_attendance`). Migrations run on deploy.
- **Data stays:** everything, photos included, is in Neon, so redeploys lose nothing (checked in production: a clock-in survived a redeploy).
- **Secrets:** the database password and JWT secret live in Render's environment settings; the Render API key is a GitHub Actions secret. Nothing secret is in the repository.

## Project layout

```
backend/                NestJS monorepo
  apps/gateway          HTTP API, guards, DTO validation, uploads
  apps/auth             users, bcrypt, JWT
  apps/employee         departments, employees
  apps/attendance       clock in/out, photos, summaries
  libs/common           message patterns, roles, RPC + DB + time helpers
  scripts/              smoke test, readiness wait, read-only production check
backend/apps/*/src/migrations   schema + demo data, per service
web/                    React + Vite frontend (served by nginx in Docker)
  e2e/                  Playwright browser tests
db/mysql, db/postgres   create the empty databases for Docker
deploy/                 single-container release image for Render
.github/workflows       CI and continuous deployment
docker-compose.yml      (+ docker-compose.postgres.yml)
```
