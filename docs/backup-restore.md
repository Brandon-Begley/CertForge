# Backup and restore

CertForge keeps everything that matters in two places:

1. **The database** (`pgdata` volume): every account, setting, enrolment and piece of progress.
2. **The data volume** (`appdata`, mounted at `/data`), especially `/data/secrets/encryption.key`. Without
   it, encrypted notification credentials can't be decrypted. If you set `CERTFORGE_ENCRYPTION_KEY` in `.env`
   instead, back up `.env` securely.

Also keep your `.env`. It holds `BETTER_AUTH_SECRET`; if that changes, everyone is signed out but no data
is lost.

## Automatic backups (the `backup` service)

The standard `docker-compose.yml` runs a small `backup` service (a shell loop in the same PostgreSQL image as
the database, so `pg_dump` always matches the server; it uses a few MB of memory). Every day at
`CERTFORGE_BACKUP_TIME` (HH:MM, **UTC**, default `03:30`) it writes one backup set to the `backups` volume:

| File | Contents |
|---|---|
| `certforge-<date>T<time>Z.dump` | `pg_dump --format=custom` of the whole database |
| `certforge-<date>T<time>Z-data.tgz` | the data volume, including `secrets/encryption.key` (if `CERTFORGE_ENCRYPTION_KEY` is set in `.env` instead, the key is not here: keep a copy of `.env`) |

It keeps the newest `CERTFORGE_BACKUP_KEEP` sets (default 14) and deletes older ones. A failed run leaves no
partial files and is shown on the admin page.

**Admin → Backups** lists the sets, downloads either file (each download is recorded in the audit log) and
has **Back up now**. The page warns when the last backup failed or is more than two days old.

**Keep a copy somewhere else.** Backups on the same machine don't survive that machine's disk failing.
Either download them from the admin page now and then, or put the `backups` volume on another disk or a NAS
mount by replacing it in `docker-compose.yml`:

```yaml
volumes:
  backups: { driver: local, driver_opts: { type: none, o: bind, device: /mnt/nas/certforge } }
```

Both files are sensitive: the dump holds password hashes, the archive holds the encryption key. Store them
privately.

Each person can also download their own data (Settings → Your data) as JSON. That is a personal export,
not a server backup: it can't be restored into CertForge.

## Restore

On the same server, or a fresh one with the same `.env`, in the CertForge folder. Restore into the **same
or a newer** CertForge version; the `migrate` service applies any newer migrations on start.

```bash
docker compose up -d db
docker compose stop web worker backup
docker compose exec -T db pg_restore -U certforge -d certforge --clean --if-exists < certforge-YYYY-MM-DDTHHMMZ.dump
docker run --rm -v certforge_appdata:/data -v "$PWD":/backup alpine \
  sh -c 'tar xzf /backup/certforge-YYYY-MM-DDTHHMMZ-data.tgz -C /data && chown -R 1000:1000 /data'
docker compose up -d
```

Tested 2026-12-20 on the reference deployment: a backup made by the service restored into a scratch database
with all 38 tables and identical row counts (users, answers, packs, questions, flashcard reviews).

`--clean --if-exists` replaces what is in the database with the backup. The `chown` keeps the data volume
readable by the app (it runs as user 1000).

## Manual backup

Without the backup service (for example an older compose file):

```bash
docker compose exec -T db pg_dump -U certforge -d certforge --format=custom > certforge-$(date +%F).dump
docker run --rm -v certforge_appdata:/data -v "$PWD":/backup alpine \
  tar czf /backup/certforge-data-$(date +%F).tgz -C /data .
```

A dump taken this way is consistent while the app is running.
