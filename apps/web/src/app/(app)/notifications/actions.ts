"use server";
import { getSetting } from "@certforge/database";
import { CHANNEL_KINDS, checkUrl, getProvider, getVapid, parsePrefs, pushSubscriptionSchema, sealConfig, sendToChannel } from "@certforge/notifications";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/ui/form-message";
import { audit } from "@/server/audit";
import { db } from "@/server/db";
import { deliveryEnv, encryptionKey } from "@/server/notifications";
import { requireUser } from "@/server/session";

const MAX_CHANNELS = 10;

export async function markAllRead(): Promise<void> {
  const user = await requireUser();
  await db().notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/", "layout");
}

export async function markRead(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  if (!id) return;
  await db().notification.updateMany({ where: { id, userId: user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/", "layout");
}

export async function clearRead(): Promise<void> {
  const user = await requireUser();
  await db().notification.deleteMany({ where: { userId: user.id, readAt: { not: null } } });
  revalidatePath("/", "layout");
}

const prefsSchema = z.object({ reminderTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time") });

export async function saveReminderPrefs(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = prefsSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: "Check the reminder time.", errors: { reminderTime: "Pick a time" } };
  const profile = await db().userProfile.findUnique({ where: { userId: user.id }, select: { notificationPrefs: true } });
  const next = {
    ...parsePrefs(profile?.notificationPrefs),
    dailyReminder: form.get("dailyReminder") === "on",
    weeklySummary: form.get("weeklySummary") === "on",
    examCountdown: form.get("examCountdown") === "on",
    reminderTime: parsed.data.reminderTime,
  };
  await db().userProfile.update({ where: { userId: user.id }, data: { notificationPrefs: next } });
  revalidatePath("/settings/notifications");
  return { ok: true, message: "Reminder settings saved." };
}

/** Fields that hold URLs the server will call: checked against the outbound policy before saving. */
const URL_FIELDS = ["webhookUrl", "serverUrl", "url"];

export async function addChannel(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const kind = String(form.get("kind") ?? "");
  const provider = getProvider(kind);
  if (!provider || kind === "webpush" || !(CHANNEL_KINDS as readonly string[]).includes(kind)) return { message: "Choose a channel type." };
  const raw = Object.fromEntries(provider.fields.map((f) => [f.name, String(form.get(f.name) ?? "").trim()]));
  const parsed = provider.schema.safeParse(raw);
  if (!parsed.success) {
    return { message: "Check the highlighted fields.", errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }
  const policy = await getSetting(db(), "notify_policy");
  for (const f of URL_FIELDS) {
    const value = (parsed.data as Record<string, unknown>)[f];
    if (typeof value === "string") {
      const problem = checkUrl(value, policy);
      if (problem) return { message: problem, errors: { [f]: problem } };
    }
  }
  if ((await db().notificationChannel.count({ where: { userId: user.id } })) >= MAX_CHANNELS) return { message: `You can have up to ${MAX_CHANNELS} channels.` };
  const label = String(form.get("label") ?? "").trim().slice(0, 60) || provider.name;
  const channel = await db().notificationChannel.create({
    data: { userId: user.id, kind, label, secret: sealConfig(parsed.data, encryptionKey()), hint: provider.hint(parsed.data as never) },
  });
  await audit(user.id, "notification.channel_added", { type: "notification_channel", id: channel.id }, { kind });
  revalidatePath("/settings/notifications");
  return { ok: true, message: `${provider.name} added. Send a test to check it works.` };
}

export async function getPushKey(): Promise<string> {
  await requireUser();
  const e = deliveryEnv();
  return (await getVapid(db(), e.key, e.baseUrl)).publicKey;
}

export async function addPushChannel(subscription: unknown): Promise<{ ok: boolean; message: string }> {
  const user = await requireUser();
  const parsed = pushSubscriptionSchema.safeParse(subscription);
  if (!parsed.success) return { ok: false, message: "This browser's push service isn't supported." };
  const provider = getProvider("webpush")!;
  // One channel per subscription: re-enabling in the same browser replaces the old row.
  const existing = await db().notificationChannel.findMany({ where: { userId: user.id, kind: "webpush" }, select: { id: true, hint: true } });
  const hint = provider.hint(parsed.data as never);
  for (const e of existing) if (e.hint === hint) await db().notificationChannel.delete({ where: { id: e.id } });
  if ((await db().notificationChannel.count({ where: { userId: user.id } })) >= MAX_CHANNELS) return { ok: false, message: `You can have up to ${MAX_CHANNELS} channels.` };
  const channel = await db().notificationChannel.create({
    data: { userId: user.id, kind: "webpush", label: parsed.data.device || "Browser", secret: sealConfig(parsed.data, encryptionKey()), hint },
  });
  await audit(user.id, "notification.channel_added", { type: "notification_channel", id: channel.id }, { kind: "webpush" });
  revalidatePath("/settings/notifications");
  return { ok: true, message: "Notifications are on for this browser." };
}

export async function removeChannel(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const deleted = await db().notificationChannel.deleteMany({ where: { id, userId: user.id } });
  if (deleted.count) await audit(user.id, "notification.channel_removed", { type: "notification_channel", id });
  revalidatePath("/settings/notifications");
}

export async function toggleChannel(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const channel = await db().notificationChannel.findFirst({ where: { id, userId: user.id }, select: { enabled: true } });
  if (!channel) return;
  await db().notificationChannel.update({ where: { id }, data: { enabled: !channel.enabled } });
  revalidatePath("/settings/notifications");
}

/** Send a test message to one of the user's own channels, right now. */
export async function sendTest(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const channel = await db().notificationChannel.findFirst({ where: { id, userId: user.id }, select: { id: true, kind: true, secret: true, label: true } });
  if (!channel) return { message: "Channel not found." };
  const message = { kind: "test", title: "CertForge test notification", body: `This is a test from CertForge to "${channel.label}". Your reminders will arrive here.`, url: new URL("/notifications", deliveryEnv().baseUrl).toString() };
  const outcome = await sendToChannel(db(), deliveryEnv(), channel, message);
  await db().notification.create({
    data: { userId: user.id, kind: "test", title: message.title, body: outcome.ok ? `Sent to ${channel.label}.` : `Could not send to ${channel.label}: ${outcome.error}`, href: "/settings/notifications" },
  });
  revalidatePath("/", "layout");
  return outcome.ok ? { ok: true, message: `Test sent to ${channel.label}.` } : { message: outcome.error ?? "Sending failed." };
}
