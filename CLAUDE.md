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
- At the end of every task, update the "Done so far" section (inside the task's own PR).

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

## Design reference
The frontend reuses the final design of the old Next.js version (after the v2.1 changes), kept locally in
`_reference/aura-next-v2`. It is excluded from Git: **never commit it and never edit it** (read only).

1. Port the design faithfully: colors, fonts, CSS (`aura-ui.css`, `aura-scenes.css`), motion and scenes
   (curtain intro, gift-arch, 3D tilt cards, price tags, two-way scroll reveal, UnwrapStage, custom cursor).
2. Write new code in `frontend/`; do not copy files as they are. Replace Next features:
   `next/link` -> router `Link`, `next/image` -> `img`, `useRouter`/`usePathname` -> `useNavigate`/`useLocation`,
   Server Components -> `useQuery`, `generateMetadata` -> dynamic document title.
3. Ignore the old backend wiring (`lib/api.ts`, auth, checkout, admin). The backend is rebuilt in Laravel.
4. Port in parts, one Issue + branch + PR per section: layout and header, home, catalog, box builder,
   cart, about, contact.

### Colors
burgundy `#67162D`, champagne `#D2AC86`, cream `#FCF6EC`, ink `#34232A`.

### Fonts
Fraunces (opsz; 300/400/500), Amiri (400/700), IBM Plex Sans Arabic (300/400/500/600).

Headings: Fraunces then Amiri on `/en`, Amiri alone on `/ar`. Body: IBM Plex Sans Arabic.

The base theme the reference CSS builds on (HSL tokens such as `--primary` and `--secondary`, radius,
grain overlay, `eyebrow`, `gold-rule`, marquee) is not in `_reference/`. It is in the original project at
`artifacts/aura/src/index.css`, outside this repo (read only). Port it with the layout section.

## Decisions
- Frontend: Vite + React Router + TanStack Query + react-hook-form + zod + Vitest. Tailwind v4.
- Backend: Laravel latest, REST under `/api/v1`, MySQL, Sanctum Bearer tokens, Pest, Pint, Larastan.
- Admin panel lives inside the SPA at `/admin`. Emails: Mailpit in dev.
- The design is based on the initial AURA prototype; the code is built from scratch. README says so.

## Roadmap (milestones)
1 Frontend SPA, 2 Docker, 3 Backend API, 4 Integration, 5 Quality and CI, 6 Release v1.0.0.

## Done so far
- Repo setup, Vite scaffold, Tailwind brand theme, Prettier, Vitest (Issue #2 closed).
- Frontend CI on GitHub Actions: format check, lint, test, build (Issue #11 closed).
  CI work belongs to the milestone "Phase 1: Frontend SPA".

- Language routing (Issue #3): React Router, `/:lang` (ar default, en), own dictionary in
  `frontend/src/i18n`, RTL/LTR on `<html>`, self-hosted fonts. Header and pages are placeholders.

Next: port the design section by section (layout and header first), and Issue #4 Docker Compose
for the frontend.
