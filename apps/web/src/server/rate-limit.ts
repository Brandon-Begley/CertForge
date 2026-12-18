import "server-only";
import { headers } from "next/headers";
import { env } from "./env";

/**
 * Small fixed-window in-memory limiter for server actions that sit outside Better Auth's own limiter
 * (setup, registration). Single-process deployments only; good enough for a self-hosted instance.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export async function rateLimit(name: string, max: number, windowMs: number): Promise<boolean> {
  const h = await headers();
  // Right-most entry: the address the nearest proxy (or Next.js itself) saw. Left-most is client-controlled.
  const ip = h.get(env().CERTFORGE_CLIENT_IP_HEADER)?.split(",").at(-1)?.trim() || "local";
  const key = `${name}:${ip}`;
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  b.count++;
  return b.count <= max;
}
