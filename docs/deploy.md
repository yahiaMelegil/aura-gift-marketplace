# Deployment guide

The project is a personal, non-commercial portfolio piece (see the Hosting decision in `CLAUDE.md`).

| Part | Where | Address |
|---|---|---|
| Frontend (SPA) | Vercel Hobby | `https://<project>.vercel.app` |
| Backend (API) | Oracle Always Free VM, Docker Compose | `https://<name>.duckdns.org` |

Order for a first deployment: the backend (steps 1 to 6), then the frontend on Vercel, then put the frontend's
addresses back into the backend settings.

## Backend on an Oracle Always Free server

You do every step here yourself. Commands marked **on your computer** run in the project folder (WSL); the others run
on the server after `ssh`. Replace `SERVER` with the server's public IP and `NAME` with your DuckDNS name.

What runs there (`deploy/compose.prod.yml`): MySQL, PHP-FPM with the code inside the image, a queue worker, the
scheduler, and Caddy, which gets and renews the HTTPS certificate with the DNS-01 challenge. Everything that must
survive a release is outside it: `/opt/aura/.env` and the Docker volumes (database, pictures, certificate).

### 0. Try it on your computer first (optional, a few minutes)

```bash
deploy/rehearse.sh
```

It builds the production images, starts them without a certificate, checks them, then backs up, destroys and restores.
It uses ports 8088 and 8443 and removes everything it created.

### 1. Create the server (Oracle Cloud console)

1. **Compute → Instances → Create instance.**
2. Image: **Canonical Ubuntu 24.04** (not "Minimal"). Shape: **Ampere, VM.Standard.A1.Flex**, with 2 OCPUs and 12 GB
   (the Always Free allowance when this was written; check the console's "Always Free-eligible" label).
3. Keep "assign a public IPv4 address" and upload **your** SSH public key (`cat ~/.ssh/id_ed25519.pub`; create one
   with `ssh-keygen -t ed25519` if you have none).
4. Create. If Oracle answers "out of capacity", try another availability domain or try again later.
5. Recommended: **Networking → Reserved public IPs**, and give the instance a reserved address, so a rebuilt server
   can keep it.

Always Free instances that stay idle for 7 days can be reclaimed. That is why this guide can rebuild everything.

### 2. Open the ports

In the instance's subnet, open the **security list** and **Add Ingress Rules**, each with Source `0.0.0.0/0`:

| Protocol | Destination port | For |
|---|---|---|
| TCP | 443 | HTTPS |
| TCP | 80 | redirect to HTTPS |
| UDP | 443 | HTTP/3 (optional) |

Port 22 (SSH) is open by default. Ubuntu images on Oracle also have their own firewall rules. Ports published by
Docker normally get past them; if step 6 works on the server but not from your computer, see Troubleshooting.
**Do not use `ufw`** on these images (Oracle warns it can stop the instance from booting).

### 3. Point a DuckDNS name at the server

1. Sign in at https://www.duckdns.org and add a name (`NAME.duckdns.org`).
2. Put the server's public IP in its **current ip** box and press **update ip**.
3. Copy your **token** from the top of the page. It is a secret: you type it once on the server, nowhere else.

### 4. Install Docker

**On your computer:**

```bash
scp deploy/server-setup.sh ubuntu@SERVER:/tmp/ && ssh -t ubuntu@SERVER 'bash /tmp/server-setup.sh'
```

It installs Docker from Docker's repository and creates `/opt/aura`. Your user joins the `docker` group, which is as
powerful as root on that server.

### 5. Create the server's settings

**On your computer**, send the two small files the script needs, then run it on the server:

```bash
scp deploy/init-env.sh deploy/lib.sh deploy/env.example ubuntu@SERVER:/tmp/
```

```bash
ssh -t ubuntu@SERVER 'bash /tmp/init-env.sh'
```

It asks for the DuckDNS name, an email for the certificate, the token (hidden) and the frontend address (if you do not
have it yet, type `https://example.invalid` and change it later). The database passwords and `APP_KEY` are random and
written only to `/opt/aura/.env`.

**Keep a private copy of that file** (a password manager is a good place). With it, a rebuilt server gets the same
keys and settings back:

```bash
scp ubuntu@SERVER:/opt/aura/.env ~/aura-server.env && chmod 600 ~/aura-server.env
```

### 6. First deployment

**On your computer** (only committed files are sent):

```bash
deploy/push.sh ubuntu@SERVER
```

The first build takes a while because the images are built on the server. It ends with `release ... is up`. Then:

```bash
curl https://NAME.duckdns.org/api/v1/health
```

The certificate arrives within a minute or two of the first start. If the request fails, look at
`/opt/aura/current/deploy/compose.sh logs web` on the server.

Create your admin account (it asks for name, email and a password of at least 12 characters):

```bash
ssh -t ubuntu@SERVER '/opt/aura/current/deploy/compose.sh exec app php artisan admin:create'
```

Now create the Vercel project (below) with `VITE_API_URL=https://NAME.duckdns.org/api/v1`, put its addresses in
`/opt/aura/.env`, and run `deploy/push.sh` again (or `/opt/aura/current/deploy/compose.sh up -d`). Finally open
`https://<project>.vercel.app/admin` and sign in.

## Deploying again

By hand, from your computer: `git pull`, then `deploy/push.sh ubuntu@SERVER`. A release builds, backs up the database
and pictures, migrates, restarts and checks `/api/v1/health`.

### From GitHub (optional)

`.github/workflows/backend-deploy.yml` does the same over SSH. It runs when backend files reach `main` (a release),
or by hand: **Actions → Backend deploy → Run workflow** (choose `develop` while this is a trial). Until the secrets
exist it does nothing.

Create a separate key only for it, **on your computer** (the last command below records the server's identity; run it
from a network you trust):

```bash
ssh-keygen -t ed25519 -N '' -C github-deploy -f ~/.ssh/aura_deploy
```

```bash
ssh-copy-id -f -i ~/.ssh/aura_deploy.pub ubuntu@SERVER
```

Then add the four secrets yourself (never paste them in a chat):

```bash
gh secret set DEPLOY_HOST --body SERVER
```

```bash
gh secret set DEPLOY_USER --body ubuntu
```

```bash
gh secret set DEPLOY_SSH_KEY < ~/.ssh/aura_deploy
```

```bash
ssh-keyscan -t ed25519 SERVER | gh secret set DEPLOY_KNOWN_HOSTS
```

After a rebuilt server, set `DEPLOY_HOST` (if the address changed) and `DEPLOY_KNOWN_HOSTS` again.

### Going back to an earlier release

On the server, `ls /opt/aura/releases` shows them. Migrations are not undone.

```bash
bash /opt/aura/releases/<release>/deploy/release.sh <release>
```

## Backups

On the server, a daily backup at 03:00 UTC (database and pictures, kept 14 days in `/opt/aura/backups`):

```bash
(crontab -l 2>/dev/null; echo '0 3 * * * /opt/aura/current/deploy/backup.sh >> /opt/aura/backups/backup.log 2>&1') | crontab -
```

**A backup on the server is lost with the server.** Copy them to your computer regularly:

```bash
deploy/pull-backups.sh ubuntu@SERVER
```

Restore (on the server; it asks first and backs up what is there):

```bash
/opt/aura/current/deploy/restore.sh /opt/aura/backups/db-STAMP.sql.gz /opt/aura/backups/media-STAMP.tar.gz
```

## Rebuilding from nothing

You need: your copy of `.env`, the last backup on your computer, and this repository.

1. Steps 1 to 4 (the reserved IP, if you have one, goes to the new instance; otherwise update DuckDNS).
2. Put the settings back:

```bash
scp ~/aura-server.env ubuntu@SERVER:/opt/aura/.env && ssh ubuntu@SERVER 'chmod 600 /opt/aura/.env'
```

3. Deploy:

```bash
deploy/push.sh ubuntu@SERVER
```

4. Send the newest backup and restore it:

```bash
scp ~/aura-backups/db-STAMP.sql.gz ~/aura-backups/media-STAMP.tar.gz ubuntu@SERVER:/opt/aura/backups/
```

```bash
ssh -t ubuntu@SERVER '/opt/aura/current/deploy/restore.sh /opt/aura/backups/db-STAMP.sql.gz /opt/aura/backups/media-STAMP.tar.gz'
```

5. Add the cron line again, and the `DEPLOY_KNOWN_HOSTS` secret if you use the workflow.

A new server asks Let's Encrypt for a new certificate. Let's Encrypt limits how often it issues the same one, so do not
rebuild many times in one week.

## Troubleshooting

On the server, `/opt/aura/current/deploy/compose.sh ps` and `... logs --tail 100 web app`.

- **No certificate:** check the token and name in `/opt/aura/.env`, then `compose.sh up -d` again and read `logs web`.
- **Works on the server, not from outside:** check the security list, then the instance's firewall
  (`sudo iptables -L INPUT -n --line-numbers`). To accept HTTPS, insert a rule above the final REJECT and save it:
  `sudo iptables -I INPUT <line> -p tcp --dport 443 -j ACCEPT && sudo netfilter-persistent save` (same for 80).
- **The admin panel cannot reach the API:** the browser console shows a CORS error; fix `CORS_ALLOWED_ORIGINS` or the
  pattern in `/opt/aura/.env`, then `compose.sh up -d`.
- **Disk filling up:** `docker image ls`, then `docker image prune -a` and `docker builder prune`.

## The owner's notification of a new order (Telegram)

Without this the notification of every order shows as failed ("not configured") in the panel; orders themselves are
not affected. The token is a password: it goes in `/opt/aura/.env` (on your computer: `backend/.env`) and nowhere
else, never in Git, an issue, a chat or a screenshot.

1. In Telegram open **@BotFather**, send `/newbot`, and give a name and a username ending in `bot`. BotFather
   gives the token.
2. Put it in the settings file as `TELEGRAM_BOT_TOKEN=`.
3. From your own account open the new bot, press **Start** and send it any message. A bot cannot write to someone who
   has not written to it first.
4. Apply the settings and ask for your chat id; the command uses the token from the file, so it is never typed into a
   browser or a command line. Telegram keeps a message for this at most 24 hours.

   ```bash
   /opt/aura/current/deploy/compose.sh up -d
   ```

   ```bash
   /opt/aura/current/deploy/compose.sh exec app php artisan notify:telegram-chats
   ```

5. Set `TELEGRAM_CHAT_ID=` to the number of your private chat and `ORDER_NOTIFIER=telegram`, apply again with
   `compose.sh up -d`, and send a test message:

   ```bash
   /opt/aura/current/deploy/compose.sh exec app php artisan notify:test
   ```

On your computer: fill `backend/.env`, then `docker compose up -d web queue scheduler`,
`docker compose restart queue scheduler`, and `docker compose exec api php artisan notify:telegram-chats` /
`notify:test`.

If the token may have leaked, send `/token` to BotFather for a new one and replace it. No webhook is used; if one was
ever set on the bot, Telegram will not list its chats until it is removed.

**What the message holds.** `ORDER_NOTIFIER_DETAIL=brief` (the default) names nobody: order number, date, total, number
of lines, area and a link to the panel. `full` adds names, phone numbers, addresses and card texts: **do not switch it
on before the owner has reviewed it.** That customer data then goes to, and stays on, a third party's servers
(Telegram).

## Frontend on Vercel

### Create the project (once, in the Vercel dashboard)

1. **Add New → Project**, import the GitHub repository.
2. **Root Directory:** `frontend`. Framework preset: **Vite**. Keep the build command and output (`dist`).
3. **Settings → Build and Deployment → Node.js Version:** 24 (the version CI uses).
4. **Settings → Environments → Production → Branch Tracking:** `develop` while this is a trial. Change it to `main`
   with the first release.
5. Add the environment variable below, then **Deploy**.

Everything else is in `frontend/vercel.mjs` (built by `scripts/vercel-config.mjs`): the fallback to `index.html` for deep links, the headers of `/admin`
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

### Content snapshot

Every production build puts the public content (`/site`, `/products`, `/occasions`, `/builder`, `/home` and the shown
`/pages/{key}`) into `index.html`, so the first paint already shows it (`frontend/scripts/content-snapshot.mjs`). Each step is used only when the one before
fails, and none of them fails the build:

1. The API at `VITE_API_URL` (`SNAPSHOT_API_URL` overrides it for the build alone).
2. The snapshot inside the page published now, only when its `schema_version` matches. Vercel gives its address as
   `VERCEL_PROJECT_PRODUCTION_URL` (`SNAPSHOT_PUBLISHED_URL` overrides it).
3. No snapshot: the built-in content.

**The published content may then be older than the admin panel**, and with step 3 older than what was published
before. The build log says which step was used, why, and the snapshot's `generated_at` (lines starting with
`[content snapshot]`). Visitors' browsers still ask the API 2 s after the page loads.

Before the first deployment check in the Vercel project:

- **Enable access to System Environment Variables** is on (Environment Variables page).
- The production address opens without signing in (**no Deployment Protection** on it), or step 2 cannot read it.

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

The policy on `/admin` only **reports** for now. Its `connect-src` and `img-src` name the origin of `VITE_API_URL`,
read when Vercel builds, so set that variable before the first deployment. The uploaded pictures must be served from
the same origin (`MEDIA_BASE_URL` on the server). Before enforcing it (Issue #89), look at the reports, then rename the
header in `scripts/admin-headers.mjs`.

### Rebuild policy when content changes

Not built yet (there is no editable content yet, Issue #107). The rule it will follow:

- A content change does not rebuild at once. Changes are **batched for 2 minutes**, then the backend calls one Vercel
  **deploy hook**.
- **Daily cap: 20 rebuilds** (an environment setting). After it, changes still show through the API; the build
  snapshot catches up the next day. Vercel's own limits are higher (100 deployments a day on Hobby, 60 hook calls an
  hour), so the cap leaves room for code deployments.
- The hook's address is a secret: it lives only in the server's `.env`.
