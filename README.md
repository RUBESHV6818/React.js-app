# Northstar Records

A full-stack React, Express, and MySQL CRUD workspace. It includes administrator sign-in, a responsive dashboard, searchable and filterable records, summaries, pagination, and create/edit/delete actions.

## Stack

- React 18, Vite, React Router, Axios, Lucide icons
- Node.js 20+, Express 4, mysql2 connection pool, MySQL 8+
- bcryptjs password hashing, revocable server-side sessions in an HttpOnly cookie, CSRF double-submit token, and Zod validation

## Local setup

1. Install Node.js 20+ and MySQL 8+. Run `mysql -u root -p < backend/database/schema.sql` to create the `crud_management` database and tables.
2. Copy `.env.example` to `backend/.env`. Fill in the MySQL connection values and choose `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` of at least 12 characters.
3. From `backend`, run `npm ci`, then `npm run seed:admin` once.
4. Start the API with `npm run dev` from `backend`.
5. In another terminal, run `npm ci` and `npm run dev` from `frontend`. Open the local URL Vite prints. Vite proxies `/api` to `localhost:4000`.

There is no public registration endpoint. The seed script won’t change an existing account when you edit `.env`. Keep `.env` private.

## Environment variables

| Variable | Purpose |
|---|---|
| `NODE_ENV` | `development` locally; set to `production` for hosting |
| `PORT` | Express listening port (default 4000) |
| `FRONTEND_ORIGIN` | Exact allowed origin(s), comma-separated if needed |
| `SESSION_TTL_HOURS` | Session expiry in hours (default 12) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection pool settings |
| `DB_SSL` | Set `true` if the database provider requires TLS |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Temporary inputs for the one-time seed command |
| `VITE_API_URL` | Optional API root; leave blank for the local proxy or same-origin deployment |

## API

Success responses use `{data: ...}`. Errors use `{error:{code,message,...}}`.

- `GET /api/health`
- `GET /api/auth/csrf`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/records?page=1&limit=10&search=&category=&status=`
- `GET /api/records/summary`, `GET /api/records/:id`, `POST /api/records`, `PUT /api/records/:id`, `DELETE /api/records/:id`

Record routes require a valid session. Mutating requests require an exact allowed Origin and CSRF token. Queries are parameterized.

## Tests

- Backend: `cd backend && npm test`
- Frontend: `cd frontend && npm test`
- Production build: `cd frontend && npm run build`

The current automated tests cover API health, unauthenticated API protection, CSRF rejection, unknown API routes, and login form behavior. Full authentication and CRUD integration tests require a separate isolated MySQL test database.

## Deployment

The included `render.yaml` runs the API and built React frontend on the same Render origin. Create a MySQL database with Oracle Cloud Infrastructure MySQL HeatWave Always Free, then apply `backend/database/schema.sql`. Configure `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`, `FRONTEND_ORIGIN` (the exact Render HTTPS URL), `NODE_ENV=production`, and `SESSION_TTL_HOURS` in Render. Use a trusted local terminal with the hosted database settings to run `npm run seed:admin`; don’t leave the admin password in the hosted service environment.

Render Free web services sleep after 15 minutes without traffic and can take about a minute to wake. They are suitable for demos, not availability-critical use. OCI currently lists an Always Free MySQL HeatWave option with 50 GB database storage and 50 GB backup storage, subject to account, region, and quota availability. Check current limits before provisioning: [Render free services](https://render.com/docs/free), [Oracle MySQL Free](https://www.oracle.com/mysql/free/).

No live deployment has been performed or verified.

## Sharing access

There is no public sign-up page. To give someone access, seed a separate account in the hosted database by setting `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` in the trusted backend environment and running `npm run seed:admin` once for that email. The seed command won’t overwrite an existing account. Share the app URL and login details through a private channel, never the `.env` file or database credentials. All accounts currently have the same access and share the same records; there are no roles or per-user record permissions.

## Limitations

This starter has no user-management UI, roles, audit history, account recovery, email verification, migration framework, automated backups, or monitoring. It has not had a formal security audit. Configure provider TLS, rotate secrets, arrange backups, and use monitored hosting before storing operational data.

