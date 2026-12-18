/**
 * Delivery channels (docs/notification-providers.md). Each provider validates its own configuration,
 * describes it without secrets (`hint`) and sends one message through the injected transport, so tests
 * never reach a real service.
 */
import { createHmac } from "node:crypto";
import { generateRequestDetails } from "web-push";
import { z } from "zod";
import { expectOk, OutboundError, type Transport } from "./net";

export interface Message {
  kind: string;
  title: string;
  body: string;
  /** Absolute URL to open, if any. */
  url?: string;
}

export interface VapidDetails {
  subject: string;
  publicKey: string;
  privateKey: string;
}

export type EmailSender = (to: string, message: Message) => Promise<void>;

export interface SendContext {
  transport: Transport;
  vapid?: VapidDetails;
  email?: EmailSender | null;
}

export interface FieldDef {
  name: string;
  label: string;
  type: "url" | "text" | "password" | "email";
  placeholder?: string;
  help?: string;
  optional?: boolean;
  defaultValue?: string;
}

export interface Provider<C = unknown> {
  kind: ChannelKind;
  name: string;
  description: string;
  /** Form fields; empty for providers set up another way (browser push). */
  fields: FieldDef[];
  schema: z.ZodType<C>;
  hint(config: C): string;
  send(message: Message, config: C, ctx: SendContext): Promise<void>;
}

export const CHANNEL_KINDS = ["webpush", "email", "ntfy", "discord", "slack", "telegram", "gotify", "webhook"] as const;
export type ChannelKind = (typeof CHANNEL_KINDS)[number];

const httpsUrl = z.string().trim().url("Enter a full URL").max(500);
const last4 = (s: string) => `…${s.slice(-4)}`;
const json = (body: unknown) => ({ headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const withLink = (m: Message) => (m.url ? `${m.body}\n\n${m.url}` : m.body);

function hostIn(url: string, hosts: string[]): boolean {
  try {
    return hosts.includes(new URL(url).hostname.toLowerCase());
  } catch {
    return false;
  }
}

const discord: Provider<{ webhookUrl: string }> = {
  kind: "discord",
  name: "Discord",
  description: "Posts to a Discord channel through a webhook (Channel settings → Integrations → Webhooks).",
  fields: [{ name: "webhookUrl", label: "Webhook URL", type: "password", placeholder: "https://discord.com/api/webhooks/…" }],
  schema: z.object({
    webhookUrl: httpsUrl.refine(
      (u) => hostIn(u, ["discord.com", "discordapp.com", "ptb.discord.com", "canary.discord.com"]) && new URL(u).pathname.startsWith("/api/webhooks/") && u.startsWith("https://"),
      "Use the Discord webhook URL (https://discord.com/api/webhooks/…)",
    ),
  }),
  hint: (c) => `Discord webhook ${last4(c.webhookUrl)}`,
  async send(m, c, ctx) {
    const res = await ctx.transport({
      url: c.webhookUrl,
      // Never ping anyone, whatever the text contains.
      ...json({ username: "CertForge", allowed_mentions: { parse: [] }, embeds: [{ title: m.title.slice(0, 256), description: m.body.slice(0, 4000), ...(m.url ? { url: m.url } : {}), color: 0x2166f5 }] }),
    });
    expectOk(res, "Discord");
  },
};

const slackEscape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const slack: Provider<{ webhookUrl: string }> = {
  kind: "slack",
  name: "Slack",
  description: "Posts to a Slack channel through an incoming webhook.",
  fields: [{ name: "webhookUrl", label: "Webhook URL", type: "password", placeholder: "https://hooks.slack.com/services/…" }],
  schema: z.object({
    webhookUrl: httpsUrl.refine((u) => hostIn(u, ["hooks.slack.com"]) && new URL(u).pathname.startsWith("/services/") && u.startsWith("https://"), "Use the Slack incoming-webhook URL (https://hooks.slack.com/services/…)"),
  }),
  hint: (c) => `Slack webhook ${last4(c.webhookUrl)}`,
  async send(m, c, ctx) {
    const text = `*${slackEscape(m.title)}*\n${slackEscape(m.body)}${m.url ? `\n<${m.url}|Open CertForge>` : ""}`;
    const res = await ctx.transport({ url: c.webhookUrl, ...json({ text }) });
    expectOk(res, "Slack");
  },
};

const telegram: Provider<{ botToken: string; chatId: string }> = {
  kind: "telegram",
  name: "Telegram",
  description: "Sends a message from your own bot (create one with @BotFather, then message it once).",
  fields: [
    { name: "botToken", label: "Bot token", type: "password", placeholder: "123456789:AA…" },
    { name: "chatId", label: "Chat ID", type: "text", placeholder: "123456789", help: "Your user or group ID. @userinfobot can tell you yours." },
  ],
  schema: z.object({
    botToken: z.string().trim().regex(/^\d{5,16}:[A-Za-z0-9_-]{30,60}$/, "That doesn't look like a bot token"),
    chatId: z.string().trim().regex(/^(-?\d{1,20}|@[A-Za-z0-9_]{5,32})$/, "Enter a numeric chat ID or @channelname"),
  }),
  hint: (c) => `Telegram chat ${c.chatId}`,
  async send(m, c, ctx) {
    // Plain text (no parse_mode), so nothing in the message can be interpreted as markup.
    const res = await ctx.transport({ url: `https://api.telegram.org/bot${c.botToken}/sendMessage`, ...json({ chat_id: c.chatId, text: `${m.title}\n\n${withLink(m)}`, disable_web_page_preview: true }) });
    expectOk(res, "Telegram");
  },
};

const ntfy: Provider<{ serverUrl: string; topic: string; accessToken?: string | undefined }> = {
  kind: "ntfy",
  name: "ntfy",
  description: "Push to your phone with the free ntfy app, on ntfy.sh or your own ntfy server.",
  fields: [
    { name: "serverUrl", label: "Server", type: "url", defaultValue: "https://ntfy.sh" },
    { name: "topic", label: "Topic", type: "password", placeholder: "a-long-random-name", help: "Anyone who knows a topic on ntfy.sh can read it, so make it long and random." },
    { name: "accessToken", label: "Access token", type: "password", optional: true, help: "Only for servers that require sign-in." },
  ],
  schema: z.object({
    serverUrl: httpsUrl,
    topic: z.string().trim().regex(/^[-_A-Za-z0-9]{1,64}$/, "Letters, numbers, - and _ only"),
    accessToken: z.preprocess((v) => (v === "" ? undefined : v), z.string().trim().max(200).optional()),
  }),
  hint: (c) => `${safeHost(c.serverUrl)} · topic ${last4(c.topic)}`,
  async send(m, c, ctx) {
    const res = await ctx.transport({
      url: c.serverUrl.replace(/\/+$/, "") + "/",
      headers: { "content-type": "application/json", ...(c.accessToken ? { authorization: `Bearer ${c.accessToken}` } : {}) },
      body: JSON.stringify({ topic: c.topic, title: m.title, message: m.body, ...(m.url ? { click: m.url } : {}), tags: ["books"] }),
    });
    expectOk(res, "ntfy");
  },
};

const gotify: Provider<{ serverUrl: string; appToken: string }> = {
  kind: "gotify",
  name: "Gotify",
  description: "Sends to your self-hosted Gotify server using an application token.",
  fields: [
    { name: "serverUrl", label: "Server", type: "url", placeholder: "https://gotify.example.com" },
    { name: "appToken", label: "Application token", type: "password" },
  ],
  schema: z.object({ serverUrl: httpsUrl, appToken: z.string().trim().min(5).max(200) }),
  hint: (c) => `${safeHost(c.serverUrl)} · token ${last4(c.appToken)}`,
  async send(m, c, ctx) {
    const res = await ctx.transport({
      url: c.serverUrl.replace(/\/+$/, "") + "/message",
      headers: { "content-type": "application/json", "x-gotify-key": c.appToken },
      body: JSON.stringify({ title: m.title, message: withLink(m), priority: 5, ...(m.url ? { extras: { "client::notification": { click: { url: m.url } } } } : {}) }),
    });
    expectOk(res, "Gotify");
  },
};

const webhook: Provider<{ url: string; signingSecret?: string | undefined }> = {
  kind: "webhook",
  name: "Webhook",
  description: "POSTs JSON to any URL, for Home Assistant, n8n and similar. Optionally signed with HMAC-SHA256.",
  fields: [
    { name: "url", label: "URL", type: "password", placeholder: "https://…" },
    { name: "signingSecret", label: "Signing secret", type: "password", optional: true, help: "If set, each request carries X-CertForge-Signature: sha256=<HMAC of the body>." },
  ],
  schema: z.object({
    url: httpsUrl,
    signingSecret: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(16, "At least 16 characters").max(200).optional()),
  }),
  hint: (c) => `${safeHost(c.url)}${c.signingSecret ? " · signed" : ""}`,
  async send(m, c, ctx) {
    const body = JSON.stringify({ event: "certforge.notification", kind: m.kind, title: m.title, body: m.body, url: m.url ?? null, sentAt: new Date().toISOString() });
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (c.signingSecret) headers["x-certforge-signature"] = `sha256=${createHmac("sha256", c.signingSecret).update(body).digest("hex")}`;
    const res = await ctx.transport({ url: c.url, headers, body });
    expectOk(res, "The webhook");
  },
};

const email: Provider<{ address: string }> = {
  kind: "email",
  name: "Email",
  description: "Sends a plain-text email. Needs the administrator to set up SMTP.",
  fields: [{ name: "address", label: "Email address", type: "email" }],
  schema: z.object({ address: z.string().trim().email("Enter an email address").max(254) }),
  hint: (c) => {
    const [user = "", domain = ""] = c.address.split("@");
    return `${user.slice(0, 1)}•••@${domain}`;
  },
  async send(m, c, ctx) {
    if (!ctx.email) throw new OutboundError("Email is not set up on this server. Ask an administrator to configure SMTP.", false);
    try {
      await ctx.email(c.address, m);
    } catch (error) {
      const e = error as { responseCode?: number; message?: string };
      throw new OutboundError(`The mail server refused the message${e.responseCode ? ` (${e.responseCode})` : ""}.`, !e.responseCode || e.responseCode >= 400 && e.responseCode < 500);
    }
  },
};

/** Push services browsers use. Subscriptions pointing anywhere else are refused. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /^web\.push\.apple\.com$/, /(^|\.)notify\.windows\.com$/];

export const pushSubscriptionSchema = z.object({
  endpoint: z
    .string()
    .url()
    .max(1000)
    .refine((u) => u.startsWith("https://") && PUSH_HOSTS.some((re) => re.test(new URL(u).hostname.toLowerCase())), "Unsupported push service"),
  keys: z.object({ p256dh: z.string().min(20).max(200), auth: z.string().min(8).max(100) }),
  device: z.string().trim().max(80).optional(),
});

const webpush: Provider<z.infer<typeof pushSubscriptionSchema>> = {
  kind: "webpush",
  name: "This browser",
  description: "Notifications from your browser or installed app, even when CertForge is closed.",
  fields: [],
  schema: pushSubscriptionSchema,
  hint: (c) => `${c.device || "Browser"} · ${new URL(c.endpoint).hostname}`,
  async send(m, c, ctx) {
    if (!ctx.vapid) throw new OutboundError("Push keys are not available.", true);
    const details = generateRequestDetails({ endpoint: c.endpoint, keys: c.keys }, JSON.stringify({ title: m.title, body: m.body, url: m.url ?? "/" }), {
      vapidDetails: ctx.vapid,
      TTL: 24 * 3600,
      contentEncoding: "aes128gcm",
      urgency: "normal",
    });
    const res = await ctx.transport({ url: details.endpoint, headers: details.headers as Record<string, string>, body: details.body ?? undefined });
    if (res.status === 404 || res.status === 410) throw new OutboundError("This browser's subscription has expired. Turn notifications on again in that browser.", false, true);
    expectOk(res, "The push service");
  },
};

export const PROVIDERS: Record<ChannelKind, Provider<never>> = {
  webpush: webpush as Provider<never>,
  email: email as Provider<never>,
  ntfy: ntfy as Provider<never>,
  discord: discord as Provider<never>,
  slack: slack as Provider<never>,
  telegram: telegram as Provider<never>,
  gotify: gotify as Provider<never>,
  webhook: webhook as Provider<never>,
};

export function getProvider(kind: string): Provider<unknown> | null {
  return (CHANNEL_KINDS as readonly string[]).includes(kind) ? (PROVIDERS[kind as ChannelKind] as unknown as Provider<unknown>) : null;
}

function safeHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "invalid URL";
  }
}
