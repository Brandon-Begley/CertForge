import "server-only";
import { redact } from "@certforge/core";
import { headers } from "next/headers";
import { db } from "./db";

/** Record a sensitive administrative action. Metadata is redacted before storage. */
export async function audit(actorId: string | null, action: string, target?: { type: string; id: string }, metadata: Record<string, unknown> = {}) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  await db().auditLog.create({
    data: { actorId, action, targetType: target?.type ?? null, targetId: target?.id ?? null, metadata: redact(metadata) as never, ipAddress: ip },
  });
}
