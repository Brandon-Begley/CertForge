import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { Table, Td, Th } from "@/components/ui/table";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { adminSetPackEnabled } from "../actions";
import { SyncBundledForm, UploadPackForm } from "./pack-forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Certification packs" };

export default async function PacksPage() {
  const packs = await db().certificationPack.findMany({
    orderBy: [{ name: "asc" }, { examCode: "asc" }],
    include: { _count: { select: { objectives: { where: { retiredAt: null } }, enrollments: true } } },
  });
  return (
    <div className="grid grid-cols-1 gap-4">
      <Panel>
        <PanelHeader title="Installed packs" description="Each (pack, exam code) pair is a separate certification; learner progress never crosses exam codes." />
        {packs.length === 0 ? (
          <PanelBody>
            <EmptyState title="No packs installed">Install the bundled packs or upload a pack archive below.</EmptyState>
          </PanelBody>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Certification</Th>
                <Th>Version</Th>
                <Th>Source</Th>
                <Th>Objectives</Th>
                <Th>Learners</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {packs.map((p) => {
                const warnings = (p.warnings as unknown[]).length;
                return (
                  <tr key={p.id}>
                    <Td>
                      <Link href={`/admin/packs/${p.id}`} className="font-medium hover:text-accent">
                        {p.name} <span className="font-mono text-text-2">{p.examCode}</span>
                      </Link>
                      <p className="font-mono text-xs text-text-3">{p.packId}</p>
                    </Td>
                    <Td className="font-mono text-xs">{p.version}</Td>
                    <Td className="text-text-2">{p.source}</Td>
                    <Td className="tabular">{p._count.objectives}</Td>
                    <Td className="tabular">{p._count.enrollments}</Td>
                    <Td>
                      {p.enabled ? <Badge tone="success">Enabled</Badge> : <Badge>Disabled</Badge>}
                      {warnings ? <Badge tone="warning" className="ml-1">{warnings} warnings</Badge> : null}
                    </Td>
                    <Td className="text-right">
                      <form action={adminSetPackEnabled}>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="enabled" value={p.enabled ? "false" : "true"} />
                        <button type="submit" className="h-7 rounded-md px-2 text-xs text-text-2 hover:bg-surface-2 hover:text-text">
                          {p.enabled ? "Disable" : "Enable"}
                        </button>
                      </form>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Panel>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Bundled packs" description={<span className="font-mono break-all">{env().CERTFORGE_PACKS_DIR}</span>} />
          <PanelBody>
            <SyncBundledForm />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelHeader title="Upload a pack" />
          <PanelBody>
            <UploadPackForm />
          </PanelBody>
        </Panel>
      </div>
    </div>
  );
}
