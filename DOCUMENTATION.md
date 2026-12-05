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
- Live Attendance: a clock synced to the server (WIB), today's schedule (09:00-18:00), where you are (WFH, WFO or Outside), Clock In and Clock Out.
- Each clock-in and clock-out needs a selfie (or an uploaded photo if the camera is blocked) and the device location, and takes an optional note. On phones the camera is full screen with the shutter in the thumb zone.
- The server records the date and time, so changing the phone's clock cannot fake attendance. Clock-ins after 09:00 (Asia/Jakarta) are marked Late.
- My Attendance Log: past days with times, work hours, status, work location and photos; date presets.
- Help page: how to clock in, what the location labels mean, camera and location settings for every OS, what data is stored.

**HR admin (Aplikasi Monitoring Karyawan)**
- Dashboard: active employees, clocked in today, late, not clocked in, clocked out.
- Employee Directory: search and filter; add an employee (this also creates their login); edit details, home area, access, password, status. Deactivating asks first.
- Attendance Monitoring (view only): filter by date (with presets), name or ID, department, status and work location (WFH/WFO/Outside); open each selfie. Filters are remembered for the session; dashboard numbers open pre-filtered lists.

**Mobile and desktop.** On a desktop the app uses Talenta's web layout: sidebar with grouped menus, top bar with a profile menu. On a phone: page title on top, bottom tabs, dialogs as bottom sheets with the actions at the bottom, tables as cards, and a full-screen portrait camera. The look is a calm HRIS style (neutral surfaces, one blue accent, each OS's own font) rather than a template. It can be installed to the home screen (PWA).

| Phone | Desktop |
| --- | --- |
| ![Live attendance on a phone](docs/screenshots/mobile-live-attendance.png) | ![HR dashboard on a desktop](docs/screenshots/desktop-dashboard.png) |
| ![Full-screen camera on a phone](docs/screenshots/mobile-camera.png) | ![Attendance monitoring on a desktop](docs/screenshots/desktop-attendance.png) |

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
                                  │   ├──▶ employee-service ─────┼──────────▶ (also offices, home areas)
                                  │   └──▶ attendance-service ───┼──────────▶ dexa_attendance  attendances, attendance_photos,
                                  │                              │                             attendance_locations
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
| Photos | Stored in the attendance database | Object storage (S3, R2) | Containers keep no files, so redeploys lose nothing; one less service. Section 13 covers when to move them |
| Hosting | Vercel (web), Render (API), Neon (data) | Railway, Fly.io, a VPS | Free tiers, Git-based deploys, Singapore regions close to Jakarta |
| Location check | Browser Geolocation API + haversine on the server | Google Maps / geofencing SDKs, IP geolocation | No third party sees employees' positions; IP location is accurate only to a city |
| Tests | Jest, Vitest, Playwright, Node smoke test | Cypress | Playwright runs desktop and phone profiles with a fake camera and a fixed position |

## 5. Data and persistence

- All data lives in Neon PostgreSQL (Singapore), one database per service. Photos are stored in `attendance_photos`, so nothing is kept on the Render container's disk.
- Each service creates and updates its own tables with TypeORM migrations when it starts (`backend/apps/*/src/migrations`), including the demo data.
- Times are stored in UTC. The work day and the late rule use the company time zone (Asia/Jakarta).
- The database enforces the key rules even if the code had a bug: one attendance per employee per day (unique key), unique email and employee code, valid department (foreign key), allowed values for role, employment status and attendance status (check constraints).
- **Persistence was checked in production:** an employee clocked in on commit `55e83db`; after the next deploy (commit `0776b06`) the record and its photo were still there, read back through the API.

## 6. Work location: WFH or WFO

Every clock-in and clock-out sends the device position from the browser. The server compares it with the employee's **home** and the company's **offices** and tags the record.

| Label | Rule |
| --- | --- |
| **WFH** | distance to home − GPS accuracy ≤ home radius (default 100 m, HR can set 50-500 m) |
| **WFO** | distance to an office − GPS accuracy ≤ office radius (Dexa Group HQ, Bintaro: 150 m) |
| **Outside** | neither; allowed, but HR sees it with the distance to the nearest place |
| **Unverified** | the device reported an accuracy worse than ±200 m (laptops without Wi-Fi, IP-based fixes) |

- **Why these numbers:** phone GPS is typically within 10-50 m indoors, so 100 m covers a house and its street without reaching the next neighbourhood; ±200 m is the point where a fix can no longer tell a home from the street behind it. Subtracting the accuracy gives the benefit of the doubt only as far as the device itself is unsure. When home and an office both match, the one the position is most clearly inside wins.
- **Dummy configuration (demo):** the five demo employees have homes at neighbourhood centres around Jakarta (Pondok Indah, Bekasi Barat, Beji, Cipondoh, Bogor Tengah), and HR picks a home area from a list (or enters coordinates) when adding someone. These are public area centroids, not addresses. A real deployment would geocode the employee's address.
- **Before clocking in** Live Attendance shows "At home: Work From Home, 16 m from your home location (±15 m)" or the problem and how to fix it. Clock In stays disabled until there is a position.
- **Privacy:** clock-in positions are stored rounded to 4 decimals (about 11 m) and are **never returned by the API**; HR and the employee see the label and the distance. Home coordinates leave the employee service only for HR's edit form. (TypeScript caught one leak during development: `rows.map(view)` passed the array index as the "include home" flag.)
- **Limits:** a browser position can be faked with developer tools or spoofing apps; the selfie and HR review remain the safeguard. A native app with attestation would be needed to make spoofing hard.

## 7. Input rules

The same limits apply in the forms and in the API. They live in one file (`limits.ts`), copied to the backend and the web app; CI fails if the two copies differ. Each number comes from a standard or a real-world constraint, not a round guess.

| Field | Rule | Why this number | Form behaviour |
| --- | --- | --- | --- |
| Full name | 2-60 characters; letters, spaces, `.` `'` `-` | Permendagri No. 73/2022: names on Indonesian population documents are at most 60 characters including spaces. 2 keeps single-word names ("Sukarno") valid | Stops at 60; message on submit |
| Email | Valid; at most 254 characters, at most 64 before `@` | RFC 5321 §4.5.3.1 (path 256 octets incl. `<>`, local part 64) | Stops at 254 |
| Phone | Optional; 9-15 digits; starts with `0` or `+`; spaces and dashes allowed, at most 20 characters | ITU-T E.164: at most 15 digits with country code. The shortest Indonesian numbers are 9-digit landlines (a 4-digit area code such as 0xxx plus a 5-digit subscriber number); Jakarta landlines are 10 (021 + 7) and mobiles 10-13 | Phone keyboard; "Too short: 8 digits, at least 9" |
| Job position | 2-100 characters | Fits compound titles such as "Senior Manager, Regulatory Affairs & Pharmacovigilance" (52) with room | Stops at 100 |
| Password | 8-64 characters and at most 72 UTF-8 bytes | NIST SP 800-63B §5.1.1.2: at least 8, allow at least 64. bcrypt reads only the first 72 bytes, and an emoji takes 4 | Stops at 64; byte check explains emoji |
| Join date | 1969-01-01 to 90 days from today | Dexa Medica, the group's first company, was founded in 1969; offers are rarely signed more than 90 days before the start | Date picker limited to that range |
| Home location | Latitude −11.5 to 6.5, longitude 94.5 to 141.5; radius 50-500 m | Indonesia spans about 6.1° N-11.1° S and 94.9° E-141.1° E; radius from GPS accuracy (section 6) | Pick an area or enter coordinates |
| Attendance note | Optional, at most 255 characters | A short sentence; one database row stays small | Counter `n/255` |
| Search | At most 100 characters | Longer than any name, email or position worth searching | Stops at 100 |
| Photo | JPEG, PNG or WebP, at most 5 MB, checked by its first bytes | Resized in the browser to 1280 px (a few hundred KB), so 5 MB only guards against abuse | Resized before upload |
| Page size | At most 100 rows per request | Keeps each response small | - |

Unknown fields are rejected (`400`). Every limit is tested at min-1, min, max and max+1 (section 10).

## 8. Usability: Nielsen's 10 heuristics

Each screen was reviewed against the heuristics; what was found and what changed:

| # | Heuristic | In the app |
| --- | --- | --- |
| 1 | Visibility of system status | Live clock synced to the server; location status before clocking in; skeleton rows while loading; "Waking up the server" on cold starts; offline notice; toast says "Clocked in at 08:57 WIB · WFH" |
| 2 | Match between system and the real world | Talenta's words (Live Attendance, Clock In/Out, Employee Directory); times in WIB; WFH/WFO as HR teams say them; Indonesian names, areas and phone formats |
| 3 | User control and freedom | Cancel and Esc on every dialog (Esc closes only the top one); Retake photo; closing a form with unsaved changes asks "Discard changes?" while an untouched form just closes |
| 4 | Consistency and standards | One button order (Cancel, then the action), one confirm dialog, the same badges, date and time formats everywhere; platform conventions (Esc, Enter, `/` to search) |
| 5 | Error prevention | Inputs stop at their limits; buttons stay disabled until valid; date pickers cannot cross; location required; one clock-in per day; deactivation and early clock-out are confirmed with their consequence |
| 6 | Recognition rather than recall | Demo accounts and home areas to pick from; visible filters remembered for the session; dashboard numbers open pre-filtered lists; status text, not colour alone |
| 7 | Flexibility and efficiency of use | Date presets (Today, Yesterday, Last 7 days, This month, Last 30 days); `/` focuses search; Space takes the photo; installable app |
| 8 | Aesthetic and minimalist design | Calm HRIS style: neutral surfaces, one accent, 1 px borders, no decorative gradients or icon tiles; one summary strip instead of five cards |
| 9 | Help users recognize, diagnose and recover from errors | Field errors next to the field in plain words ("Too short: 8 digits, at least 9"); camera and location problems give the exact switch for the person's browser and OS; server errors say what to do next |
| 10 | Help and documentation | Help page (clocking in, location labels, OS settings for every device, stored data, install, shortcuts) linked from the sidebar, the profile menu and the location panel |

**Phone ergonomics.** On a phone the camera is full screen in 3:4 portrait with a face guide. The shutter (72 px) sits at the bottom centre where the thumb rests, with Upload and Switch camera (44 px, the Apple and Material minimum touch target) beside it; Retake and Use photo appear in the same place. Sheet dialogs put their buttons at the bottom too.

## 9. macOS, Windows and Linux

- **Running it:** Docker Desktop on macOS and Windows (or Colima on macOS), Docker Engine with the Compose plugin on Linux. Every command is the same on all three, because the helper scripts are Node (`npm run setup | smoke | wait-for-api | prod-check | load-test`), not Bash. `.gitattributes` pins LF line endings so a Windows checkout still builds the Linux containers.
- **CI:** besides Linux, the backend build and unit tests and the web unit tests and build run on macOS and Windows runners on every pull request.
- **The app:** uses each OS's own UI font (San Francisco on macOS and iOS, Segoe UI on Windows, Roboto on Android and ChromeOS, Ubuntu, Cantarell or Noto on Linux), so nothing is downloaded and text looks native. `scrollbar-gutter: stable` keeps Windows' and Linux's always-visible scrollbars from shifting the layout. Shortcuts use keys that are the same everywhere (`/`, Space, Esc, Enter).
- **Camera and location help** detects the OS and browser and names the exact setting: macOS (System Settings > Privacy & Security), Windows (Settings > Privacy & security, including "Let desktop apps access…"), Linux (GNOME Location Services; Flatpak/Snap permissions), ChromeOS, Android and iOS, plus the browser's site permission for Chrome, Edge, Firefox and Safari.

## 10. Testing

| Level | Tool | What it covers | Count |
| --- | --- | --- | --- |
| Unit (API) | Jest | Input limits at each boundary (incl. a 73-byte emoji password), location distance and classification, CORS allow-list, late rule, Jakarta work day, duplicate clock-in, fake images, no coordinates in responses | 35 tests |
| Unit (web) | Vitest | Form validation at each boundary, deployment headers | 48 tests |
| End to end (API) | `backend/scripts/smoke-test.mjs` | Sign-in, HR create/update/deactivate, input limits, location check (WFH, Outside, Unverified), clock in/out with photos and location, roles, no coordinates or stack details leaked, privacy headers | 54 checks |
| Browser | Playwright, desktop 1280x800 and Pixel 7 | Sign-in; clock in/out with a fake camera at a fixed position; Outside and blocked location; full-screen phone camera with the shutter in the thumb zone and a 3:4 photo; HR add/edit with limit messages; read-only monitoring; roles; unsaved-changes and deactivation confirms; presets, `/` and remembered filters; offline notice; help page; no sideways scrolling, clipped content or console errors | 20 tests x 2 screens |
| Production | `backend/scripts/prod-check.mjs` and the read-only Playwright tests | Runs after each deploy; changes no data | 10 checks |

CI (GitHub Actions) runs on every pull request: backend build and unit tests (Linux, macOS, Windows); web type check, build and unit tests (Linux, macOS, Windows); the smoke test on MySQL and on PostgreSQL; the browser tests; and the release image on PostgreSQL. `main` only accepts pull requests that pass all of them.

Run them locally:

```bash
cd backend && npm ci && npm test                      # API unit tests
cd ../web && npm ci && npm test                       # web unit tests
cd .. && docker compose up --build -d                 # whole stack on http://localhost:8080
node backend/scripts/wait-for-api.mjs http://localhost:8080/api
node backend/scripts/smoke-test.mjs http://localhost:8080/api
cd web && npx playwright install chromium && npx playwright test
```

## 11. Performance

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

**Web app** (Lighthouse on the Vercel deploy, sign-in page, v1.2):

| Device | Performance | Accessibility | Best practices | SEO | First paint | Largest paint | Blocking time | Layout shift |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Mobile (slow 4G, mid-range phone) | 100 | 100 | 100 | 63 | 1.2 s | 1.2 s | 0 ms | 0 |
| Desktop | 100 | 100 | 100 | 63 | 0.3 s | 0.3 s | 0 ms | 0 |

- Mobile first paint went from 2.1 s to 1.2 s when the web font was replaced by each OS's own font (nothing to download).
- SEO is 63 on purpose: the only failing audit is "page is blocked from indexing". An internal HR tool should not appear in search results (section 12). Before that change it scored 100.
- The first Lighthouse run (v1.1) scored 92 / 94 / 100 / 91 on mobile: a render-blocking font, grey text slightly below 4.5:1 contrast, and a missing robots.txt. All three were fixed.

- JavaScript bundle: about 236 KB (73 KB gzipped); CSS about 22 KB (5 KB gzipped). Hashed assets are cached for a year; the service worker keeps the app shell for fast reopening.
- Photos are resized to at most 1280 px before upload, so a 4-8 MB phone photo uploads as a few hundred KB.

## 12. Security and what is public

| Class | What | Who can see it |
| --- | --- | --- |
| **Public** | Source code, architecture, this document, the live URLs, the demo accounts (on purpose, for reviewers), the running commit in `/api/health` | Anyone |
| **Internal** | Employee directory, attendance lists, dashboard numbers | HR admins |
| **Personal** (UU PDP No. 27/2022) | Selfies, clock-in/out times and notes, phone number, home area name | The employee and HR |
| **Sensitive personal** | Positions: clock-in coordinates (rounded to ~11 m) and home coordinates | Clock-in coordinates: nobody in the app; home coordinates: HR's edit form only |
| **Secret** | Database password, JWT secret, Render API key | Render and GitHub settings; never in the repository |

- Passwords hashed with bcrypt (cost 10). Sign-in gives the same message for a wrong email or a wrong password.
- JWT (8 hours) signed by auth-service; the gateway checks it and the role on every request. HR-only routes return 403 to employees.
- Photos are served only to their owner and to HR, with the token; never as public URLs.
- Uploads are checked by their first bytes, limited to 5 MB and one file.
- The API does not advertise its stack (no `X-Powered-By`), sends `nosniff`, `no-referrer` and frame denial, and marks responses `Cache-Control: no-store` so personal data stays out of shared caches.
- `Permissions-Policy` allows the camera and location for this site only. (A wrong value, `geolocation=()`, once blocked location in production; a unit test now guards it.)
- The HR app is kept out of search engines (`robots.txt`, `noindex`, `X-Robots-Tag`). Lighthouse's SEO score drops because of this; that is intended.
- CORS only allows the Vercel domain and this project's preview deploys.
- HR cannot deactivate themselves or remove their own HR access. Deactivated employees cannot sign in.
- The web app loads nothing from third parties (no font CDN, no analytics), so no outside service learns who uses it.
- For a real deployment, build the web app with `VITE_SHOW_DEMO_ACCOUNTS=false` and remove the demo seed migrations.
- The repository history was scanned for tokens, database hosts, private emails and phone numbers: none. Commits use the GitHub noreply address.

## 13. Scalability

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

## 14. Deployment and workflow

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
- Releases are tagged (`v1.0.0`, `v1.1.0`, `v1.2.0`) with notes in `CHANGELOG.md`.
- Rapid merges cancel the older CI run on `main`, so only the newest commit is deployed. More detail: [CONTRIBUTING.md](CONTRIBUTING.md).

## 15. Run it locally

```bash
docker compose up --build          # MySQL + 4 services + web on http://localhost:8080
# same stack on PostgreSQL:
docker compose -f docker-compose.yml -f docker-compose.postgres.yml up --build
```

For development with hot reload, see the README.

## 16. Known limits

- Free hosting: the API sleeps after 15 idle minutes (first request up to a minute), and Render's free instance has 0.1 CPU, so production is slower than the local numbers.
- One fixed shift (09:00-18:00) for everyone; no leave, overtime or shift patterns.
- No face matching on the selfie, and a browser position can be faked; the photo and HR review are the safeguard (section 6).
- Offices are configured in the database (one demo office); there is no HR screen to edit them yet.
- The app shell works offline, but clocking in needs a connection; there is no offline queue.
