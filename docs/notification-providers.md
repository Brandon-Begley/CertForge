# Notification providers (design)

> **Status:** implemented (2026-12-18) in `packages/notifications`, the worker (`apps/worker/src/reminders.ts`)
> and Settings → Notifications. Providers: Web Push, email (SMTP), ntfy, Discord, Slack, Telegram, Gotify and a
> generic signed webhook. Not yet: Microsoft Teams, Matrix, quiet hours, a dead-letter queue (failed
> deliveries are recorded and retried three times, then left as failed).

## How it works today

- **Inbox first.** Every reminder is stored as a `notification` row (the bell). Each enabled channel gets a
  `notification_delivery` row and a pg-boss job; the delivery log holds status, attempt count and a redacted
  error, never secrets.
- **Scheduling.** The worker runs `notify.schedule` every five minutes. Reminders go out at the learner's
  chosen local time (or within three hours of it), deduplicated per user, kind and local day by a unique
  `(userId, dedupeKey)`. Rules: `packages/notifications/src/schedule.ts` (unit-tested).
- **Secrets.** Channel configs are AES-256-GCM encrypted JSON (ADR-0007), shown back only as a hint such as
  "Discord webhook …abcd". The SMTP password and the VAPID private key are encrypted the same way.
- **Web Push.** VAPID keys are generated on first use and stored encrypted. `public/sw.js` only shows
  notifications and opens CertForge pages; it caches nothing. Subscriptions must point at a known browser
  push service (FCM, Mozilla, Apple, Windows). The request is built with `web-push` and sent through the same
  guarded transport as everything else. Expired subscriptions (404/410) switch the channel off.
- **Test sends** happen immediately from the browser ("Send test") and also land in the inbox.

## Goals

- Many delivery channels behind one interface: Web Push (VAPID), email (SMTP), Discord, Slack, Microsoft
  Teams, Telegram, ntfy, Gotify, Matrix, generic webhook.
- Self-hosted first: no CertForge-operated relay and no telemetry.
- Credentials are secrets: encrypted at rest ([ADR-0007](adr/0007-secret-encryption.md)), never returned to
  the browser, and redacted from logs and errors (`packages/core/src/redact.ts`, already implemented and tested).

## Interface (planned, `packages/notifications`)

```ts
interface NotificationProvider<Config> {
  kind: string;                         // "discord", "smtp", "webpush", …
  configSchema: z.ZodType<Config>;      // validated before saving; secret fields are flagged
  secretFields: (keyof Config)[];       // encrypted at rest, shown as "••••" + last 4 characters
  send(msg: RenderedMessage, config: Config, ctx: SendContext): Promise<SendResult>;
  test?(config: Config, ctx: SendContext): Promise<SendResult>; // explicit "send test" button only
}
type SendResult = { ok: true } | { ok: false; retryable: boolean; error: string /* already redacted */ };
```

- **Channels** are owned by a user (personal webhook, push subscription) or by an admin (instance SMTP).
  Users never see another user's channels.
- **Messages** are rendered from templates on the server (plain text plus a simple Markdown subset), with
  user data escaped for each channel's syntax (Discord/Slack mention injection, Telegram MarkdownV2,
  and so on).
- **Delivery** runs in the worker via pg-boss: one job per (user, message), retries with backoff for
  retryable errors, and a dead-letter queue. Every attempt is recorded in a delivery log that holds no
  secrets.
- **Scheduling** respects the learner's timezone, study days and quiet hours. Each reminder kind is
  deduplicated per user per local day.

## Outbound request safety (SSRF)

Webhook-style providers send HTTP requests to URLs that users supply. Before each request:

1. Allow only `https:` (and `http:` only if an admin explicitly enables it for the instance).
2. Resolve DNS and refuse loopback, private, link-local, CGNAT, multicast and metadata ranges
   (`127/8, 10/8, 172.16/12, 192.168/16, 169.254/16, 100.64/10, ::1, fc00::/7, fe80::/10`, and so on), unless
   an admin adds an explicit allowlist entry, for example a LAN ntfy server.
3. Connect to the address that was checked (no second lookup), use no proxy environment variables,
   follow no redirects, enforce a 10-second timeout and cap the response at 64 KiB.
4. Use per-provider host allowlists where the provider is fixed (`discord.com`, `api.telegram.org`, …).

## Tests

Provider tests use local fake servers. **Automated tests never send real notifications.** The worker
refuses to deliver when `NODE_ENV=test`, unless a test injects a fake transport.
