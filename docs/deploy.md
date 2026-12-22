# Deployment guide

The project is a personal, non-commercial portfolio piece (see the Hosting decision in `CLAUDE.md`).

| Part | Where | Address |
|---|---|---|
| Frontend (SPA) | Vercel Hobby | `https://<project>.vercel.app` |
| Backend (API) | Oracle Always Free VM, Docker Compose | `https://<name>.duckdns.org` |

Order for a first deployment: the backend first (the frontend needs its address), then the frontend, then put the
frontend's addresses back into the backend settings.

## Frontend on Vercel

### Create the project (once, in the Vercel dashboard)

1. **Add New → Project**, import the GitHub repository.
2. **Root Directory:** `frontend`. Framework preset: **Vite**. Keep the build command and output (`dist`).
3. **Settings → Build and Deployment → Node.js Version:** 24 (the version CI uses).
4. **Settings → Environments → Production → Branch Tracking:** `develop` while this is a trial. Change it to `main`
   with the first release.
5. Add the environment variable below, then **Deploy**.

Everything else is in `frontend/vercel.json`: the fallback to `index.html` for deep links, the headers of `/admin`
and the Ignored Build Step.

### Environment variables

| Name | Environments | Value |
|---|---|---|
| `VITE_API_URL` | Production and Preview | `https://<name>.duckdns.org/api/v1` |

It is written into the public JavaScript at build time, so it is **not a secret**, and changing it needs a new
deployment. Never put a secret in a variable that starts with `VITE_`.

### Ignored Build Step

`frontend/scripts/vercel-ignore.sh` skips a build when nothing under `frontend/` changed since the branch's last
successful deployment. It builds on a first deployment, on a redeploy of the same commit (which is how a deploy hook
rebuilds after a content change) and whenever it cannot tell.

### Let the backend accept the frontend

In the server's `.env` (see below), with the names Vercel shows for your project:

```bash
CORS_ALLOWED_ORIGINS=https://<project>.vercel.app
CORS_ALLOWED_ORIGIN_PATTERNS=#^https://<project>-(git-[a-z0-9-]+|[a-z0-9]{9})-<scope>\.vercel\.app$#
FRONTEND_URL=https://<project>.vercel.app
```

- `<scope>` is your account or team slug, the last part of a preview address. **Never** allow all of `*.vercel.app`:
  anyone can publish there.
- Vercel's preview addresses are `<project>-<9 characters>-<scope>` and `<project>-git-<branch>-<scope>`. A long
  branch name can be cut by Vercel so that it no longer ends with the scope; such a preview is refused. Use the other
  address of the same deployment.

### Content-Security-Policy

The policy on `/admin` only **reports** for now and names no API address. Before enforcing it, follow the three steps
in Issue #89 (add the API origin to `connect-src` in `vercel.json` and `scripts/admin-headers.mjs`, look at the
reports, then rename the header).

### Rebuild policy when content changes

Not built yet (there is no editable content yet, Issue #107). The rule it will follow:

- A content change does not rebuild at once. Changes are **batched for 2 minutes**, then the backend calls one Vercel
  **deploy hook**.
- **Daily cap: 20 rebuilds** (an environment setting). After it, changes still show through the API; the build
  snapshot catches up the next day. Vercel's own limits are higher (100 deployments a day on Hobby, 60 hook calls an
  hour), so the cap leaves room for code deployments.
- The hook's address is a secret: it lives only in the server's `.env`.
