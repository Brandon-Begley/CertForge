import { getSetting } from "@certforge/database";
import { getProvider, parsePrefs, PROVIDERS } from "@certforge/notifications";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { db } from "@/server/db";
import { getActiveStudy, getProfile } from "@/server/learner";
import { requireUser } from "@/server/session";
import { AddChannelForm, ChannelRow, PushButton, ReminderForm, type ChannelView, type ProviderInfo } from "./forms";

export const metadata: Metadata = { title: "Notification settings" };
export const dynamic = "force-dynamic";

export default async function NotificationSettingsPage() {
  const user = await requireUser();
  const [profile, study, channels, smtp] = await Promise.all([
    getProfile(user.id),
    getActiveStudy(user.id),
    db().notificationChannel.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
    getSetting(db(), "smtp"),
  ]);
  const prefs = parsePrefs(profile?.notificationPrefs);
  const fmt = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: profile?.timezone ?? "UTC" });
  // Only names, descriptions and field definitions go to the browser; saved values never do.
  const providers: ProviderInfo[] = Object.values(PROVIDERS)
    .filter((p) => p.kind !== "webpush")
    .map((p) => ({ kind: p.kind, name: p.name, description: p.description, fields: p.fields }));
  const views: ChannelView[] = channels.map((c) => ({
    id: c.id,
    kind: c.kind,
    kindName: getProvider(c.kind)?.name ?? c.kind,
    label: c.label,
    hint: c.hint,
    enabled: c.enabled,
    lastSuccess: c.lastSuccessAt ? fmt.format(c.lastSuccessAt) : null,
    lastError: c.lastError,
  }));

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <PageHeader
        title="Notifications"
        description={
          <>
            Choose which reminders you get and where they go. Every reminder also appears in your{" "}
            <Link href="/notifications" className="text-accent hover:underline">
              inbox
            </Link>
            .
          </>
        }
      />
      <Panel>
        <PanelHeader title="Reminders" description="Nothing is sent unless you turn it on here." />
        <PanelBody>
          <ReminderForm prefs={prefs} hasExamDate={Boolean(study?.enrollment.targetExamDate)} />
        </PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="This browser" description="Get reminders as system notifications on this computer or phone, even when CertForge is closed." />
        <PanelBody>
          <PushButton />
        </PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="Your channels" description="Where reminders are delivered. Saved settings are encrypted and never shown again." />
        {views.length === 0 ? (
          <PanelBody>
            <p className="text-sm text-text-2">No channels yet. Reminders will only appear in your inbox until you add one.</p>
          </PanelBody>
        ) : (
          <ul className="divide-y divide-border">
            {views.map((c) => (
              <ChannelRow key={c.id} channel={c} />
            ))}
          </ul>
        )}
      </Panel>
      <Panel>
        <PanelHeader title="Add a channel" description="Email, ntfy, Discord, Slack, Telegram, Gotify or any webhook." />
        <PanelBody>
          <AddChannelForm providers={providers} emailReady={Boolean(smtp)} />
        </PanelBody>
      </Panel>
    </div>
  );
}
