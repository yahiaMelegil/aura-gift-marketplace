# AURA Gift Marketplace

Bilingual (ar/en, RTL/LTR) gift store with a custom gift box builder.
Monorepo: `frontend/` (Vite + React + TS + Tailwind v4 SPA), `backend/` (Laravel API, design only so far; its rules are in `backend/CLAUDE.md`),
`docker/`, `docs/`, `.github/`.

## How to talk to the owner
- Owner: Yahia (GitHub: yahiaMelegil). Reply in Palestinian Arabic dialect, concise and organized.
- Before running a non-trivial command, say in one line what it does and why.
- He is learning Git, GitHub and Docker. Explain new concepts briefly when they first appear.

## Git and GitHub workflow (strict)
- Never commit or push directly to `main` or `develop`. Never force-push. Never rewrite history.
- Flow: `develop` is the default branch. Task branches start from `develop` and merge back into it with a PR
  (merge commit, not squash). `main` is only for releases: PR `develop` -> `main` (merge commit), then a tag
  `vX.Y.Z`. A hotfix branches from `main`, merges into `main`, then into `develop`.
- One short branch per task, from `develop`: `feat/`, `fix/`, `chore/`, `docs/`, `ci/`.
- Conventional Commits: `type(scope): short description` (feat, fix, docs, chore, refactor, test, ci, style).
- Every task has a GitHub Issue with a label and a milestone, and is on the "AURA roadmap" project board.
- Open a PR with `gh pr create`. Description includes `Closes #N` (or `Part of #N` when the issue has more work).
  Add label, milestone and assignee. Wait for CI to pass, then merge with a merge commit (`gh pr merge --merge`). Never delete the branch
  (not on GitHub, not locally): branches stay visible in the history.
- After merge: `git switch develop && git pull`. Keep the local branch.
- Never fake commit dates, authors or history. The history must stay truthful.
- Commit identity comes from the global git config. Do not change it.
- Never commit secrets. `.env` is ignored; only `.env.example` is committed.
- At the end of every task, update the "Done so far" section (inside the task's own PR).

## Protection against dangerous commands
- After every clone or new setup the **owner** runs `git config core.hooksPath .githooks`.
  Claude never changes git config.
- The real protection is `.githooks/pre-push`: it refuses pushes to `main` and `develop` and pushes that rewrite history.
  It does not cover `git reset --hard`, `git config` or recursive deletes, and `--no-verify` skips it
  (never use that flag).
- The deny rules in `.claude/settings.json` are **not reliable**: in one session none of them applied, in a
  later one they did. Do not count on them, and never work around a denial.

## Running Node tools (no local Node)
Node runs only inside Docker through the `dnode` script (node:24-alpine, run from the folder to mount).
- Always run from `frontend/`: `cd frontend && dnode npm run lint`
- Checks before every PR (all must pass): `dnode npm run format:check`, `dnode npm run lint`,
  `dnode npm test`, `dnode npm run build`.
- Run `dnode npm run format` before committing.
- Dev server: `dnode npm run dev -- --host` then open http://localhost:5173.
- `dnode` publishes port 5173 only for `run dev`, so checks can run while the dev server is up.
- Stop the dev server when it is not needed.
- Docker Desktop must be running.
- `docker compose up` (from the repo root) starts the same dev server; `docker compose run --rm checks` runs the four
  checks. It uses the same image and `frontend/node_modules` as `dnode`, so both ways work. Do not run it on port 5173
  while a `dnode` dev server is up (`FRONTEND_PORT=5174`). See README.

## Running the backend (no local PHP)
PHP and Composer run only in Docker (image `docker/backend`, PHP 8.4 pinned). From the repo root:
- `docker compose run --rm backend-checks` (Composer validate, Pint, Larastan, Pest on MySQL) and
  `docker compose run --rm openapi-lint` must pass before every backend PR. Format with
  `docker compose run --rm backend-checks vendor/bin/pint`.
- `docker compose up web queue scheduler` starts the API on http://localhost:8000 (do not start the whole file while a `dnode`
  dev server holds port 5173).
- MySQL in Compose has no password and no published port. `backend/.env` and `APP_KEY` are created on the first start
  and never committed.

## Brand (keep identical to the original AURA prototype)
- burgundy #710625, champagne #D2AC86, cream (page background) #FBEBE4, ink #351E28, card surface #FCF3EC,
  border #DCC5B8 (Tailwind theme tokens in `frontend/src/index.css`; the page colors are in `frontend/src/styles/theme.css`).
  These come from the builder design package (`_reference/builder-redesign`), sampled from its reference images.
- Currency is the shekel (₪). Shipping 25 ₪, free from 500 ₪. Cash on delivery only.
- The store is Palestinian: locale `ar-PS`, Latin digits (25) in both languages. Format every number through
  `frontend/src/lib/format.ts`.
- Old copy had `+966` and "Riyadh delivery": must be unified with ₪ when content is ported.

## Design reference
The frontend reuses the final design of the old Next.js version (after the v2.1 changes). The design is
three layers plus the components, all kept locally in `_reference/`:

1. `_reference/aura-src-theme/index.css` - base theme (tokens, grain, `eyebrow`, `gold-rule`, marquee).
2. `_reference/aura-next-v2/app/aura-ui.css` - motion, depth and interaction layer.
3. `_reference/aura-next-v2/app/aura-scenes.css` - scenes (curtain, arch, ...).

Components are in `_reference/aura-next-v2/components`, images in `_reference/aura-assets/public`.
`_reference/` is excluded from Git: **never commit it and never edit it** (read only). Read only from
`_reference/`, never from `/mnt/d` (note: `aura-next-v2/public` is a link to `/mnt/d`, so do not use it).
Copy to `frontend/public` only the images the current PR uses. Keep the same names, colors and fonts.
All reference CSS is required, ported together with the section that uses it.
`tw-animate-css` is used by the design; `@tailwindcss/typography` is not (do not add it).

Motion must respect `prefers-reduced-motion`. There is no custom cursor: the normal mouse pointer is used everywhere.

1. Port the design faithfully: colors, fonts, CSS (`aura-ui.css`, `aura-scenes.css`), motion and scenes
   (curtain intro, gift-arch, 3D tilt cards, price tags, two-way scroll reveal, UnwrapStage).
2. Write new code in `frontend/`; do not copy files as they are. Replace Next features:
   `next/link` -> router `Link`, `next/image` -> `img`, `useRouter`/`usePathname` -> `useNavigate`/`useLocation`,
   Server Components -> `useQuery`, `generateMetadata` -> dynamic document title.
3. Ignore the old backend wiring (`lib/api.ts`, auth, checkout, admin). The backend is rebuilt in Laravel.
4. Port in parts, one Issue + branch + PR per section: layout and header, home, catalog, box builder,
   cart, about, contact.

### Colors
burgundy `#710625`, champagne `#D2AC86`, cream `#FBEBE4` (page background), ink `#351E28`;
surface `#FCF3EC`, border `#DCC5B8`. Use the theme variables, never a hardcoded hex for these.

### Fonts
Fraunces (opsz; 300/400/500), Amiri (400/700), IBM Plex Sans Arabic (300/400/500/600).

Headings: Fraunces then Amiri on `/en`, Amiri alone on `/ar`. Body: IBM Plex Sans Arabic.

Text fields use `--field-border` (at least 3:1 on the card and page surfaces); decorative borders keep `--border`.
Text is at least 4.5:1.

## Site settings
Contact details are never hardcoded: do not use `+966`, `hello@aura.sa` or `@aura.gifts`.
`useSiteSettings()` returns `{phone, email, instagram, whatsapp}` from `frontend/src/config/site.ts`
(empty for now) and the UI hides empty values. Later it reads `GET /api/v1/settings` (Issue #17).

## Autonomy (Phase 1)
- Work without asking for each step; follow this file strictly.
- Merge with `gh pr merge --merge` (no `--delete-branch`) only after CI is green **and** the four local checks pass.
- Update "Done so far" inside every PR, then give a two-line summary after it is merged.
- After the whole layout, and after every main page, run the dev server and wait for the owner to check the look.
- Stop and tell the owner if: CI fails twice on the same problem, a design or structure decision is unclear,
  something irreversible would be deleted, or a request conflicts with this file.
- Never say something passed without running it and reading the result. Say what could not be verified.
- Visible changes (anything the owner sees on the site): no commit, no push and no PR before the owner writes
  "اعتمدت" after the preview. Invisible changes (docs, CI, backend) follow the normal cycle.
- Order: layout (theme, shell, motion), home, catalog, box builder, cart, about, contact.

## Performance
- Animate `transform` and `opacity` only; no transitions on layout properties. `will-change` only while moving.
- Nothing runs off screen: use `hooks/useInView` (it also pauses CSS animations under `data-live="false"`) and
  stop timers with it.
- Follow scroll and resize through `lib/frame.ts` (read first, then write); no new scroll listeners.
- Every page except the home page is lazy (`app/lazyPages.ts`). Images below the fold are lazy or not rendered yet.
- Fonts are declared only in `src/styles/fonts.css` (woff2, Arabic and Latin; Latin-ext holds the ₪ sign). Add the
  face there before using a new family, weight or style.
- CI fails when the main JS passes 150 kB or the CSS 40 kB, gzip (`npm run size`). The same check proves the admin panel
  (`src/admin`) is in no public file and stays under 300 kB.

## Decisions
- Frontend: Vite + React Router + TanStack Query + react-hook-form + zod + Vitest. Tailwind v4.
- Backend: Laravel latest, REST under `/api/v1`, MySQL, Sanctum Bearer tokens, Pest, Pint, Larastan.
- Admin panel lives inside the SPA at `/admin` (React, a lazy route chunk that never enters the public bundle). The
  backend only exposes `/api/v1/admin/*`: no Filament and no server-rendered admin. Emails: Mailpit in dev.
- Customers are guests at launch. Admin tokens carry the ability `admin` or `staff`, expire soon, and every admin
  route also has a Policy. Money is stored and sent as integer agorot. The design is in `docs/backend-design.md`.
- The design is based on the initial AURA prototype; the code is built from scratch. README says so.
- Auth: Bearer tokens from Laravel Sanctum (Personal Access Tokens), not SPA cookies, because the frontend
  (Vercel) and the backend (Oracle) are on different domains.
  - The frontend sends `Authorization: Bearer` on every request. No CSRF, no cookies.
  - Backend CORS allows only the approved frontend domains and the `Authorization` header.
  - Tokens expire; logout revokes the token on the backend; abilities differ for admin and staff (customer accounts
    may come later); login is rate limited.
  - Frontend: strict CSP and no `dangerouslySetInnerHTML`. The login/logout/me interface is designed so that
    a later move to cookies stays possible.
  - HTTPS is mandatory for the backend.

### Hosting (decided 2026-12-22, Issue #89)
The project is a personal, non-commercial portfolio piece, not a real shop. That is why the frontend stays on Vercel
Hobby, whose terms allow only personal or non-commercial use. If the store ever sells for real, this decision must be
revisited first (Vercel's paid plan or another host).

- Frontend: Vercel Hobby (Root Directory `frontend`).
- Backend: Oracle Always Free VM with Docker Compose, a DuckDNS name and a Let's Encrypt certificate (DNS-01).
  A paid domain is optional for now.
- Oracle may reclaim an idle VM, so the server must be rebuildable from scratch (`docs/deploy.md`).
- Demo scope: no real WhatsApp provider (#90), no TOTP (#91) and no formal legal texts for now.
- **Deployment is postponed to the end of the project** (owner, 2026-12-23): no Oracle, DuckDNS or Vercel steps until
  development is finished; `docs/deploy.md` and the scripts stay ready. The real LCP measurement waits for it too:
  until then measure the production build locally with the local API and compare with `docs/performance.md`.

### Content management (decided with the owner after the content inventory)
All content and data are managed from the admin panel without code changes: texts, pictures, prices, sections, their
order and visibility. Design, motion and layout stay in the code. Interface strings (buttons, errors, field labels)
stay in the dictionaries.

1. Occasions are one entity linked to products; an occasion link really filters the catalog (`?occasion=`).
2. Page titles and builder headings come from the admin panel.
3. The platform name (Arabic and English) is a general setting; it feeds "AURA GIFTS" and "أورا".
4. Header and footer links and the contact topics are managed, with order and visibility.
5. A ready-made box has no details page. It has optional contents, several pictures and an available/unavailable
   state (no stock quantity).
6. Every box item has a `slots` column, 1 for now.
7. A custom box must be filled exactly. Choosing a smaller box asks first (cancel, or remove the last added pieces);
   nothing is ever removed silently.
8. The logo and monogram are uploaded from the admin panel: WebP/PNG only, or SVG after sanitising.
9. The product "brand" stays as an optional editable badge.
10. Delivery areas are a table with a price each (default 25 ₪, free from 500 ₪). Privacy, terms and returns are
    managed pages.
11. Orders are placed as a guest, without an account.
12. Every home section can be reordered and hidden. Layouts with a fixed count (3 hero scenes, 3 featured boxes...)
    keep their count; only their content changes.

### Backend decisions (approved 2026-12-21, details in `docs/backend-design.md`)
- Initial occasions: birthdays, new baby, graduation, Ramadan and Eid, thank you, rest and relaxation, corporate.
- The builder counts in slots; removing the last added pieces removes whole pieces.
- Every order has the orderer's and the recipient's name and phone (both required, the server always asks for both),
  an optional preferred delivery date that is not guaranteed, and no email. Order numbers are `AURA-YYYY-NNNNNN`.
- No domain for now: every address (API, media, frontend, CORS list and preview patterns) is an environment setting,
  and pictures are stored as relative paths turned into full URLs when the response is built.
- The admin is Arabic only, its strings live in `admin/i18n`. Admin tokens last 8 hours with a 1 hour idle limit; users
  change their own password (this revokes their other tokens); there is no "forgot password"; TOTP comes before launch.
- Customer text is always shown as plain text (admin panel and WhatsApp message), never as HTML.
- Orders are kept for accounting; contact messages are deleted after 12 months. WhatsApp notifies the owner only.

### Dialogs
Never `window.confirm`, `window.alert` or `prompt`. Every confirmation or notice uses the one shared dialog component:
brand colours, fonts, corners and shadows, soft enter and exit, RTL and LTR, reduced motion, `role="dialog"` with
`aria-modal`, focus trapped, Esc closes, focus returns, 44px targets.

## Roadmap (milestones)
1 Frontend SPA, 2 Docker, 3 Backend API, 4 Integration, 5 Quality and CI, 6 Release v1.0.0.
The backend `.env.example` must contain `FRONTEND_URL` and `SANCTUM_TOKEN_EXPIRATION`.

## Done so far
- Repo setup, Vite scaffold, Tailwind brand theme, Prettier, Vitest (Issue #2 closed).
- Frontend CI on GitHub Actions: format check, lint, test, build (Issue #11 closed).
  The CI runs on every pull request. CI work belongs to the milestone "Phase 1: Frontend SPA".
- Language routing (Issue #3): React Router, `/:lang` (ar default, en), own dictionary in
  `frontend/src/i18n`, RTL/LTR on `<html>`, self-hosted fonts. Header and pages are placeholders.

- Layout 1/3 (Issue #16): base theme and shared UI styles in `frontend/src/styles`, tw-animate-css, `cn`.

- Layout 2/3 (Issue #22): header, mobile menu, footer, `useSiteSettings()`, placeholder section pages, 404.
  The account icon (auth) and the cart badge (cart section) are not ported yet.

- Layout 3/3 (Issue #23): curtain intro, custom cursor, scroll progress, `Reveal`, back to top.

- Home 1/3 (Issue #29): hero and promise marquee. The Riyadh delivery line is now "free shipping from 500 ₪".

- Home 2/3 (Issue #30): UnwrapStage, featured product cards (tilt, price tag), client-side cart store
  (`aura.cart.v1`) with header badge, mock catalog in `frontend/src/data` read through TanStack Query.

- Home 3/3 (Issue #31): atelier with scroll-lit text, occasions list, type band, brand panel, page ribbon.
  The made-up testimonial from the reference was removed on the owner's decision. Home is complete.

- Safety (Issue #35): `.githooks/pre-push`, deny rules rewritten in the documented syntax.

- Mock data audit: occasion counts hidden until real data exists, numbers formatted with `ar-IL`.

- Catalog: gift boxes page with category filter and the six ready-made boxes.

- Numbers: one formatter with `ar-PS` and explicit Latin digits.

- Box builder: four steps with a saved draft (`aura.builder.v1`); the price appears only at the review step.

- Cart: lines with quantity and remove, custom box details, shipping 25 ₪ (free from 500 ₪), cash on delivery.
  Checkout is not part of Phase 1.

- About: story with the atelier arch image, three values.

- Contact: form with react-hook-form + zod (not connected to a backend: it says so after a valid submit),
  details from `useSiteSettings()`. The reference address and opening hours were left out: no real data yet.
  `SectionPage` is no longer used.

- Hero redesign (Issue #51): the hero is a three-scene carousel (one continuous position, spring, drag, keyboard)
  with occasion tags, two decorative side scenes and Reem Kufi 600 on the Arabic heading; one light header on all
  pages with a Home link; the custom cursor was removed; the browse link is a pill with a fanning pile of boxes.
  `hero.jpg` is still used by the catalog ("quiet-hours").

- Git flow (Issue #53): `develop` is the default branch, task PRs merge into it with a merge commit and branches are
  kept; `main` is for tagged releases only. The pre-push hook, deny rules and CI cover both branches.

- Box builder redesign (Issue #57): compact title, one stepper, one shared summary card (70/30 layout, native
  `details` on phones), pictured packaging and contents with a capacity meter, card paper previews with live text
  that shrinks to fit (flat paper with a wider text area under 420px), review with thumbnails. It reuses the same
  builder state, rules and cart flow. Design images are in `frontend/public/images/builder`, mapped to the real
  option ids in `frontend/src/lib/builderAssets.ts`.

- Site colors (Issue #57): the whole site now uses the pinker background of the builder references (`#FBEBE4`),
  with burgundy `#710625`, card surface `#FCF3EC`, border `#DCC5B8`, ink `#351E28`. Changed once in the theme variables.

- Gift boxes redesign (Issue #61): hero with a mobile crop, single-choice occasion filters with counts and an empty
  state, 3/2 column grid of cards with live prices on the tag paper. Pictures are in `frontend/public/images/catalog`,
  mapped to the product ids in `frontend/src/lib/catalogAssets.ts`. "View box" is disabled until a box details page exists.

- Cart redesign (Issue #64): a card per line (custom box with its packaging picture and collapsible details with the
  contents and the card message on its paper; ready-made box with its catalog thumbnail), box count in the title
  with plural forms, dark order summary, focus returns to the title after a removal. UI only: the cart store, quantity
  and delivery rules are unchanged. The summary total uses the theme variable `--summary-highlight` (#F0C796). All pictures were already in `public/images/builder` and `public/images/catalog`.

- Home, header and footer refresh (Issue #66): one shared `SectionHeading`, uniform section rhythm; the featured boxes
  keep their staggered layout with the new pictures; header always visible (transparent, then ivory with a champagne
  edge, shrinks without layout shift), sliding nav line, morphing menu button, focus-trapped side panel; footer as a
  sealed envelope (triangular flap, champagne wax seal with the monogram, AURA in capitals, links with a drawn line,
  delivery chips from `lib/cart.ts`, contact from `useSiteSettings()`); new logo and monogram SVGs (favicon and curtain);
  the hero switches occasion by itself every 3 s round the ring (stops on hover, focus, touch, hidden tab, a button, and
  never for reduced motion; a thin line shows the wait); the occasion rows ease on hover and focus.
  Below the three featured boxes, `NoteTeaser` ("a note that sounds like them") is full width: gift-tag chips
  (`OccasionChip`, shared with the gift boxes filter) from the occasion data, and a stack of gift cards with a
  handwritten note (Aref Ruqaa for Arabic) that changes every 3 s through all notes, never paused by hover or focus.
  Font added: `@fontsource/aref-ruqaa`.
  New theme variables: `--header-full`, `--header-compact`, `--footer-lift`, `--footer-bg-1`, `--footer-bg-2`,
  `--footer-flap`. The footer burgundy is `--primary` (#710625); no new colour was added.

- About and contact redesign (Issue #68): compact headings (Amiri Bold in Arabic), About is the story beside the
  workshop picture and three pictured values; Contact is the form card beside the envelope picture. Sending is still
  not connected: the form says it is not available, validates, keeps what was typed and sends nothing. Pictures are in
  `frontend/public/images/pages`. `PageIntro` was removed.

- Test stability (Issue #59): the hero tests render the hero alone (`src/test/renderHero.tsx`), Vitest uses half the
  cores and a 10 s timeout (`vite.config.ts`).

- Docker Compose (Issue #4): `docker-compose.yml` with the `frontend` service and a `checks` profile,
  `docker/frontend/` (dev image and entrypoint). Backend services join the same file later.

- Field contrast: every text field uses `--field-border` (3.13:1 or more), before 1.53:1 in the box builder.
- Performance (Issue #60): lazy pages, one shared scroll frame, loops and timers rest off screen, hero
  pictures fetched when needed, footer `content-visibility`, a size budget in CI, an opt-in lighter look (`?lite=1`,
  `lib/lite.ts`; choosing it by device is off).

- Performance round 2 (Issue #76): trimmed font faces and a preload for the Arabic hero title; phones get the 720px
  hero art and the other two scenes after the first paint; the header
  logo is `brand/aura-logo-480.webp` (`aura-logo.svg` stays as its source).

- Occasion preview removed (Issue #78, owner's decision): the picture meant to follow the mouse over the occasions
  list was drawn off screen (`.page-enter` keeps a transform, so `position: fixed` inside a page is measured from
  the page). Its code, styles and pictures are gone; the list and its hover effect are unchanged.

- Content decisions (Issue #80): the admin-managed content and the dialog rule are recorded under Decisions.

- One preload for the Reem Kufi title font (Issue #82): the duplicate in `index.html` is gone.

- Exact capacity (Issue #84): the card and the review open only for a box filled exactly, with a message saying how many
  pieces are left. A smaller packaging asks first in the shared dialog (`components/ui/Dialog.tsx`) and removes the
  pieces added last (the draft keeps their order). An older part-filled draft opens at the contents.

- Backend design, phase 0 (Issues #86 and #88): `docs/backend-design.md`, `backend/docs/openapi.yaml`,
  `backend/CLAUDE.md`. Approved by the owner on 2026-12-21 with changes, which are applied.

- Backend skeleton (Issue #72): Laravel 13 on PHP 8.4 in Docker (pinned images, gd with WebP, MySQL, nginx, queue
  worker), Sanctum, medialibrary, translatable, Pest, Pint, Larastan, `GET /api/v1/health`, CORS and addresses from the
  environment, `backend-ci.yml` with an OpenAPI lint. No tables or endpoints from the design yet.

- nginx config mount (Issue #94): the web service mounts the folder `docker/nginx`, not a single file (a file mount
  broke on Docker Desktop with WSL when Git replaced the file). No other single-file mount exists.

- Admin sign-in, stage 2 (Issue #96): `users` (admin/staff) and `audit_logs`, `POST /admin/auth/login`, `GET /me`,
  `POST /logout`, `PUT /password`, Sanctum Bearer with the role as ability, 8 hour life and 1 hour idle limit, tokens deleted
  when the account is deactivated, its role or password changes (the session changing its own password stays), login limited
  to 5 a minute per email and address, one answer for every failed login, 12 character passwords, Policies, no-store and
  noindex on `/api/v1/admin/*`, errors in the contract's body. The first admin: `docker compose exec api php artisan admin:create`
  (it asks; no password is written in any file).

- Admin panel shell (Issue #98): `/admin/*` is one lazy chunk outside `/:lang` (no curtain, header or footer), Arabic only,
  words in `frontend/src/admin/i18n`. Sign-in page, side menu and top bar (a drawer on phones), route guards, `useCan(roles)`,
  an API client with the Bearer token in sessionStorage (401 ends the session; 403, 409, 422 and 429 reach the screen),
  automatic sign-out after an hour without activity (warning 5 minutes before), noindex meta and X-Robots-Tag, a CSP in
  report-only mode (`vercel.json`; the dev server sends the same). ESLint forbids importing `src/admin` from outside
  (only `app/lazyPages.ts` loads it), `src/index.css` does not scan it (`@source not`), it has its own `admin.css`, and
  `npm run size` fails if any admin code or style reaches a file the public site downloads or if the panel passes 300 kB gzip.
  The API address is `VITE_API_URL` (`frontend/.env.example`).

- Password reset command (Issue #100): `php artisan admin:reset-password` asks for the email and a hidden new password,
  ends all of that account's sessions and writes `user.password_reset` to `audit_logs`.

- Vercel setup, stage 3a (Issue #109): `vercel.json` has the SPA fallback and an Ignored Build Step
  (`frontend/scripts/vercel-ignore.sh`); `docs/deploy.md` covers the dashboard settings, `VITE_API_URL`, the CORS lists
  (one project's preview addresses only) and the rebuild policy (batched for 2 minutes, 20 a day; built later, #107).

- Production and deploy, stage 3b (Issue #111): `docker/prod` (separate PHP image without dev tools, opcache; Caddy with
  the DuckDNS DNS-01 module), `deploy/` (compose, server setup, release, push, backup, restore, `rehearse.sh`),
  `backend-deploy.yml` over SSH (manual, or on `main`; skips without its secrets), a production rehearsal job in
  `backend-ci.yml`, and the owner's guide in `docs/deploy.md`. Not deployed yet.

- Deployment postponed (Issue #113): recorded above, local LCP baseline in `docs/performance.md`, the ARM rehearsal
  runs only when `docker/prod`, `deploy/` or the workflow change.

- Settings API, stage 4a (Issue #115, part of #17): `settings`, `menu_links` and `media` tables; public `GET /site` and
  `/settings` with an ETag from `content_version`; admin settings, brand image and menu-link endpoints with Policies and
  audit; uploads are re-encoded (no EXIF), WebP/PNG only for the identity, SVG refused. The first content arrives with a
  migration that runs `ContentSeeder`, matching today's site. Contract change: `logo`, `mark_light` and `mark_dark` are
  `null` until uploaded, and admin settings return them too.

- Public delivery fee (Issue #117, owner's decision): `/settings` and `/site` also return `default_delivery_fee_agorot`,
  so the footer and cart can follow the admin panel; delivery areas replace it in stage 8.

- Admin settings screen, stage 4b (Issue #119, part of #17): shared parts in `src/admin/components` (DataTable with the
  page and search in the address, ResourceForm with 422 field errors and a warning before leaving, BilingualField,
  MoneyField that turns shekels into agorot, ImageUpload with progress, SortableList with keyboard buttons,
  VisibilityToggle, StatusBadge, Toast, ConfirmDialog), a description per record in `src/admin/resources`, and
  `/admin/settings` (admin only). `vercel.json` became `vercel.mjs` so the report-only CSP names the origin of
  `VITE_API_URL`. Zod runs without `eval` in the panel.

- Retry-After (Issue #122): the API exposes it through CORS, so the sign-in screen can say how many seconds to wait.

- Menus screen and public content, stage 4c (Issue #124, part of #17): `/admin/menus` (header and footer links: names,
  drag order, show and hide; no adding or deleting). The header, footer, contact details, logo, marks and delivery
  amounts read `GET /site` through `hooks/useSiteContent.ts`: the built-in content shows first and stays if the API is
  slow or down (the request waits 2 s after `load`: a temporary trade-off, to be replaced by a build-time snapshot
  in stage 7, see `docs/performance.md`), and the last answer is kept in the browser (`aura.site.v1`). Delivery is charged by the same amounts
  that are shown. Tests never call a real backend (`src/test/setup.ts`).
- Seconds wording (Issue #128): the sign-in screen's wait after too many tries uses the Arabic plural forms.
- Catalog API, stage 5a (Issue #130): occasions, ready-made boxes, gallery pictures and the three featured places
  (backend only; `backend/CLAUDE.md`). The public `Product` gained `featured_position`.
- Occasions on the home page (owner, 2026-12-26): `show_on_home` on occasions (the five shown today). In stage 5c the
  catalog filter lists the occasions with at least one visible box.
- Admin catalog screens, stage 5b (Issue #135): `/admin/products` (table with search, availability and visibility,
  order screen, form with contents and occasions, picture gallery, the three featured places; a featured box cannot
  be hidden or deleted) and `/admin/occasions` (including `show_on_home`). Staff see the boxes and set availability
  only. A box without uploads says it uses the site's current picture. Table rows stack on phones. Forms never start
  from a cached record (`gcTime: 0`). The upload bar's colour is Issue #136.
- Public catalog, stage 5c (Issue #138): the gift boxes page, featured boxes, hero thumbnails and occasion lists read
  `GET /products` and `/occasions` (`content/catalogContent.ts`, `hooks/useApiContent.ts`, shared with `/site`), with
  the built-in catalog first and as fallback. The filter lists the occasions with at least one box and lives in
  `?occasion=`; it wraps to a third row on Arabic phones (owner's choice). An unavailable box cannot be added. The
  cards are drawn after the hero (`hooks/useAfterFirstRender.ts`). Home mobile TBT is open (Issue #139).
- Builder API, stage 6a (Issue #141): packagings, box items, card styles, `GET /builder`, admin endpoints and the
  capacity rule (backend only; `backend/CLAUDE.md`). The public site still uses `data/builder.ts`. The last visible
  packaging and card design cannot be hidden or deleted. Stage 8 orders must copy each thumbnail (a new upload
  deletes the old one).
- Admin builder screens, stage 6b (Issue #145): `/admin/packagings`, `/admin/box-items` and `/admin/card-styles`
  (admins only): table, order, form, picture upload (JPEG too), a colour palette, a preview of the writing area, and
  the server's reason when the last visible packaging or card design is refused. The public site does not read them yet.
- Public box builder, stage 6c (Issue #147): the builder reads `GET /builder` (`content/builderContent.ts`), the
  built-in options first and as fallback, drawn after the first paint. Capacity is the server's rule (sum of slots x
  quantity equals it). Pieces hidden, deleted or sold out leave the draft and saved cart boxes with a notice; a
  changed price or a gone card design updates the box and says so; a gone packaging or a box that no longer fits
  stays, blocks checkout and can be completed from the cart. The cart changes only on an answer from this visit.
  The remembered answer is `aura.builder-options.v1` (`aura.builder.v1` is the buyer's draft). Stage 8 condition:
  the cart stores slugs and the order contract asks for ids, to be settled with the `/quotes` design.
- Content snapshot, stage 7a (Issue #125): the build puts `/site`, `/products`, `/occasions` and `/builder` into
  `index.html` as `application/json` (`scripts/content-snapshot.mjs`, `content/snapshot.ts`, `schema_version` 1), so the
  first paint shows the admin panel's content; the API is still asked 2 s after `load`. Chain: API, the published
  page's snapshot, built-in content; the build never fails for it and logs which step was used. The browser shows the
  newer of the snapshot and the remembered answer. Preconnect and preload for uploaded pictures only. Not tried on
  Vercel yet (deploy checklist, #121). `/home` and page content join it in 7d.
- Pages API, stage 7b (Issue #150): `hero_scenes`, `card_notes`, `pages`, `sections`, `section_items`; public `/home` and
  `/pages/{key}`; admin endpoints and pictures (backend only; `backend/CLAUDE.md`). The first content is
  `backend/database/data/pages.json`, generated from the frontend dictionaries (`generate.mjs`) and compared by
  `src/content/seed.test.ts`. `/site` gained `hero_title` and real `page_titles`, and drops links to hidden pages. The
  public site does not read `/home` or pages yet: 7d must hide buttons that lead to a hidden page, fill
  `{free_delivery}`, and fall back to its own footer title when `hero_title` is null.
- Admin content screens, stage 7c (Issue #153): `/admin/pages` (hiding for the five pages only, a block editor for the
  legal ones), sections and their items, `/admin/hero-scenes` and `/admin/card-notes`. Sections with a fixed count are
  edit only, and the server refuses reordering their items too (422). `{free_delivery}` is explained and previewed.
  Refusals show the server's Arabic reason in one dialog (older screens: Issue #154). The public site does not read
  this content yet. Stage 7d (Issue #156) is not done until the placeholder is filled in every text (Issue #155).
- Public pages from the admin panel, stage 7d (Issues #156, #155): the home page and the catalog, builder, about and
  contact headings read `GET /home` and `/pages/{key}` (`content/pageContent.ts`), built-in content first. An answer is
  believed as it is: a null text is not drawn, a missing section is hidden, sections follow its order. Note cards share
  the featured band only when they follow it. A hidden page (`page_titles` of `/site`) shows not found at its address
  and its buttons go. `{free_delivery}` is filled once, in `useApiContent`, so it works in every API text. An uploaded
  section picture is described (its alt, else the section's title) and the catalog one is not mirrored in English. The
  build snapshot (`schema_version` 2) also carries `/home` and the shown pages. Legal pages have no design yet (Issue #158), and
  section pictures have no description field yet (Issue #159).
- Held hero (Issue #160): the home hero keeps the content and place it was first drawn with while the page is open
  (the rest of the page follows the answer at once); the next visit to the page has the new content. A hidden or newly
  shown hero also applies then.
- Delivery areas and `/quotes`, stage 8a-1 (Issue #163, backend only): see `backend/CLAUDE.md`. The site does not
  call them yet. Saved ready-made boxes keep their old price until stage 8c (Issue #165).
- Guest orders and admin order endpoints, stage 8a-2 (Issue #164, backend only): see `backend/CLAUDE.md`. No screen
  uses them yet: the panel is stage 8b, the checkout 8c.
- Order rate limits (Issue #168, owner's decision): typing mistakes use up none of the 20 attempts; 3 orders per
  phone and 10 per address in 10 minutes, 60 requests of any kind.
- Admin delivery and orders screens, stage 8b: `/admin/delivery-areas` (admins only: fee, order, show and hide,
  the server's reason for the last active area in the shared dialog; a new area starts with the settings' default
  fee) and `/admin/orders` (admins and staff: status, date and text filters in the address, details with the order's
  own thumbnails or a square with the name, status changes sending `from`, back and reopen for admins with a reason,
  internal notes, an A4 invoice and a delivery slip without prices, both without notes or staff names). Dates show in
  Asia/Hebron (`lib/format.ts`). Slugs of boxes, occasions and builder options are read only once saved, and the
  server refuses a change (422).
- Checkout, confirmation and cart, stage 8c (Issues #165, #103): `/:lang/checkout` and `/order-confirmed` are lazy,
  their words in `i18n/checkout.ts` (not in the dictionaries) and their requests in `lib/checkout.ts`. Only slugs,
  quantities and typed texts are sent; the server prices (`/quotes` from the checkout only). The same details keep
  the same `Idempotency-Key`, also after a reload; typed details stay in memory, never in storage; the receipt is in
  `sessionStorage` without personal data. `problems`, `price_changed` and 429 go to the shared dialog. Saved
  ready-made boxes take the new price, and a gone or sold-out one stays, marked, and blocks checkout. The footer says
  "delivery from X"; the cart's total leaves the fee to checkout. The trial notice is on the cart, checkout,
  confirmation and contact form, not site-wide (the home hero is sized to the screen).
- Order notification, stage 9a (Issue #102, backend): `OrderNotifier` with `log` and `telegram` drivers
  (`backend/CLAUDE.md`). The message is brief (no personal data) by default. **`ORDER_NOTIFIER_DETAIL=full` is not to
  be switched on before the owner has reviewed it**: it sends customers' data to a third party's servers. The token
  lives in `.env` only. The panel shows it in stage 9b.
- Notifications in the panel, stage 9b (Issue #176): the orders list shows the latest notification and filters by
  it; the order has every try, "send again" through the shared dialog, and a warning when one waits over 10 minutes.
  The `log` channel says it reached nobody.

Phase 1 pages are complete.
