# AURA Gift Marketplace

A bilingual (Arabic / English, RTL / LTR) gift store with a custom gift box builder.

## Status

Work in progress. See the [milestones](../../milestones) for the roadmap.

## Planned stack

| Part     | Technology                                        |
| -------- | ------------------------------------------------- |
| Frontend | Vite, React, TypeScript, Tailwind CSS (SPA)       |
| Backend  | Laravel REST API, MySQL, Sanctum                  |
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

If port 5173 is taken, use another one with `FRONTEND_PORT=5174 docker compose up`. The container runs as user
1000; if your user id is different, start it with `UID=$(id -u) GID=$(id -g)` set in the environment.
