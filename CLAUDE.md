# AURA Gift Marketplace

Bilingual (ar/en, RTL/LTR) gift store with a custom gift box builder.
Monorepo: `frontend/` (Vite + React + TS + Tailwind v4 SPA), `backend/` (Laravel API, not started),
`docker/`, `docs/`, `.github/`.

## How to talk to the owner
- Owner: Yahia (GitHub: yahiaMelegil). Reply in Palestinian Arabic dialect, concise and organized.
- Before running a non-trivial command, say in one line what it does and why.
- He is learning Git, GitHub and Docker. Explain new concepts briefly when they first appear.

## Git and GitHub workflow (strict)
- Never commit or push directly to `main`. Never force-push. Never rewrite history.
- One short branch per task: `feat/`, `fix/`, `chore/`, `docs/`, `ci/`.
- Conventional Commits: `type(scope): short description` (feat, fix, docs, chore, refactor, test, ci, style).
- Every task has a GitHub Issue with a label and a milestone, and is on the "AURA roadmap" project board.
- Open a PR with `gh pr create`. Description includes `Closes #N` (or `Part of #N` when the issue has more work).
  Add label, milestone and assignee. Wait for CI to pass, then squash-merge and delete the branch.
- After merge: `git switch main && git pull && git branch -D <branch>`.
- Never fake commit dates, authors or history. The history must stay truthful.
- Commit identity comes from the global git config. Do not change it.
- Never commit secrets. `.env` is ignored; only `.env.example` is committed.

## Running Node tools (no local Node)
Node runs only inside Docker through the `dnode` script (node:24-alpine, run from the folder to mount).
- Always run from `frontend/`: `cd frontend && dnode npm run lint`
- Checks before every PR (all must pass): `dnode npm run format:check`, `dnode npm run lint`,
  `dnode npm test`, `dnode npm run build`.
- Run `dnode npm run format` before committing.
- Dev server: `dnode npm run dev -- --host` then open http://localhost:5173.
- Docker Desktop must be running.

## Brand (keep identical to the original AURA prototype)
- burgundy #67162D, champagne #D2AC86, cream #FCF6EC, ink #34232A (Tailwind theme tokens in `frontend/src/index.css`).
- Currency is the shekel (₪). Shipping 25 ₪, free from 500 ₪. Cash on delivery only.
- Old copy had `+966` and "Riyadh delivery": must be unified with ₪ when content is ported.

## Decisions
- Frontend: Vite + React Router + TanStack Query + react-hook-form + zod + Vitest. Tailwind v4.
- Backend: Laravel latest, REST under `/api/v1`, MySQL, Sanctum Bearer tokens, Pest, Pint, Larastan.
- Admin panel lives inside the SPA at `/admin`. Emails: Mailpit in dev.
- The design is based on the initial AURA prototype; the code is built from scratch. README says so.

## Roadmap (milestones)
1 Frontend SPA, 2 Docker, 3 Backend API, 4 Integration, 5 Quality and CI, 6 Release v1.0.0.

## Done so far
Repo setup, Vite scaffold, Tailwind brand theme, Prettier, Vitest (Issue #2 closed).
Not started: CI workflow for the frontend (no issue created yet, create it first).
Next after CI: Issue #3 language routing (React Router, i18n ar/en, RTL/LTR), Issue #4 Docker Compose for the frontend.
