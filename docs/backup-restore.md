# Backup and restore

Back up **both** of these, together:

1. **The database** (`pgdata` volume): every account, setting, enrolment and piece of progress.
2. **The data volume** (`appdata`, mounted at `/data`), especially `/data/secrets/encryption.key`. Without
   it, encrypted integration secrets (future notification credentials) can't be decrypted. If you set
   `CERTFORGE_ENCRYPTION_KEY` in `.env` instead, back up `.env` securely.

Also keep your `.env`. It holds `BETTER_AUTH_SECRET`; if that changes, everyone is signed out but no data
is lost.

## Database backup

```bash
docker compose exec -T db pg_dump -U certforge -d certforge --format=custom > certforge-$(date +%F).dump
```

A logical dump taken this way is consistent while the app is running.

## Data volume backup

```bash
docker run --rm -v certforge_appdata:/data -v "$PWD":/backup alpine \
  tar czf /backup/certforge-data-$(date +%F).tgz -C /data .
```

Store backups off the host, and protect them: they contain password hashes and the encryption key.

## Restore (to a fresh host or after data loss)

```bash
docker compose up -d db
docker compose exec -T db pg_restore -U certforge -d certforge --clean --if-exists < certforge-YYYY-MM-DD.dump
docker run --rm -v certforge_appdata:/data -v "$PWD":/backup alpine tar xzf /backup/certforge-data-YYYY-MM-DD.tgz -C /data
docker compose up -d
```

Restore into the **same or a newer** CertForge version. The `migrate` service then applies any newer
migrations.

> **Status:** these commands follow standard PostgreSQL and Docker practice but have not yet been run
> against a CertForge Docker deployment (see the deployment status note). Test a restore before you
> depend on it.
