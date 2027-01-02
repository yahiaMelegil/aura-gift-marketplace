# CLAUDE.md — AURA backend (Laravel API + admin panel)

Read the root CLAUDE.md first (git workflow, safety rules, visual-approval rule). This file adds backend rules.
If anything here conflicts with a request, stop and ask.

## Scope
Laravel REST API (`/api/v1`) + admin panel. Everything that is CONTENT or DATA is managed from the admin panel:
text, images, prices, products, builder options, occasions, home sections (order and visibility), menus,
pages (about, contact, privacy, terms, returns), site settings, delivery regions, orders.
Design, layout and motion stay in the frontend code. Fixed-count layouts (3 hero scenes, 3 featured, 3 steps)
keep a fixed count: admin edits content, never the count (validate it).

## Stack
- Laravel (latest stable), PHP in Docker, MySQL, Pest for tests, Laravel Pint for style.
- Admin panel: part of the frontend SPA under `/admin` (React, lazy-loaded route chunk, never in the public bundle).
  The backend only exposes an admin API under `/api/v1/admin/*`. No Filament, no server-rendered admin.
- Queue: database driver at first (worker container), Redis later if needed.
- Media: spatie/laravel-medialibrary with WebP conversions (sizes tuned for the frontend: hero 720/1200/1672,
  cards 600, logo 480). Never serve original uploads to the public site.
- Translatable fields: JSON columns (spatie/laravel-translatable), keys `ar` and `en`. Every editable text has both.
- Everything runs through Docker (`docker compose`). No host PHP/Composer.

## API rules
- Versioned under `/api/v1`, JSON only, API Resources for every response, Form Requests for every input.
- Public read endpoints are cacheable (ETag/Cache-Control), so the frontend can render fast and revalidate.
  The hero/home payload must be small and fast: the frontend's mobile LCP budget depends on it.
- Contract first: keep an OpenAPI file in `backend/docs/`; the frontend builds types from it.
- Errors: consistent shape, translated messages (Accept-Language ar/en), proper HTTP codes, 422 with field errors.
- CORS only for approved frontend domains; HTTPS only in production.
- Rate limiting on every public write endpoint (orders, contact form, login).
- Admin API (`/api/v1/admin/*`): one resource controller per entity (list with pagination/search/filter, show,
  create, update, delete), bilingual payloads (`{ar, en}`), `is_visible` toggles, a `reorder` endpoint for
  every sortable entity, and image upload endpoints (multipart, validated, converted to WebP variants).
  Fixed-count layouts (3 hero scenes, 3 featured, 3 steps) are validated server-side: content is editable,
  the count is not. The admin API contract lives in the same OpenAPI file as the public one.

## Money and orders (critical)
- Currency ILS. Store money as integers in agorot (price * 100). Format only in the frontend.
- NEVER trust prices, totals, delivery fees or capacity from the client. Recompute everything on the server.
- Order flow: `POST /quotes` (server prices a cart/builder box, validates capacity and availability, returns totals)
  then `POST /orders` (guest checkout, cash on delivery only).
- Builder rule: items count must EQUAL the chosen box capacity exactly (sum of item slots). Reject otherwise.
- Order items are SNAPSHOTS (name, price, options at order time). Later product edits never change past orders.
- Delivery: regions table with a price per region (default 25 ILS), free-shipping threshold (default 500 ILS) in settings.
- Order statuses: new, confirmed, preparing, out_for_delivery, delivered, cancelled. Every change is logged.
- Invoice: full detailed invoice always visible in the admin panel (and printable). WhatsApp is a notification on top.

## WhatsApp notification
- The order is saved FIRST. Sending is a queued job with retries and a stored status (pending, sent, failed + error).
- A failed WhatsApp send must never fail or delay the order response.
- Provider is an interface (`OrderNotifier`) so it can be swapped. Before choosing a provider, verify current
  terms, cost and availability for our region, and report to the owner.
- Fallback: admin panel shows failed notifications with a "resend" action.

## Security
- No secrets in git. `.env` is local; production secrets via the server environment. Provide `.env.example` only.
- Validate and sanitize all input. Uploads: allow-list mime types, size limits, re-encode images.
  SVG uploads (logo) must be sanitized or rejected; never store raw user SVG.
- Admin: strong passwords, roles/permissions (at least admin and staff), login throttling, audit log of changes
  to orders and settings.
- Auth: Sanctum Personal Access Tokens (Bearer), because frontend and backend are on different domains.
  Admin login returns a token with ability `admin` (or `staff`), short expiry, logout revokes it, login is
  throttled. Every `/api/v1/admin/*` route requires `auth:sanctum` + ability check + a Policy. Customers are
  guests at launch (no accounts). Keep the auth surface (login/logout/me) portable to cookies later.
- Frontend side (reminder for the contract): strict CSP, no `dangerouslySetInnerHTML`, token kept out of URLs
  and logs, admin routes `noindex`.
- No raw SQL with user input. Mass-assignment protected. Policies on every admin resource.
- Contact-form messages are stored in the DB and shown in the admin inbox; they are never sent anywhere else
  unless the owner decides.

## Data rules
- Every table has timestamps; content tables have `is_visible` and `sort_order` where ordering/hiding applies.
- Soft deletes for products, occasions, pieces, pages (never lose data referenced by old orders).
- Seeders reproduce the current frontend content exactly (from `_reference/content-inventory.md`, local only),
  so the site looks identical after switching from mock data to the API.
- Migrations are forward-only in shared branches; never edit a merged migration, add a new one.
- Every address (API, media, frontend, CORS origins and origin patterns) comes from the environment, never from code.
  Media are stored as relative paths and turned into full URLs when the response is built.
- Customer text is plain text everywhere (admin panel, WhatsApp message); never HTML.
- Order numbers (`AURA-YYYY-NNNNNN`) come from `order_sequences` under a row lock and are covered by a test for
  concurrent orders and the change of year.
- Contact messages are deleted after 12 months by a scheduled command; orders are kept.

## Testing and CI
- Pest feature tests for every endpoint (success, validation, authorization), and unit tests for pricing and
  capacity rules. A bug fix starts with a failing test.
- CI (`backend-ci.yml`, path filter `backend/**`): Pint check, static analysis (Larastan), Pest, and an OpenAPI lint
  (Redocly or Spectral, run in Docker) on `backend/docs/openapi.yaml`, on every PR.
- Deploy to Oracle via GitHub Actions over SSH only when `backend/**` changed. Daily DB backups, tested restore.

## Working agreements
- One Issue and one branch per task, merge commits, branches kept, as in the root CLAUDE.md.
- Backend tasks have no visual approval step, but anything that changes the public API contract used by the
  frontend must be announced with the exact change before the frontend is touched.
- Report: result, PR link, CI status, what was NOT verified.

## Done so far
(Update this section when tasks merge.)

- Phase 0 design (Issues #86 and #88): `docs/backend-design.md` and `docs/openapi.yaml`, approved by the owner on
  2026-12-21 with changes, which are applied.
- Skeleton (Issue #72): Laravel 13 on PHP 8.4 in Docker, packages locked in `composer.lock`, health endpoint, CI.
  The framework tables (cache, jobs) and Sanctum's tokens table exist; the skeleton's own `users` migration and model
  were removed because the admin `users` table is created by the sign-in stage.
- Sign-in (Issue #96): admin/staff `users`, `audit_logs`, auth routes, token rules (8 hours, 1 hour idle, deleted on
  deactivation, role or password change), login limit, Policies, admin headers. First admin: `php artisan admin:create`. Lost password: `php artisan admin:reset-password`.
- Production and deploy (Issue #111): see `docs/deploy.md`. A change to `docker/prod` or `deploy/` must keep
  `deploy/rehearse.sh` passing.
- Settings, menu links and brand images (Issue #115). A change of public content must call `ContentVersion::bump()`.
- Catalog, stage 5a (Issue #130): `occasions`, `products`, `occasion_product`; gallery pictures as WebP crops (720, 600,
  480x360, 116x80); public `GET /products?occasion=` and `GET /occasions`; admin endpoints (staff read boxes and set
  availability only). A featured box cannot be hidden or deleted; an occasion with boxes cannot be deleted. The seeded
  boxes have no pictures: the site uses its own until one is uploaded.
- Occasions on the home page (show_on_home): only those with it are listed there; new ones have it. The catalog filter
  (stage 5c) lists the occasions with at least one visible box.
- Builder, stage 6a (Issue #141): `packagings`, `box_items`, `card_styles` (soft deletes), seeded with today's options;
  public `GET /builder`; admin CRUD, visibility, reorder and one picture per collection (admins only, replaced on a new
  upload). `Services/CustomBox` is the server's rule (sum of slots × quantity = capacity) and price, for quotes and
  orders. Pictures are `null` until uploaded. A replaced picture's file is deleted: an order must copy its thumbnail.
- The builder always has something to show: hiding or deleting the last visible packaging or card design answers 409
  `last_visible`. Pieces have no such rule.
- **Required in stage 8 (orders):** when an order is created, the thumbnail of each packaging, piece and card design is
  copied into the order's own files. A new upload deletes the old picture, so a path to the live media would break old
  orders.
- Stage 7b (Issue #150): pages, sections, section items, hero scenes and card notes. What each section holds is
  `app/Content/SectionRegistry.php`; only about, contact and the legal pages can be hidden; `{free_delivery}` is the
  only placeholder (`app/Rules/Placeholders.php`); 409 codes `fixed_items`, `item_limit`,
  `last_visible`. Items of a fixed-count section are not hidden or reordered (422). Models with pictures use `HasContentImages` (the conversions flag must stay a declared property).
  An occasion with card notes cannot be deleted. Run `node database/data/generate.mjs` (in Docker, repo root
  mounted) after changing those words in the frontend, before the first release only: seeding never overwrites.
- Delivery areas and quotes, stage 8a-1 (Issue #163): `delivery_areas` (demo areas at 25 ₪), public `GET
  /delivery-areas`, admin CRUD with visibility and reorder (admins only; the last active area stays, 409
  `last_visible`), `POST /quotes` (30 a minute, body up to 32 KB, `Services/Pricing`; messages follow
  Accept-Language; what is no longer offered answers 422 with `problems: [{line, field, reason}]`). Carts and orders
  name things by **slug**, so the slug of boxes and builder options is set once and never reused. `/settings` and
  `/site` also give `delivery_fee_from_agorot`; since 8c they no longer give `default_delivery_fee_agorot` (admin only).
- Orders, stage 8a-2 (Issue #164): `POST /orders` (required `Idempotency-Key`; the body's fingerprint is kept, so
  another body under the same key is 409 `idempotency_conflict`; a different total is 409 `price_changed`; limits
  in `config/orders.php`, (Issue #168): 60 requests,
  20 valid attempts and 10 orders per address, 3 orders per orderer phone, in 10 minutes; honeypot `website`; texts cleaned by `Support/PlainText`).
  Orders freeze names, prices, fee and area, and keep their own small pictures in `media/orders/` named by content.
  Numbers come from `order_sequences` (year of Asia/Hebron, `config/orders.php`). Admin: list, show, status (`from`
  must match; back or reopen is admin only with a note), notes. `OrderPlaced` fires after the save;
  `notification_status` is null until stage 9.
- Occasion slugs are set once like the other slugs carts name (Issue of stage 8b): a change is 422.
- Order notification, stage 9a (Issue #102): `app/Notifier`, `order_notifications` (a pending row is saved with the
  order, `SendOrderNotification` is queued after the commit with the row's id only, `notify:retry-pending` every 5
  minutes queues stuck ones), 5 tries, `config/order_notifications.php`. Only our own error codes are stored or logged:
  a provider's message or exception can hold the token. Tests fake HTTP (`Http::preventStrayRequests`).
  `ORDER_NOTIFIER_DETAIL=full` stays off until the owner reviews it. Admin: `notification_status`, `?notification=`,
  `POST /admin/orders/{id}/notifications/resend`.
