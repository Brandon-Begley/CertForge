import { describe, expect, it } from "vitest";
import { redact, redactText } from "./redact";

describe("redaction", () => {
  it("redacts sensitive keys recursively", () => {
    const out = redact({ user: "a", password: "hunter2", nested: { apiKey: "k", ok: 1 }, list: [{ token: "t" }] });
    expect(out).toEqual({ user: "a", password: "[REDACTED]", nested: { apiKey: "[REDACTED]", ok: 1 }, list: [{ token: "[REDACTED]" }] });
  });

  it("redacts webhook URLs and tokens inside text", () => {
    expect(redactText("POST https://discord.com/api/webhooks/123/SECRET failed")).toBe(
      "POST https://discord.com/api/webhooks/[REDACTED] failed",
    );
    expect(redactText("GET https://api.telegram.org/bot123456:AA-bbb/sendMessage")).toBe(
      "GET https://api.telegram.org/bot[REDACTED]/sendMessage",
    );
    expect(redactText("smtp://user:pa55@mail.example.com")).toBe("smtp://[REDACTED]@mail.example.com");
    expect(redactText("Authorization: Bearer abc.def")).toBe("Authorization: Bearer [REDACTED]");
    expect(redactText("https://x.test/a?token=abc&b=1")).toBe("https://x.test/a?token=[REDACTED]&b=1");
  });

  it("redacts key=value secrets echoed in free text", () => {
    expect(redactText("busy token=abc123, retry")).toBe("busy token=[REDACTED], retry");
    expect(redactText('{"api_key": "k-999"}')).toBe('{"api_key": "[REDACTED]"}');
    expect(redactText("password: hunter2")).toBe("password: [REDACTED]");
    expect(redactText("a tokenizer is fine")).toBe("a tokenizer is fine");
  });

  it("handles errors without leaking secrets in messages", () => {
    const e = new Error("connect failed for https://hooks.slack.com/services/T/B/XYZ");
    expect(redact({ error: e })).toEqual({ error: { name: "Error", message: "connect failed for https://hooks.slack.com/services/[REDACTED]" } });
  });
});
