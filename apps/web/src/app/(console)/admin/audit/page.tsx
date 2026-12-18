import { EmptyState, Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { Table, Td, Th } from "@/components/ui/table";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Audit log" };

export default async function AuditPage() {
  const entries = await db().auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { actor: { select: { name: true, username: true } } } });
  return (
    <Panel>
      <PanelHeader title="Audit log" description="Sensitive administrative actions (latest 200). Secrets are never recorded." />
      {entries.length === 0 ? (
        <PanelBody>
          <EmptyState title="No entries yet" />
        </PanelBody>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>When (UTC)</Th>
              <Th>Who</Th>
              <Th>Action</Th>
              <Th>Details</Th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id}>
                <Td className="tabular text-xs whitespace-nowrap text-text-2">{e.createdAt.toISOString().replace("T", " ").slice(0, 19)}</Td>
                <Td className="text-sm">{e.actor ? e.actor.name : <span className="text-text-3">system</span>}</Td>
                <Td className="font-mono text-xs">{e.action}</Td>
                <Td className="max-w-96 truncate font-mono text-xs text-text-2" title={JSON.stringify(e.metadata)}>
                  {e.targetType ? `${e.targetType}:${e.targetId?.slice(0, 8)} ` : ""}
                  {JSON.stringify(e.metadata) === "{}" ? "" : JSON.stringify(e.metadata)}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Panel>
  );
}
