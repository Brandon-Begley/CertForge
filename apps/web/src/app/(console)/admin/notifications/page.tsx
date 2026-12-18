import { getSetting } from "@certforge/database";
import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { db } from "@/server/db";
import { requireRole } from "@/server/session";
import { removeSmtp } from "./actions";
import { PolicyForm, SmtpForm, SmtpTestForm } from "./forms";

export const metadata: Metadata = { title: "Notifications · Admin" };
export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  await requireRole("admin");
  const d = db();
  const [smtp, policy, channels, last24h] = await Promise.all([
    getSetting(d, "smtp"),
    getSetting(d, "notify_policy"),
    d.notificationChannel.groupBy({ by: ["kind"], _count: { _all: true } }),
    d.notificationDelivery.groupBy({ by: ["status"], where: { createdAt: { gte: new Date(Date.now() - 86_400_000) } }, _count: { _all: true } }),
  ]);
  const count = (s: string) => last24h.find((r) => r.status === s)?._count._all ?? 0;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Panel className="lg:col-span-2">
        <PanelHeader title="Delivery" description="Reminders are sent by the background worker. Learners add their own channels; you never see their webhook URLs or tokens." />
        <PanelBody className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <p>
            Last 24 hours: <span className="tabular font-medium">{count("sent")}</span> sent, <span className="tabular font-medium">{count("failed")}</span> failed,{" "}
            <span className="tabular font-medium">{count("pending")}</span> waiting
          </p>
          <p className="text-text-2">
            Channels in use: {channels.length === 0 ? "none" : channels.map((c) => `${c.kind} ${c._count._all}`).join(", ")}
          </p>
        </PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="Email (SMTP)" description="Needed for the email channel. The password is encrypted and never shown again." />
        <PanelBody className="flex flex-col gap-6">
          <SmtpForm smtp={smtp ? { host: smtp.host, port: smtp.port, secure: smtp.secure, user: smtp.user, hasPassword: Boolean(smtp.passwordEnc), from: smtp.from } : null} />
          {smtp ? (
            <>
              <SmtpTestForm />
              <form action={removeSmtp}>
                <Button type="submit" variant="ghost" size="sm">
                  Remove SMTP settings
                </Button>
              </form>
            </>
          ) : null}
        </PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="Network rules" description="To protect your network, CertForge refuses to call private addresses (LAN, Tailscale, localhost) from learner webhooks unless you allow the host here." />
        <PanelBody>
          <PolicyForm policy={policy} />
        </PanelBody>
      </Panel>
    </div>
  );
}
