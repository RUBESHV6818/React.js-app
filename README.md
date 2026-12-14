# Northstar Records

A full-stack React, Express, and MySQL CRUD workspace. It includes administrator sign-in, a responsive dashboard, searchable and filterable records, summaries, pagination, and create/edit/delete actions.

## Stack

- React 18, Vite, React Router, Axios, Lucide icons
- Node.js 20+, Express 4, mysql2 connection pool, MySQL 8+
- bcryptjs password hashing, revocable server-side sessions in an HttpOnly cookie, CSRF double-submit token, and Zod validation

## Local setup

1. Install Node.js 20+ and MySQL 8+. Run the SQL in `backend/database/schema.sql` to create the `crud_management` database and tables.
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
| `FRONTEND_ORIGIN` | Exact allowed web origin |
| `SESSION_TTL_HOURS` | Session expiry in hours (default 12) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection pool settings |
| `DB_SSL` | Set `true` if the database provider requires TLS |
| `DB_CONNECTION_LIMIT` | Connections per serverless function instance (default 3) |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Temporary inputs for the one-time seed command |
| `VITE_API_URL` | Optional API root; leave blank for local proxy and same-origin Netlify proxy |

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

The current tests cover API health, unauthenticated API protection, CSRF rejection, unknown API routes, and login form behavior. Full authentication and CRUD integration tests require a separate isolated MySQL test database.

## Deploy on Netlify

Netlify serves the React site and runs the Express API through a serverless function. The API function uses a hosted MySQL database; Netlify does not provide this project's MySQL database. `netlify.toml` builds both packages, routes `/api/*` to the function, and serves React for other paths.

1. Create a hosted MySQL database and apply `backend/database/schema.sql` to it.
2. In Netlify site settings, set `NODE_ENV=production`, `FRONTEND_ORIGIN` to the exact Netlify site URL, `SESSION_TTL_HOURS=12`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and `DB_SSL=true` if the provider requires TLS.
3. Deploy the GitHub repository to Netlify. The build settings are defined in `netlify.toml`.
4. From a trusted computer with database access, configure the database values in `backend/.env`, add `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` (at least 12 characters), then run `npm run seed:admin` from `backend` once. Do not put the seed password in Netlify or commit `.env`.
5. Visit `/api/health` on the Netlify site, then sign in and check the records page.

Keep `VITE_API_URL` unset so requests and session cookies stay on the Netlify site origin. Netlify Functions may cold start, and database connection limits depend on the chosen database provider.

No live deployment has been performed or verified.

## Share access

There is no public sign-up page. Create a separate account in the hosted database for each person by setting `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD`, then run `npm run seed:admin` once per email. Existing accounts aren’t overwritten. Share the app URL and credentials privately, never the `.env` file or database credentials. All accounts have full access to the same records; there are no roles or per-user permissions.

## Limitations

This starter has no user-management UI, roles, audit history, account recovery, email verification, migration framework, automated backups, or monitoring. It has not had a formal security audit.
