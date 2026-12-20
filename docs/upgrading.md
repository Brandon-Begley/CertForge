# Upgrading

1. Read `CHANGELOG.md` for the target version.
2. Take a backup: Admin → Backups → Back up now (or see `docs/backup-restore.md`).
3. Built from source: update the code and run `docker compose up -d --build`. Published images: set
   `CERTFORGE_IMAGE_TAG` if you pin a version, then `docker compose -f docker-compose.images.yml pull` and
   `... up -d`.
   The `migrate` service applies database migrations before `web` and `worker` start. If a migration
   fails, they don't start, and the error is in `docker compose logs migrate`.

Rules the project follows:

- Migrations only move forward, and they run inside a transaction where PostgreSQL allows it.
- Bundled certification packs update by stable ID: progress on unchanged objectives is kept, and removed
  objectives are retired, not deleted.
- A new exam revision (for example N10-010) arrives as a **separate** certification. Progress is never
  merged across exam revisions; you choose when to switch.
- Downgrading the application is not supported. Restore the backup taken before the upgrade instead.
