# Northstar Attendance

A location-based attendance platform built with React, Express, and MySQL/TiDB. Administrators configure office geofences, manage employee accounts, review attendance, correct entries with an audit reason, and export reports. Employees check in and out from their assigned office and view their attendance history.

## What GPS does here

The browser requests a fresh location only after an employee presses **Check in** or **Check out**. The API validates coordinate ranges, reported accuracy, distance to the assigned office (Haversine calculation), account status, and attendance state before writing to the database. Coordinates, accuracy, distance, and the radius used for validation are retained with the attendance entry. The platform does not continuously track employees. Browser/device GPS can be spoofed; this implementation does not claim spoof-proof verification.

## Roles and features

- **Administrator:** overview, employee accounts and passwords, office locations and geofence radius, attendance filters, audited time corrections, CSV exports.
- **Employee:** own dashboard, location-based check-in/out, monthly summary, and personal attendance history.
- No public registration. Administrators create employee accounts and share each employee's login privately.
- One attendance entry per employee per local work date. An open overnight shift can be checked out the next day; another check-in is blocked until it is closed.
- Times are stored as UTC and displayed using `APP_TIME_ZONE` (default `Asia/Kolkata`).

## Technology

- React 18, Vite, React Router, Axios, Leaflet/OpenStreetMap
- Node.js 20+, Express 4, mysql2, MySQL 8+ or TiDB MySQL-compatible service
- bcrypt password hashes, revocable HttpOnly sessions, CSRF tokens, Zod validation, role-based API authorization
- Netlify site plus Netlify Function for the API; hosted MySQL-compatible database (TiDB Cloud in the current setup)

## Local development

Use PowerShell from the project root. For a **new empty database**, first apply `backend/database/schema.sql`. For the **existing Northstar CRUD database**, do not run the fresh schema: configure the existing DB connection and apply the additive migration in the next section.

```powershell
Copy-Item .env.example backend/.env
notepad backend/.env
cd backend
npm ci
npm run seed:admin
npm run dev
```

In another PowerShell window:

```powershell
cd frontend
npm ci
npm run dev
```

Open the local Vite URL (usually `http://localhost:5173`). The frontend proxies `/api` to the backend at port 4000. `seed:admin` creates an administrator once; if the email already exists it deliberately makes no changes. Never commit or share `.env`.

## Existing database migration

Back up the hosted database first. Set the TiDB connection values in `backend/.env`, then from the project root run:

```powershell
cd backend
npm ci
npm run migrate
```

Migration `002_attendance_platform` adds office, employee profile/role, attendance, and audit tables while preserving the existing user IDs and password hashes. Existing accounts are assigned the administrator role so the current admin login continues to work. Existing `records` remain in the database but are no longer used by the attendance UI. The migration is additive and recorded in `schema_migrations`; do not run it against an unrelated database.

## Configuration

Copy `.env.example` to `backend/.env` for local development. Never put a password in source control.

| Variable | Purpose |
|---|---|
| `NODE_ENV` | `development` locally; Netlify sets `production` |
| `PORT` | Local API port, usually `4000` |
| `FRONTEND_ORIGIN` | Exact frontend origin allowed for cookies/CORS; local `http://localhost:5173`, production your Netlify site URL |
| `SESSION_TTL_HOURS` | Login session duration; default 12 |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL/TiDB connection details |
| `DB_SSL` | Set `true` when the database requires TLS (TiDB Cloud requires TLS) |
| `DB_CONNECTION_LIMIT` | Connections per API instance; default 3 for serverless use |
| `APP_TIME_ZONE` | Server business date/time zone; keep `Asia/Kolkata` to match the current UI |
| `GPS_MAX_ACCURACY_METERS` | Maximum accepted reported GPS accuracy; default 100 m |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Temporary values for one-time `npm run seed:admin`; password must be at least 12 characters |
| `VITE_API_URL` | Leave blank when frontend and function share the Netlify origin |

## Deploy to the current Netlify site

The `netlify.toml` builds the frontend, bundles `backend/netlify/functions/api.mjs`, and forwards `/api/*` to the function. Netlify does not provide the database; keep TiDB as the hosted database.

1. Back up the TiDB database.
2. Run the existing-database migration above using the TiDB host, port, user, generated password, database name, and TLS setting. Existing accounts become administrators; verify the current admin email still signs in.
3. In Netlify site environment variables, set `NODE_ENV=production`, `FRONTEND_ORIGIN=https://<your-site>.netlify.app`, `SESSION_TTL_HOURS=12`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`, and optionally `APP_TIME_ZONE=Asia/Kolkata` and `GPS_MAX_ACCURACY_METERS=100`. Leave `VITE_API_URL` empty.
4. Push these project files to the connected GitHub repository or trigger a new Netlify deploy after the migration is complete.
5. Check `https://<your-site>.netlify.app/api/health`, sign in with the existing administrator account, configure an office, then create an employee account and assign that office.

The production database migration must finish before deploying this API version because the new endpoints require the new tables and columns. Do not place `ADMIN_PASSWORD` in Netlify. Deploying code and migrating the DB are separate steps.

## API overview

- `GET /api/health`
- `GET /api/auth/csrf`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- Administrator: `/api/employees`, `/api/offices`, `/api/admin/attendance`, `/api/reports/{daily,monthly,employee,export.csv}`
- Employee: `GET /api/attendance/today`, `GET /api/attendance/my`, `POST /api/attendance/check-in`, `POST /api/attendance/check-out`

All non-authenticated attendance and administration routes require a valid session and role. Mutating requests require the allowed Origin and CSRF token. Employee history is scoped to the signed-in employee on the server.

## Checks

```powershell
cd backend
npm test
cd ..\frontend
npm test
npm run build
```

Automated tests cover API health, protected routes, CSRF rejection, unknown routes, and the login form. Live DB workflows (migration, geofence check-in/out, and CSV export) require the configured TiDB instance and must be verified after migration/deployment.

## Sharing access

Share the Netlify URL and create one employee login per person through **Employees → Add employee**. Give that person their email and temporary password privately. Each employee can see only their own attendance; administrators can view and manage the whole workspace. Password resets are performed by an administrator.
