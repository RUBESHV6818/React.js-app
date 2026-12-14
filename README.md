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

## Deploy

The deployment uses Netlify for the React site, Render for the Express API, and MySQL HeatWave on OCI. Netlify’s `netlify.toml` builds from `frontend`, proxies `/api/*` to Render, and sends other paths to the React entry page. After the Render service is created, replace `YOUR-RENDER-SERVICE` in `netlify.toml` with its actual `onrender.com` hostname. Keep `VITE_API_URL` unset so browser requests stay on the Netlify origin and the session cookie remains first-party.

1. Create an OCI MySQL HeatWave Always Free database and apply `backend/database/schema.sql`. Use the database endpoint, user, and password when creating the Render service; enable TLS.
2. Deploy the API using `render.yaml` and set `FRONTEND_ORIGIN` to the final Netlify HTTPS URL. Add `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and `DB_SSL=true` in the Render service settings. The service health endpoint is `/api/health`.
3. Replace the placeholder Render hostname in `netlify.toml`, push the change to GitHub, then create a Netlify site from the repository. The base directory, build command, and publish directory are already configured in `netlify.toml`.
4. Set the Netlify site URL as Render’s exact `FRONTEND_ORIGIN`, redeploy, then check the login, CRUD, and logout flows.
5. Seed the first login from a trusted machine connected to the hosted database by setting `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`, then run `npm run seed:admin` in `backend`. Don’t store the seed password as a permanent Render variable.

Netlify’s Free plan is $0 with a 300-credit monthly hard limit; sites pause after exceeding the limit. Render Free services sleep after 15 minutes idle and can take about a minute to wake. OCI currently lists Always Free MySQL HeatWave with 50 GB database and 50 GB backup storage, subject to account/region availability and quotas. These tiers suit demos, not availability-critical use. Check current constraints: [Netlify Free plan](https://www.netlify.com/pricing/), [Netlify proxy rewrites](https://docs.netlify.com/manage/routing/redirects/redirect-options/), [Render free services](https://render.com/docs/free), [Oracle MySQL Free](https://www.oracle.com/mysql/free/).

No live deployment has been performed or verified.

## Share access

There is no public sign-up page. Create a separate account in the hosted database for each person by setting `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD`, then run `npm run seed:admin` once per email. Existing accounts aren’t overwritten. Share the app URL and credentials privately, never the `.env` file or database credentials. All accounts have full access to the same records; there are no roles or per-user permissions.

## Limitations

This starter has no user-management UI, roles, audit history, account recovery, email verification, migration framework, automated backups, or monitoring. It has not had a formal security audit.

