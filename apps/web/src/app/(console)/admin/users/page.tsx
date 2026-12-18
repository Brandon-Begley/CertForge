import { Badge } from "@/components/ui/badge";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Table, Td, Th } from "@/components/ui/table";
import { db } from "@/server/db";
import { requireRole } from "@/server/session";
import { adminSetBanned, adminSetRole } from "../actions";
import { hasRealEmail } from "@/lib/no-email";
import { CreateUserDialog, ResetPasswordDialog } from "./user-dialogs";

export const dynamic = "force-dynamic";
export const metadata = { title: "Users" };

export default async function UsersPage() {
  const me = await requireRole("admin");
  const users = await db().user.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, name: true, username: true, email: true, role: true, banned: true, createdAt: true, sessions: { select: { updatedAt: true }, orderBy: { updatedAt: "desc" }, take: 1 } } });
  return (
    <Panel>
      <PanelHeader title={`${users.length} user${users.length === 1 ? "" : "s"}`} actions={<CreateUserDialog />} />
      <Table>
        <thead>
          <tr>
            <Th>Name</Th>
            <Th>Email</Th>
            <Th>Role</Th>
            <Th>Status</Th>
            <Th>Last active</Th>
            <Th className="text-right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <Td>
                <p className="font-medium">{u.name}</p>
                <p className="text-xs text-text-3">{u.username ? `@${u.username}` : ""}</p>
              </Td>
              <Td className="text-text-2">{hasRealEmail(u.email) ? u.email : <span className="text-text-3">No email</span>}</Td>
              <Td>
                <form action={adminSetRole} className="flex items-center gap-1.5">
                  <input type="hidden" name="userId" value={u.id} />
                  <select name="role" defaultValue={u.role} aria-label={`Role for ${u.name}`} className="h-7 rounded-md border border-border-strong bg-surface px-1.5 text-xs">
                    <option value="user">User</option>
                    <option value="editor">Content editor</option>
                    <option value="admin">Administrator</option>
                  </select>
                  <button type="submit" className="h-7 rounded-md px-2 text-xs text-accent hover:bg-surface-2">
                    Apply
                  </button>
                </form>
              </Td>
              <Td>{u.banned ? <Badge tone="danger">Disabled</Badge> : <Badge tone="success">Active</Badge>}</Td>
              <Td className="text-xs text-text-2">{u.sessions[0] ? u.sessions[0].updatedAt.toISOString().slice(0, 10) : "—"}</Td>
              <Td className="text-right">
                <div className="flex justify-end gap-1">
                  <ResetPasswordDialog userId={u.id} name={u.name} />
                  {u.id !== me.id ? (
                    <form action={adminSetBanned}>
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="banned" value={u.banned ? "false" : "true"} />
                      <button type="submit" className="h-7 rounded-md px-2 text-xs text-text-2 hover:bg-surface-2 hover:text-text">
                        {u.banned ? "Enable" : "Disable"}
                      </button>
                    </form>
                  ) : null}
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      <p className="px-4 py-2 text-xs text-text-3">Disabling an account signs it out everywhere. The last administrator cannot be demoted or disabled.</p>
    </Panel>
  );
}
