import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { EmptyState, Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { SubmitButton } from "@/components/ui/submit-button";
import { backupRequested, backupsAvailable, listBackups, readBackupStatus } from "@/server/backups";
import { env } from "@/server/env";
import { requireRole } from "@/server/session";
import { adminRequestBackup } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Backups" };

function size(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function when(d: Date) {
  return d.toISOString().replace("T", " ").slice(0, 16) + " UTC";
}

export default async function BackupsPage() {
  await requireRole("admin");
  const [available, status, sets, pending] = await Promise.all([backupsAvailable(), readBackupStatus(), listBackups(), backupRequested()]);
  const stale = status?.lastSuccessAt ? Date.now() - new Date(status.lastSuccessAt).getTime() > 2 * 86_400_000 : false;

  return (
    <div className="grid grid-cols-1 gap-4">
      <div>
        <h2 className="font-serif text-xl font-semibold">Backups</h2>
        <p className="mt-0.5 text-sm text-text-2">
          Every day the backup service saves the database (accounts, progress, settings) and the data volume (including the encryption key) on this
          server. Download them to keep a copy somewhere else: a backup on the same machine doesn&apos;t survive that machine failing.
        </p>
      </div>

      {env().CERTFORGE_ENCRYPTION_KEY ? (
        <Notice title="Keep a copy of .env too">
          This server&apos;s encryption key is set in .env (CERTFORGE_ENCRYPTION_KEY), so it isn&apos;t in these backups. Without it, saved notification
          settings can&apos;t be decrypted after a restore. Store a copy of .env somewhere private.
        </Notice>
      ) : null}

      {!available ? (
        <Notice tone="warning" title="The backup service isn't connected">
          The backups volume isn&apos;t mounted in the web container. With the standard docker-compose.yml it is; see docs/backup-restore.md.
        </Notice>
      ) : status && !status.ok ? (
        <Notice tone="danger" title="The last backup failed">
          {status.error ?? "No details."} Last successful backup: {status.lastSuccessAt ? when(new Date(status.lastSuccessAt)) : "never"}.
        </Notice>
      ) : stale ? (
        <Notice tone="warning" title="No backup in the last two days">Check that the backup service is running: docker compose ps backup</Notice>
      ) : null}

      <Panel>
        <PanelHeader
          title="Saved backups"
          description={
            status ? `Daily at ${status.time} UTC · keeps the newest ${status.keep}` : available ? "Waiting for the backup service's first run." : undefined
          }
          actions={
            available ? (
              <form action={adminRequestBackup}>
                <SubmitButton size="sm" variant="primary" disabled={pending}>
                  {pending ? "Backup requested…" : "Back up now"}
                </SubmitButton>
              </form>
            ) : null
          }
        />
        {pending ? (
          <PanelBody className="border-b">
            <p className="text-sm text-text-2">A backup starts within 20 seconds. Reload this page in a moment to see it.</p>
          </PanelBody>
        ) : null}
        {sets.length === 0 ? (
          <PanelBody>
            <EmptyState title="No backups yet">{available ? "Press Back up now to make the first one." : null}</EmptyState>
          </PanelBody>
        ) : (
          <ul className="divide-y">
            {sets.map((s, i) => (
              <li key={s.name} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm">{when(s.takenAt)}</p>
                  <p className="mt-0.5 text-xs text-text-3">
                    {s.database ? `database ${size(s.database.bytes)}` : "database missing"} · {s.data ? `data ${size(s.data.bytes)}` : "data missing"}
                  </p>
                </div>
                {i === 0 ? <Badge tone="success">Latest</Badge> : null}
                {s.database ? (
                  <a href={`/api/admin/backups/${s.database.file}`} download className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs hover:border-accent">
                    <Download aria-hidden className="size-3.5" /> Database
                  </a>
                ) : null}
                {s.data ? (
                  <a href={`/api/admin/backups/${s.data.file}`} download className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs hover:border-accent">
                    <Download aria-hidden className="size-3.5" /> Data
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel>
        <PanelHeader title="Restoring" description="Download both files of one backup, then on the server, in the CertForge folder:" />
        <PanelBody>
          <pre className="overflow-x-auto rounded-xl bg-surface-2 p-3 font-mono text-xs leading-relaxed">{`docker compose stop web worker
docker compose exec -T db pg_restore -U certforge -d certforge --clean --if-exists < certforge-<date>.dump
docker run --rm -v certforge_appdata:/data -v "$PWD":/backup alpine \\
  tar xzf /backup/certforge-<date>-data.tgz -C /data
docker compose up -d`}</pre>
          <p className="mt-3 text-sm text-text-2">
            Both files contain sensitive data (password hashes and the encryption key). Store them somewhere private. Full steps, including moving to a new
            server: docs/backup-restore.md.
          </p>
        </PanelBody>
      </Panel>
    </div>
  );
}
