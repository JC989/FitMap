# FitMap Authentication and Authorization

## Overview
FitMap uses Express sessions backed by PostgreSQL in the running application. The React client sends credentials with API requests and restores the current user through `/api/auth/me`. The backend, not the frontend, is the authority for permissions.

## Local setup
Use Node.js 24 (tested with 24.13.0). From the repository root, install dependencies with `cd server && npm ci` and, in a separate terminal, `cd client && npm ci`.

Configure `server/.env` privately using values supplied by the database team:

| Variable | Purpose |
|---|---|
| DB_USER | PostgreSQL username |
| DB_PASSWORD | PostgreSQL password |
| DB_HOST | PostgreSQL host |
| DB_PORT | PostgreSQL port |
| DB_DATABASE | PostgreSQL database |
| SESSION_SECRET | High-entropy private session signing secret |
| CLIENT_ORIGIN | Allowed browser origin; defaults to http://localhost:5173 |
| PORT | API port; defaults to 3000 |
| GEMINI_API_KEY | Required for live chatbot requests |
| NODE_ENV | Set to production for secure cookies over HTTPS |

Generate a private session secret locally with `openssl rand -hex 32`. Do not commit or share the output publicly. The database must support the session table used by connect-pg-simple; automatic table creation requires appropriate privileges.

Run `npm run dev` from `server` and `npm run dev` from `client` in separate terminals. Open http://localhost:5173. The development proxy forwards `/api` to port 3000. `npm start` in the server runs Node without nodemon. The optional client variable `VITE_API_BASE_URL` overrides the default `/api` base and must include the API prefix. Never put secrets in VITE variables.

## Authentication endpoints

| Method | Path | Access | Success |
|---|---|---|---|
| POST | /api/auth/register | Public | 201, user object |
| POST | /api/auth/login | Public | 200, user object and session cookie |
| GET | /api/auth/me | Authenticated | 200, current user object |
| POST | /api/auth/logout | Authenticated | 204, session destroyed |

Registration accepts `username`, `email`, and `password`; all public registrations create visitor accounts. Login accepts `email` and `password`. Registration does not itself log in the user; the frontend subsequently calls login. Registration passwords require at least 12 characters and at most 72 UTF-8 bytes. Password hashes are never returned by these endpoints. Login and registration share a limit of 10 requests per IP per 15 minutes in the current process.

## Role and ownership policy

The following describes the implemented backend policy, not a separate product specification. Team approval is needed for any unresolved business rules.

| Resource | Read access | Write access |
|---|---|---|
| Gyms and equipment inventory | Public | Municipal admin, assigned municipality only |
| Equipment types | Public | Developer |
| Municipal entities | Public; repair queue restricted to assigned municipal admin or developer | Developer |
| Reviews | Public | Authenticated user, own review only |
| Maintenance requests | Developer globally; municipal admin within assigned municipality; other users own reports | Authenticated reporting; municipal admin management within assigned municipality |
| Trainer bookings | Authenticated booking participants | Trainer creates; assigned trainer completes; either participant cancels; deletion denied |
| Promotions | Public | Business, own promotions only |
| User accounts | Developer lists users; individual account access is self-only | Self-only profile changes/deletion; protected role and password fields cannot be changed via profile API |
| Financial and plan reports | Developer | Not applicable |
| Equipment demand and gym export reports | Developer globally; municipal admin within assigned municipality | Not applicable |
| Chat | Public, rate limited | No database write tools |

Supported roles: `visitor`, `municipal_admin`, `developer`, `trainer`, `business`. Privileged accounts must be provisioned through a trusted process coordinated with the database team. Developer access is not a universal override for resource ownership.

## Security controls

- bcrypt password hashing (12 rounds), parameterized SQL and input validation.
- Session regeneration on login and destruction on logout; current account role is retrieved from the database for protected requests.
- `fitmap.sid` cookie: HttpOnly, SameSite=Lax, 24-hour maximum age, Secure in production.
- Origin checks for browser state-changing requests, JSON body requirements and a 100 KB JSON body limit. These are not a complete token-based CSRF system.
- Security response headers, no-store API responses, generic client-facing errors and rate limits.
- Chat input and tool execution limits, read-only tool allowlist and report CSV formula mitigation.

Typical responses: 400 invalid input, 401 authentication required or invalid login, 403 forbidden, 404 missing or out-of-scope resource, 409 conflict, 413 oversized body, 415 unsupported content type, 429 rate limit, 500 internal error.

## Testing

From `server`, run `npm test` or `node --test tests/integration.test.js`. The last verified baseline is 211 passing tests (173 unit/controller tests and 38 HTTP integration tests). HTTP integration tests use mocked database operations and an in-memory session store, not the live PostgreSQL database. Do not run the database reset script for authentication testing.

From `client`, run `npm run build`. Coordinate browser testing with the frontend and database teams using privately supplied dedicated test accounts:

- Visitor: login, refresh, logout, and denial of municipal/admin portals.
- Municipal admin: assigned municipality dashboard, locked municipality selection, denial of other municipalities and developer-only reports.
- Developer: admin portal, municipal selection and authorized global reports.
- Verify session persistence with the actual PostgreSQL store and logout invalidation. Avoid business-data mutations without team approval.

## Remaining work and deployment considerations

- Review and maintenance submission/action components remain in frontend preview mode until coordinated integration.
- Live authenticated browser and PostgreSQL session verification remain pending unless separately confirmed by the team.
- PostgreSQL currently disables server certificate verification; coordinate trusted CA configuration with the database team.
- Public Tableau data requires an independent privacy review; hiding its frontend embed does not restrict the public URL.
- Configure HTTPS, trusted reverse proxy settings where applicable, compatible cookie origins and production API routing before deployment. In-memory rate limits are per process; consider a shared store for multiple instances.
- Review client-supplied chatbot history, query bounds and live AI behavior. Current limits do not establish complete protection against prompt injection or resource exhaustion.
- Confirm business rules for maintenance ownership, booking completion and fees, privileged account provisioning and public data exposure. Review case-insensitive email uniqueness and account recovery with the team.
- At the last audit, production dependencies reported zero known vulnerabilities; two moderate development dependency findings remained in the nodemon dependency tree. Re-run audits before release.
- Keep actual test credentials, database credentials, API keys and session secrets out of Git, documentation and automated tests. Rotate or disable shared test accounts after testing.

This document describes the current project security implementation and known limitations; it is not a production security certification.
