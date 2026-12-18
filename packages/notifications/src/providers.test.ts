import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { HttpRequest, Transport } from "./net";
import { getProvider, pushSubscriptionSchema, type Message } from "./providers";

const msg: Message = { kind: "test", title: "Time to study <now>", body: "Hi @everyone & co", url: "https://certforge.example/dashboard" };

function fake(status = 200): { transport: Transport; sent: HttpRequest[] } {
  const sent: HttpRequest[] = [];
  return { sent, transport: async (r) => (sent.push(r), { status, body: "" }) };
}

describe("providers", () => {
  it("discord never pings anyone", async () => {
    const p = getProvider("discord")!;
    const cfg = p.schema.parse({ webhookUrl: "https://discord.com/api/webhooks/1/abcd" });
    const f = fake(204);
    await p.send(msg, cfg, { transport: f.transport });
    expect(JSON.parse(String(f.sent[0]!.body)).allowed_mentions).toEqual({ parse: [] });
    expect(p.hint(cfg)).toBe("Discord webhook …abcd");
  });

  it("rejects webhook URLs for the wrong service", () => {
    expect(getProvider("discord")!.schema.safeParse({ webhookUrl: "https://evil.example/api/webhooks/1" }).success).toBe(false);
    expect(getProvider("slack")!.schema.safeParse({ webhookUrl: "https://hooks.slack.com.evil.example/services/x" }).success).toBe(false);
  });

  it("slack escapes markup", async () => {
    const p = getProvider("slack")!;
    const f = fake();
    await p.send(msg, p.schema.parse({ webhookUrl: "https://hooks.slack.com/services/T/B/x" }), { transport: f.transport });
    expect(JSON.parse(String(f.sent[0]!.body)).text).toContain("&lt;now&gt;");
  });

  it("webhook signs the body when a secret is set", async () => {
    const p = getProvider("webhook")!;
    const f = fake();
    await p.send(msg, p.schema.parse({ url: "https://hooks.example/x", signingSecret: "0123456789abcdef" }), { transport: f.transport });
    const req = f.sent[0]!;
    const expected = createHmac("sha256", "0123456789abcdef").update(String(req.body)).digest("hex");
    expect(req.headers!["x-certforge-signature"]).toBe(`sha256=${expected}`);
  });

  it("ntfy sends JSON to the server root with the token as a header", async () => {
    const p = getProvider("ntfy")!;
    const f = fake();
    await p.send(msg, p.schema.parse({ serverUrl: "https://ntfy.sh", topic: "my-topic", accessToken: "tk_secret" }), { transport: f.transport });
    expect(f.sent[0]!.url).toBe("https://ntfy.sh/");
    expect(f.sent[0]!.headers!.authorization).toBe("Bearer tk_secret");
    expect(JSON.parse(String(f.sent[0]!.body))).toMatchObject({ topic: "my-topic", click: msg.url });
  });

  it("reports server errors as retryable and client errors as not", async () => {
    const p = getProvider("gotify")!;
    const cfg = p.schema.parse({ serverUrl: "https://gotify.example", appToken: "AbCdEf123" });
    await expect(p.send(msg, cfg, { transport: fake(503).transport })).rejects.toMatchObject({ retryable: true });
    await expect(p.send(msg, cfg, { transport: fake(401).transport })).rejects.toMatchObject({ retryable: false });
  });

  it("email without SMTP explains itself", async () => {
    const p = getProvider("email")!;
    await expect(p.send(msg, p.schema.parse({ address: "a@example.com" }), { transport: fake().transport, email: null })).rejects.toThrow(/SMTP/);
  });

  it("push subscriptions must point at a real push service", () => {
    const keys = { p256dh: "B".repeat(87), auth: "A".repeat(22) };
    expect(pushSubscriptionSchema.safeParse({ endpoint: "https://fcm.googleapis.com/fcm/send/abc", keys }).success).toBe(true);
    expect(pushSubscriptionSchema.safeParse({ endpoint: "https://169.254.169.254/latest", keys }).success).toBe(false);
    expect(pushSubscriptionSchema.safeParse({ endpoint: "https://fcm.googleapis.com.evil.example/x", keys }).success).toBe(false);
  });
});
