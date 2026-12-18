import { getSetting } from "@certforge/database";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { SubmitButton } from "@/components/ui/submit-button";
import { Table, Td, Th } from "@/components/ui/table";
import { db } from "@/server/db";
import { adminRevokeInvite, adminSetRegistrationPolicy } from "../actions";
import { CreateInviteForm } from "./invite-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Registration" };

const POLICIES = [
  { value: "closed", label: "Closed", hint: "Nobody can register, even with an invitation. Administrators create accounts." },
  { value: "invite", label: "Invite only", hint: "People need an invitation link. Recommended." },
  { value: "open", label: "Open", hint: "Anyone who can reach this site can register. Only use on a private network." },
];

export default async function RegistrationPage() {
  const d = db();
  const [policy, invites] = await Promise.all([getSetting(d, "registration_policy"), d.invite.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { usedBy: { select: { name: true } } } })]);
  const now = new Date();
  return (
    <div className="grid grid-cols-1 gap-4">
      <Panel>
        <PanelHeader title="Registration policy" />
        <PanelBody>
          <form action={adminSetRegistrationPolicy} className="flex flex-col gap-2">
            {POLICIES.map((p) => (
              <label key={p.value} className="flex cursor-pointer items-start gap-2.5 text-sm">
                <input type="radio" name="policy" value={p.value} defaultChecked={policy === p.value} className="mt-1 accent-[var(--accent)]" />
                <span>
                  <span className="font-medium">{p.label}</span> <span className="text-text-2">— {p.hint}</span>
                </span>
              </label>
            ))}
            <div className="mt-1">
              <SubmitButton size="sm">Save policy</SubmitButton>
            </div>
          </form>
        </PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="Invitations" description={policy === "closed" ? "Registration is closed, so invitation links do not work until you switch to Invite only or Open." : "Each link can be used once."} />
        <PanelBody className="border-b">
          <CreateInviteForm />
        </PanelBody>
        {invites.length === 0 ? (
          <PanelBody>
            <EmptyState title="No invitations yet" />
          </PanelBody>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>For</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th>Expires</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {invites.map((i) => {
                const status = i.usedAt ? "used" : i.revokedAt ? "revoked" : i.expiresAt < now ? "expired" : "pending";
                return (
                  <tr key={i.id}>
                    <Td>
                      {i.email ?? <span className="text-text-3">Anyone with the link</span>}
                      {i.note ? <p className="text-xs text-text-3">{i.note}</p> : null}
                    </Td>
                    <Td className="text-text-2">{i.role}</Td>
                    <Td>
                      <Badge tone={status === "pending" ? "accent" : status === "used" ? "success" : "neutral"}>{status}</Badge>
                      {i.usedBy ? <span className="ml-1.5 text-xs text-text-3">by {i.usedBy.name}</span> : null}
                    </Td>
                    <Td className="text-xs text-text-2">{i.expiresAt.toISOString().slice(0, 10)}</Td>
                    <Td className="text-right">
                      {status === "pending" ? (
                        <form action={adminRevokeInvite}>
                          <input type="hidden" name="id" value={i.id} />
                          <button type="submit" className="h-7 rounded-md px-2 text-xs text-text-2 hover:bg-surface-2 hover:text-danger">
                            Revoke
                          </button>
                        </form>
                      ) : null}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Panel>
    </div>
  );
}
