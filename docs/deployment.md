# Deploying CertForge

> **Status:** the default `docker compose up -d --build` has been built and run once on **amd64**, in a
> Debian 13 Proxmox LXC created with `deploy/proxmox/create-ct.sh` (Docker 29 / Compose v5, 2026-12-17).
> Migrations, the setup gate, health check, worker pack sync and a restart all worked. **arm64 has not been
> built yet**, and the full E2E suite has not been run against a Docker deployment. Please report problems.

## Requirements

- Docker Engine 24+ with Compose v2, on amd64 or arm64 (for example a Proxmox VM or LXC with nesting, a
  Raspberry Pi 4/5 with a 64-bit OS, or a NAS that runs Docker).
- About 1 GB RAM for web, worker and PostgreSQL combined, and 2 GB disk plus your data.
- HTTPS in front of it (reverse proxy or Tailscale Serve) for anything beyond local testing. Secure
  cookies, PWA install and Web Push all require HTTPS.

## Quick start

```bash
git clone <your fork or the project repository> certforge && cd certforge
cp .env.example .env
# Fill in the three required values:
#   CERTFORGE_URL=https://certforge.example.com
#   BETTER_AUTH_SECRET=$(openssl rand -base64 32)
#   POSTGRES_PASSWORD=$(openssl rand -hex 24)
docker compose up -d --build
```

Open `CERTFORGE_URL` and create the administrator with a username and password (email is optional). The
setup page works only while no administrator exists, and there is no default password. Because the first
visitor becomes the administrator, finish setup before the instance is reachable by people you don't trust.
If that isn't possible (for example it is on the internet from the start), set `CERTFORGE_SETUP_TOKEN` in
`.env` (16+ characters) and the setup page will also ask for it.

### Without building: published images

**Quickest:** `curl -fsSL https://raw.githubusercontent.com/Brandon-Begley/CertForge/main/deploy/install.sh | sh -s -- <your URL>`
downloads `deploy/docker-compose.images.yml` as `./certforge/docker-compose.yml`, writes `.env` with new
random secrets (only if there is no `.env` yet), pulls and starts. Read the script first if you like: it is
short. The manual steps below do the same thing.

Every commit on `main` that passes CI (type checks, unit and integration tests, the end-to-end suite and both
Docker builds) is published as multi-arch images (linux/amd64 and linux/arm64) on GitHub's container
registry: `ghcr.io/brandon-begley/certforge-web`, `-worker`, `-migrate` and `-backup`. Tag `edge` follows
`main`; `sha-<commit>` pins one build; version tags (`0.2.0`, `0.2`, `latest`) appear once releases are made.

```bash
mkdir certforge && cd certforge
curl -fsSLO https://raw.githubusercontent.com/Brandon-Begley/CertForge/main/deploy/docker-compose.images.yml
curl -fsSL -o .env https://raw.githubusercontent.com/Brandon-Begley/CertForge/main/.env.example
# fill in the three required values in .env, then:
docker compose -f docker-compose.images.yml up -d
```

To update: `docker compose -f docker-compose.images.yml pull && docker compose -f docker-compose.images.yml up -d`.
`CERTFORGE_IMAGE_TAG` in `.env` pins a version. Take a backup first (Admin → Backups → Back up now).

What runs:

| Service | Role | Exposed |
|---|---|---|
| `db` | PostgreSQL 18 | Internal network only; **no host port** |
| `migrate` | Applies database migrations, then exits | No |
| `web` | Next.js server on port 3000 | `127.0.0.1:3000` by default (`CERTFORGE_BIND`, `CERTFORGE_PORT`) |
| `worker` | Background jobs (heartbeat, pack sync, reminders, maintenance, optional catalog check) | No |
| `backup` | Daily database + data backups ([backup-restore.md](backup-restore.md)) | No |

Volumes: `pgdata` (database), `appdata` (`/data`: the generated encryption key) and `backups`.

## Reverse proxy

The proxy must **set** the client IP header and not merely pass through what the client sent, because
sign-in rate limiting relies on it.

**Caddy** (sets X-Forwarded-For from the real client by default):

```
certforge.example.com {
  reverse_proxy 127.0.0.1:3000
}
```

**nginx:**

```nginx
location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-For $remote_addr;   # set, don't append
  proxy_set_header X-Forwarded-Proto $scheme;
  client_max_body_size 30m;                         # pack uploads
}
```

Behind Cloudflare (Tunnel or proxy), set `CERTFORGE_CLIENT_IP_HEADER=cf-connecting-ip`. If your proxy
appends to X-Forwarded-For, list the proxy's address in `CERTFORGE_TRUSTED_PROXIES`.

Don't publish port 3000 directly to the internet. Without a proxy a client can forge its IP header; a
per-account sign-in limit (10 failures per 15 minutes) still applies, but the per-IP limit can be bypassed.

## Tailscale

For a private, tailnet-only instance, run `tailscale serve --bg --https=443 http://127.0.0.1:3000` on the
host and set `CERTFORGE_URL=https://<machine>.<tailnet>.ts.net`. Nothing is exposed publicly, and you
still get HTTPS.

In an **unprivileged LXC container** there is no `/dev/net/tun`. Run Tailscale in userspace mode instead
(`FLAGS="--tun=userspace-networking"` in `/etc/default/tailscaled`); `tailscale serve` works the same, and
no change on the Proxmox host is needed.

## Pack catalog

**Administration → Add a certification** lists packs from a catalog and installs one with a click. The
server downloads the archive, checks its SHA-256 against the catalog, then validates it exactly like an
upload. Nothing is fetched until an administrator opens that page, and no information about the instance
or its users is sent.

New certifications and pack updates arrive through the catalog without updating CertForge itself. On the
same page an administrator can turn on a **daily check** (04:41 UTC; administrators get a notification when
something new appears) and, separately, **install updates automatically** for packs already installed.
Both are off by default. New certifications are never installed automatically, and progress is kept on
update (objectives are matched by stable ID).

- `CERTFORGE_CATALOG_URL` (empty): the CertForge project's catalog,
  `https://raw.githubusercontent.com/Brandon-Begley/CertForge/main/catalog/index.json`.
- `CERTFORGE_CATALOG_URL=off`: no catalog; uploads and bundled packs still work.
- Your own catalog: run `pnpm packs:catalog <packsDir> <outDir>`, host `<outDir>` on any HTTPS server and
  point `CERTFORGE_CATALOG_URL` at its `index.json`. Archives must be on the same server as the index;
  redirects are not followed.

## Notifications

Nothing needs configuring for the in-app inbox, ntfy.sh, Discord, Slack, Telegram or webhooks. Learners add
their own channels under Settings → Notifications; the worker sends reminders.

- **Browser push** needs HTTPS (a reverse proxy or Tailscale Serve). On iPhone/iPad, learners first add
  CertForge to the Home Screen. Push keys are generated automatically and stored encrypted.
- **Email** needs an SMTP server: Admin → Notifications. The password is encrypted with the instance key.
- **Self-hosted ntfy, Gotify or Home Assistant on your LAN or tailnet:** CertForge refuses private addresses
  by default (so a learner can't use a webhook to probe your network). Allow specific hosts under
  Admin → Notifications → Network rules.
- Back up the encryption key (`data/secrets/encryption.key` in the `appdata` volume, or
  `CERTFORGE_ENCRYPTION_KEY`): without it, saved channels and SMTP settings can't be decrypted.

## Proxmox notes

- **VM:** any Debian or Ubuntu VM with Docker works.
- **LXC:** use an unprivileged Debian container with `nesting=1` (and `keyctl=1` if Docker requires it).
  Keep the volumes on storage that your backups include.

## Configuration reference

See `.env.example`. Everything is environment variables; there are no hidden defaults for secrets.

## Account recovery

Shell access to the host is the recovery path. There is deliberately no web endpoint for it:

```bash
docker compose run --rm migrate pnpm --dir /src admin:recover <username-or-email> [--make-admin] [--unban]
```

The command prints a one-time temporary password, signs out all of that account's sessions, and records
the action in the audit log.
