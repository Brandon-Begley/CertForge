import { exportUserData } from "@/server/account-data";
import { getCurrentUser } from "@/server/session";

export const dynamic = "force-dynamic";

/** Download everything CertForge stores about the signed-in person, as JSON. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const data = await exportUserData(user.id);
  const name = `certforge-${(user.username ?? "account").replace(/[^a-z0-9._-]/gi, "_")}-${data.exportedAt.slice(0, 10)}.json`;
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
