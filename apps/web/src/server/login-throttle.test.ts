import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const t = await import("./login-throttle");

describe("per-account sign-in throttle", () => {
  it("locks an account after repeated failures, case-insensitively, and expires", () => {
    const now = 1_000_000;
    const key = t.accountKey({ username: "  Avery " })!;
    expect(key).toBe("avery");
    for (let i = 0; i < t.LOGIN_MAX_FAILURES - 1; i++) t.recordFailure(key, now);
    expect(t.isLockedOut(key, now)).toBe(false);
    t.recordFailure(key, now);
    expect(t.isLockedOut(t.accountKey({ username: "AVERY" })!, now)).toBe(true);
    expect(t.isLockedOut("someone-else", now)).toBe(false);
    expect(t.isLockedOut(key, now + t.LOGIN_WINDOW_MS + 1)).toBe(false);
  });

  it("clears on success and ignores bodies without an identifier", () => {
    const key = t.accountKey({ email: "Lee@Example.test" })!;
    t.recordFailure(key);
    t.clearFailures(key);
    expect(t.isLockedOut(key)).toBe(false);
    expect(t.accountKey({ password: "x" })).toBeNull();
    expect(t.accountKey(null)).toBeNull();
  });
});
