import "server-only";

/**
 * Per-account sign-in throttle. It works alongside Better Auth's per-IP limiter and does not depend on
 * the client IP, which a client can spoof when the app is reached without a reverse proxy.
 * After MAX_FAILURES wrong passwords for one username/email within WINDOW_MS, further attempts for
 * that account are refused until the window expires. A successful sign-in clears the counter.
 * In-memory: one web process per instance (see ARCHITECTURE.md).
 */
export const LOGIN_MAX_FAILURES = 10;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;

const failures = new Map<string, { count: number; resetAt: number }>();

export function accountKey(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const id = typeof b.username === "string" ? b.username : typeof b.email === "string" ? b.email : null;
  return id ? id.trim().toLowerCase().slice(0, 254) : null;
}

export function isLockedOut(key: string, now = Date.now()): boolean {
  const f = failures.get(key);
  if (!f) return false;
  if (f.resetAt < now) {
    failures.delete(key);
    return false;
  }
  return f.count >= LOGIN_MAX_FAILURES;
}

export function recordFailure(key: string, now = Date.now()) {
  const f = failures.get(key);
  if (!f || f.resetAt < now) failures.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  else f.count++;
  if (failures.size > 10_000) {
    for (const [k, v] of failures) if (v.resetAt < now) failures.delete(k);
  }
}

export function clearFailures(key: string) {
  failures.delete(key);
}
