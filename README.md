# AURA Gift Marketplace

A bilingual (Arabic / English, RTL / LTR) gift store with a custom gift box builder.

## Status

Work in progress. See the [milestones](../../milestones) for the roadmap.

## Planned stack

| Part     | Technology                                        |
| -------- | ------------------------------------------------- |
| Frontend | Vite, React, TypeScript, Tailwind CSS (SPA)       |
| Backend  | Laravel 13 REST API (PHP 8.4), MySQL, Sanctum      |
| Tooling  | Docker Compose, GitHub Actions, Pest, Vitest      |

## Repository layout (planned)

frontend/ React single page app
backend/ Laravel API
docker/ Dockerfiles and service configs
docs/ Architecture notes and decisions
.github/ CI workflows and templates


## About the design

The visual identity (colors, typography, logo, imagery) is based on the initial
AURA prototype. The frontend and backend in this repository are built from scratch.

## Development

You need Docker (Docker Desktop on Windows, with WSL integration). Node does not have to be installed.

Start the frontend with hot reload on http://localhost:5173:

```bash
docker compose up
```

Stop it with `Ctrl+C`, or `docker compose down` from another terminal. Dependencies are installed on the first start
and again whenever `package-lock.json` is newer than the installed ones.

Run one script (tests, build, lint, ...):

```bash
docker compose run --rm frontend npm test
```

```bash
docker compose run --rm frontend npm run build
```

Run everything CI checks (format, lint, tests, build):

```bash
docker compose run --rm checks
```

### Admin panel

Open http://localhost:5173/admin (Arabic only, not linked from the site). It needs the backend running
(`docker compose up -d web queue`) and an admin account (see "Create the first admin" below). The API address is
`VITE_API_URL` (copy `frontend/.env.example` to `frontend/.env.local` to change it); by default it is
`http://localhost:8000/api/v1`. The panel's code is in `frontend/src/admin` and is never part of the public pages.

### Content from the API

`docker compose up` starts the frontend and the API together. The header and footer links, the contact details, the
logo and the delivery amounts come from `GET /api/v1/site` and are edited in the admin panel (Settings and Menus).
Without an API, or while it is slow, the site shows its built-in content. A production build asks the API only when
`VITE_API_URL` is set at build time. The frontend tests use a mocked API.

### Backend

`docker compose up` also starts the Laravel API on http://localhost:8000 (PHP 8.4, MySQL 8.4, nginx and a queue worker).
On the first start it installs the dependencies, creates `backend/.env` (ignored by Git) with a new key, and migrates
the database. Check it with http://localhost:8000/api/v1/health. To start only the backend:

```bash
docker compose up web queue scheduler
```

Run everything the backend CI checks (Composer, Pint, Larastan, Pest on MySQL):

```bash
docker compose run --rm backend-checks
```

Check the API contract (`backend/docs/openapi.yaml`):

```bash
docker compose run --rm openapi-lint
```

Deployment (Vercel and an Oracle server) is described in [docs/deploy.md](docs/deploy.md); `deploy/rehearse.sh`
runs the production stack locally, including a backup and restore.

Format the PHP code, or run one command in the backend container:

```bash
docker compose run --rm backend-checks vendor/bin/pint
```

If `web` fails with a mount error after you switch to an older branch (one without `docker/nginx`), Git deleted the
folder under a container that still points at it. Recreate the container: `docker compose up -d --force-recreate web`.

Create the first admin (it asks for the name, email and password; nothing is stored in a file). Start the API first with
`docker compose up -d web queue`:

```bash
docker compose exec api php artisan admin:create
```

Reset a password (there is no "forgot password" page). It asks for the email and the new password (hidden, 12
characters at least), signs that account out everywhere and writes the reset to the audit log:

```bash
docker compose exec api php artisan admin:reset-password
```

MySQL has no password and no published port, so nothing secret is in the repository; open a client with
`docker compose exec db mysql`. If port 8000 is taken, use `BACKEND_PORT=8001 docker compose up`.

If port 5173 is taken, use another one with `FRONTEND_PORT=5174 docker compose up`. The container runs as user
1000; if your user id is different, start it with `UID=$(id -u) GID=$(id -g)` set in the environment.
