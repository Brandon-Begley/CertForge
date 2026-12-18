"use server";
import { encryptSecret } from "@certforge/core";
import { getSetting, setSetting } from "@certforge/database";
import { getEmailSender } from "@certforge/notifications";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/ui/form-message";
import { audit } from "@/server/audit";
import { db } from "@/server/db";
import { encryptionKey } from "@/server/notifications";
import { requireRole } from "@/server/session";

const smtpSchema = z.object({
  host: z.string().trim().min(1, "Enter the SMTP server").max(253),
  port: z.coerce.number().int().min(1).max(65535),
  security: z.enum(["tls", "starttls"]),
  user: z.string().trim().max(200),
  password: z.string().max(500),
  from: z.string().trim().min(3, "Enter a sender address").max(254),
});

export async function saveSmtp(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireRole("admin");
  const parsed = smtpSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: "Check the highlighted fields.", errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  const v = parsed.data;
  const current = await getSetting(db(), "smtp");
  // An empty password field keeps the saved password (it is never shown back).
  const passwordEnc = v.password ? encryptSecret(v.password, encryptionKey()) : v.user ? (current?.passwordEnc ?? null) : null;
  await setSetting(db(), "smtp", { host: v.host, port: v.port, secure: v.security === "tls", user: v.user || null, passwordEnc, from: v.from });
  await audit(admin.id, "settings.smtp_saved", undefined, { host: v.host, port: v.port });
  revalidatePath("/admin/notifications");
  return { ok: true, message: "SMTP settings saved. Send a test to check them." };
}

export async function removeSmtp(): Promise<void> {
  const admin = await requireRole("admin");
  await setSetting(db(), "smtp", null);
  await audit(admin.id, "settings.smtp_removed");
  revalidatePath("/admin/notifications");
}

export async function testSmtp(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin");
  const to = z.string().trim().email().safeParse(form.get("to"));
  if (!to.success) return { message: "Enter an address to send the test to.", errors: { to: "Enter an email address" } };
  const sender = await getEmailSender(db(), encryptionKey());
  if (!sender) return { message: "Save SMTP settings first." };
  try {
    await sender(to.data, { kind: "test", title: "CertForge test email", body: "Email delivery from CertForge works." });
    return { ok: true, message: `Test email sent to ${to.data}.` };
  } catch (error) {
    const e = error as { responseCode?: number; code?: string };
    return { message: `Sending failed${e.responseCode ? ` (SMTP ${e.responseCode})` : e.code ? ` (${e.code})` : ""}. Check the server, port, security and credentials.` };
  }
}

const hostRe = /^(\[[0-9a-f:.]+\]|[0-9a-f:]+|[a-z0-9.-]+)$/i;

export async function savePolicy(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireRole("admin");
  const hosts = String(form.get("privateHosts") ?? "")
    .split(/[\s,]+/)
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  const bad = hosts.find((h) => !hostRe.test(h) || h.length > 253);
  if (bad) return { message: `"${bad}" is not a host name or IP address.`, errors: { privateHosts: "Host names or IP addresses only, no URLs or ports" } };
  if (hosts.length > 50) return { message: "At most 50 hosts." };
  const policy = { allowHttp: form.get("allowHttp") === "on", privateHosts: [...new Set(hosts)] };
  await setSetting(db(), "notify_policy", policy);
  await audit(admin.id, "settings.notify_policy_saved", undefined, policy);
  revalidatePath("/admin/notifications");
  return { ok: true, message: "Saved." };
}
