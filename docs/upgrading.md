# Upgrading

1. Read `CHANGELOG.md` for the target version.
2. Take a backup (`docs/backup-restore.md`).
3. Update the code or image tag (`CERTFORGE_VERSION` in `.env`) and run `docker compose up -d --build`.
   The `migrate` service applies database migrations before `web` and `worker` start. If a migration
   fails, they don't start, and the error is in `docker compose logs migrate`.

Rules the project follows:

- Migrations only move forward, and they run inside a transaction where PostgreSQL allows it.
- Bundled certification packs update by stable ID: progress on unchanged objectives is kept, and removed
  objectives are retired, not deleted.
- A new exam revision (for example N10-010) arrives as a **separate** certification. Progress is never
  merged across exam revisions; you choose when to switch.
- Downgrading the application is not supported. Restore the backup taken before the upgrade instead.
