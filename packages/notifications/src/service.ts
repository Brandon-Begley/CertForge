/**
 * Notification storage and delivery on top of the database, shared by the web app (test sends, setup)
 * and the worker (scheduled reminders). Channel configuration is encrypted at rest; errors stored in the
 * delivery log are redacted.
 */
import { decryptSecret, encryptSecret, redactText, type EncryptionKey } from "@certforge/core";
import { getSetting, setSetting, type Db } from "@certforge/database";
import { generateVAPIDKeys } from "web-push";
import { createSmtpSender } from "./email";
import { createSafeTransport, OutboundError, type OutboundPolicy, type Transport } from "./net";
import { getProvider, type EmailSender, type Message, type VapidDetails } from "./providers";

export interface NewNotification {
  kind: string;
  title: string;
  body: string;
  href?: string | null;
  dedupeKey?: string | null;
}

/**
 * Store a notification in the user's inbox and queue one delivery per enabled channel.
 * Returns null if a notification with the same dedupe key already exists (already sent).
 */
export async function createNotification(db: Db, userId: string, n: NewNotification): Promise<{ id: string; deliveryIds: string[] } | null> {
  try {
    return await db.$transaction(async (tx) => {
      const row = await tx.notification.create({ data: { userId, kind: n.kind, title: n.title, body: n.body, href: n.href ?? null, dedupeKey: n.dedupeKey ?? null } });
      const channels = await tx.notificationChannel.findMany({ where: { userId, enabled: true }, select: { id: true } });
      const deliveryIds: string[] = [];
      for (const c of channels) {
        const d = await tx.notificationDelivery.create({ data: { notificationId: row.id, channelId: c.id } });
        deliveryIds.push(d.id);
      }
      return { id: row.id, deliveryIds };
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") return null; // unique (userId, dedupeKey): already sent
    throw error;
  }
}

export interface DeliveryEnv {
  key: EncryptionKey;
  /** Public URL of this instance, used to make links absolute and as the VAPID subject. */
  baseUrl: string;
  /** Inject a fake in tests. */
  transport?: Transport;
}

export interface DeliveryOutcome {
  ok: boolean;
  retryable: boolean;
  error?: string;
}

/** Send one queued delivery. Safe to call again after a failure (retries). */
export async function deliver(db: Db, env: DeliveryEnv, deliveryId: string): Promise<DeliveryOutcome> {
  const d = await db.notificationDelivery.findUnique({ where: { id: deliveryId }, include: { notification: true, channel: true } });
  if (!d) return { ok: false, retryable: false, error: "Delivery not found" };
  if (d.status === "sent") return { ok: true, retryable: false };
  if (!d.channel.enabled) {
    await db.notificationDelivery.update({ where: { id: d.id }, data: { status: "failed", error: "Channel turned off" } });
    return { ok: false, retryable: false, error: "Channel turned off" };
  }
  const n = d.notification;
  const message: Message = { kind: n.kind, title: n.title, body: n.body, ...(n.href ? { url: absolute(env.baseUrl, n.href) } : {}) };
  const outcome = await sendToChannel(db, env, d.channel, message);
  await db.notificationDelivery.update({
    where: { id: d.id },
    data: { attempts: { increment: 1 }, status: outcome.ok ? "sent" : "failed", error: outcome.error ?? null, sentAt: outcome.ok ? new Date() : null },
  });
  return outcome;
}

/** Send a message to one channel row and record the result on the channel. */
export async function sendToChannel(
  db: Db,
  env: DeliveryEnv,
  channel: { id: string; kind: string; secret: string },
  message: Message,
): Promise<DeliveryOutcome> {
  if (process.env.NODE_ENV === "test" && !env.transport) {
    // Automated tests never send real notifications (docs/notification-providers.md).
    return { ok: false, retryable: false, error: "Delivery is disabled in tests" };
  }
  const provider = getProvider(channel.kind);
  if (!provider) return record(db, channel.id, { ok: false, retryable: false, error: `Unknown channel type ${channel.kind}` });
  let config: unknown;
  try {
    config = provider.schema.parse(JSON.parse(decryptSecret(channel.secret, env.key)));
  } catch {
    return record(db, channel.id, { ok: false, retryable: false, error: "The saved settings for this channel can't be read. Remove it and add it again." });
  }
  try {
    const policy = await getSetting(db, "notify_policy");
    const transport = env.transport ?? createSafeTransport(policy);
    const needsVapid = channel.kind === "webpush";
    const needsEmail = channel.kind === "email";
    await provider.send(message, config as never, {
      transport,
      ...(needsVapid ? { vapid: await getVapid(db, env.key, env.baseUrl) } : {}),
      ...(needsEmail ? { email: await getEmailSender(db, env.key) } : {}),
    });
    return record(db, channel.id, { ok: true, retryable: false });
  } catch (error) {
    const e = error instanceof OutboundError ? error : new OutboundError((error as Error)?.message ?? "Unknown error", true);
    const outcome = { ok: false, retryable: e.retryable, error: redactText(e.message).slice(0, 300) };
    if (e.gone) await db.notificationChannel.update({ where: { id: channel.id }, data: { enabled: false } });
    return record(db, channel.id, outcome);
  }
}

async function record(db: Db, channelId: string, outcome: DeliveryOutcome): Promise<DeliveryOutcome> {
  await db.notificationChannel.update({
    where: { id: channelId },
    data: outcome.ok ? { lastSuccessAt: new Date(), lastError: null } : { lastError: outcome.error ?? "Failed" },
  });
  return outcome;
}

function absolute(base: string, href: string): string {
  try {
    return new URL(href, base).toString();
  } catch {
    return base;
  }
}

/** The instance's VAPID keys, created on first use. */
export async function getVapid(db: Db, key: EncryptionKey, baseUrl: string): Promise<VapidDetails> {
  let stored = await getSetting(db, "vapid");
  if (!stored) {
    const pair = generateVAPIDKeys();
    // Create only if still missing, so the web app and worker never end up with different keys.
    await db.appSetting.createMany({ data: [{ key: "vapid", value: { publicKey: pair.publicKey, privateKeyEnc: encryptSecret(pair.privateKey, key) } }], skipDuplicates: true });
    stored = await getSetting(db, "vapid");
    if (!stored) throw new OutboundError("Could not create push keys.", true);
  }
  const subject = baseUrl.startsWith("https://") ? baseUrl : "mailto:certforge@localhost.invalid";
  return { subject, publicKey: stored.publicKey, privateKey: decryptSecret(stored.privateKeyEnc, key) };
}

export async function getEmailSender(db: Db, key: EncryptionKey): Promise<EmailSender | null> {
  const smtp = await getSetting(db, "smtp");
  if (!smtp) return null;
  return createSmtpSender({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    user: smtp.user ?? undefined,
    password: smtp.passwordEnc ? decryptSecret(smtp.passwordEnc, key) : undefined,
    from: smtp.from,
  });
}

export async function saveOutboundPolicy(db: Db, policy: OutboundPolicy): Promise<void> {
  await setSetting(db, "notify_policy", policy);
}

/** Encrypt a validated channel config for storage. */
export function sealConfig(config: unknown, key: EncryptionKey): string {
  return encryptSecret(JSON.stringify(config), key);
}
