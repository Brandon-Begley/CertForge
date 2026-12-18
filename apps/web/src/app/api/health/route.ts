import { getDb } from "@certforge/database";
import { APP_VERSION } from "@certforge/core";

export const dynamic = "force-dynamic";

/** Liveness + database readiness for container health checks. Reveals no configuration. */
export async function GET() {
  try {
    await getDb().$queryRaw`SELECT 1`;
    return Response.json({ status: "ok", version: APP_VERSION }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ status: "error", version: APP_VERSION }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
