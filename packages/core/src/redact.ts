/** Remove secrets from values before they are logged or stored in delivery logs. */

const SENSITIVE_KEY = /pass(word)?|secret|token|api[-_]?key|authorization|cookie|webhook|private|credential|signature|session/i;

/** Patterns for secrets that can appear inside free text (URLs, error messages). */
const INLINE_PATTERNS: Array<[RegExp, string]> = [
  // Discord / Slack style webhook URLs: keep host, drop the path secret
  [/(https?:\/\/[^\s/]*(discord(app)?\.com|hooks\.slack\.com)\/(api\/)?(webhooks|services)\/)[^\s"']+/gi, "$1[REDACTED]"],
  // Telegram bot tokens in URLs: /bot123456:ABC.../
  [/\/bot\d+:[A-Za-z0-9_-]+/g, "/bot[REDACTED]"],
  // user:password@ in URLs
  [/(\b[a-z][a-z0-9+.-]*:\/\/)[^\s:@/]+:[^\s@/]+@/gi, "$1[REDACTED]@"],
  // Bearer tokens
  [/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi, "$1 [REDACTED]"],
  // query-string secrets
  [/([?&](token|key|secret|password|access_token|api_key)=)[^&\s"']+/gi, "$1[REDACTED]"],
  // key=value / key: value pairs in free text (e.g. an error body echoing a token)
  [/(\b(token|secret|password|passwd|access_token|api[-_]?key|apikey)\b["']?\s*[=:]\s*["']?)[^\s"'&,;]+/gi, "$1[REDACTED]"],
];

export function redactText(text: string): string {
  return INLINE_PATTERNS.reduce((acc, [re, rep]) => acc.replace(re, rep), text);
}

export function redact(value: unknown, depth = 0): unknown {
  if (depth > 8) return "[TRUNCATED]";
  if (typeof value === "string") return redactText(value);
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  if (value instanceof Error) return { name: value.name, message: redactText(value.message) };
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = SENSITIVE_KEY.test(k) && v != null && v !== "" ? "[REDACTED]" : redact(v, depth + 1);
    }
    return out;
  }
  return value;
}
