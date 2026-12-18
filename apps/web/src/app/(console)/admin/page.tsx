import { APP_VERSION } from "@certforge/core";
import { getSetting } from "@certforge/database";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { Badge } from "@/components/ui/badge";
import { Panel, PanelBody, PanelHeader, Stat } from "@/components/ui/panel";
import { db } from "@/server/db";
import { env } from "@/server/env";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administration" };

const POLICY: Record<string, string> = { closed: "Closed (admins create accounts)", invite: "Invite only", open: "Open" };

export default async function AdminOverview() {
  const d = db();
  const e = env();
  const [users, admins, packs, enabledPacks, policy, heartbeat, dbOk] = await Promise.all([
    d.user.count(),
    d.user.count({ where: { role: "admin" } }),
    d.certificationPack.count(),
    d.certificationPack.count({ where: { enabled: true } }),
    getSetting(d, "registration_policy"),
    getSetting(d, "worker_heartbeat"),
    d.$queryRaw`SELECT 1`.then(() => true).catch(() => false),
  ]);
  const workerAgeSec = heartbeat ? Math.round((Date.now() - Date.parse(heartbeat)) / 1000) : null;
  const workerOk = workerAgeSec !== null && workerAgeSec < 180;
  const keySource = e.CERTFORGE_ENCRYPTION_KEY ? "environment variable" : existsSync(join(e.CERTFORGE_DATA_DIR, "secrets", "encryption.key")) ? "key file in data volume" : "missing";

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Panel className="lg:col-span-2 grid grid-cols-2 divide-x sm:grid-cols-4">
        <Stat className="px-4 py-3" label="Users" value={users} sub={`${admins} admin${admins === 1 ? "" : "s"}`} />
        <Stat className="px-4 py-3" label="Certification packs" value={packs} sub={`${enabledPacks} enabled`} />
        <Stat className="px-4 py-3" label="Registration" value={<span className="text-base">{POLICY[policy]}</span>} />
        <Stat className="px-4 py-3" label="Version" value={<span className="font-mono text-base">{APP_VERSION}</span>} />
      </Panel>
      <Panel>
        <PanelHeader title="System health" />
        <PanelBody>
          <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
            <dt className="text-text-3">Database</dt>
            <dd>{dbOk ? <Badge tone="success">Connected</Badge> : <Badge tone="danger">Unreachable</Badge>}</dd>
            <dt className="text-text-3">Background worker</dt>
            <dd>
              {workerOk ? <Badge tone="success">Running</Badge> : <Badge tone="warning">{heartbeat ? "No recent heartbeat" : "Never seen"}</Badge>}
              {heartbeat ? <span className="ml-2 text-xs text-text-3">last seen {workerAgeSec}s ago</span> : null}
            </dd>
            <dt className="text-text-3">Encryption key</dt>
            <dd>{keySource === "missing" ? <Badge tone="danger">Missing</Badge> : <span className="text-text-2">{keySource}</span>}</dd>
            <dt className="text-text-3">Public URL</dt>
            <dd className="truncate font-mono text-xs">{e.CERTFORGE_URL}</dd>
            <dt className="text-text-3">Secure cookies</dt>
            <dd>{e.secureCookies ? <Badge tone="success">On (HTTPS)</Badge> : <Badge tone="warning">Off — serve over HTTPS in production</Badge>}</dd>
          </dl>
        </PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="Paths" />
        <PanelBody>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-text-3">Data directory</dt>
            <dd className="truncate font-mono text-xs">{e.CERTFORGE_DATA_DIR}</dd>
            <dt className="text-text-3">Bundled packs</dt>
            <dd className="truncate font-mono text-xs">{e.CERTFORGE_PACKS_DIR}</dd>
          </dl>
          <p className="mt-3 text-xs text-text-3">Back up the database and the data directory together. See docs/backup-restore.md.</p>
        </PanelBody>
      </Panel>
    </div>
  );
}
