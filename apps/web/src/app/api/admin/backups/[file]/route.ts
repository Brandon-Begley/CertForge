import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import { audit } from "@/server/audit";
import { backupDir, isBackupFileName } from "@/server/backups";
import { getCurrentUser, hasRole } from "@/server/session";

export const dynamic = "force-dynamic";

/** Download one backup file. Administrators only; every download is recorded in the audit log. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const user = await getCurrentUser();
  if (!user || !hasRole(user, "admin")) return new Response("Not found", { status: 404 });
  const { file } = await params;
  // Strict pattern before any path is built: no separators, no "..", only files the backup service writes.
  if (!isBackupFileName(file)) return new Response("Not found", { status: 404 });
  const path = join(backupDir(), file);
  const info = await stat(path).catch(() => null);
  if (!info?.isFile()) return new Response("Not found", { status: 404 });
  await audit(user.id, "backup.downloaded", { type: "backup", id: file });
  const body = Readable.toWeb(createReadStream(path)) as ReadableStream;
  return new Response(body, {
    headers: {
      "Content-Type": file.endsWith(".dump") ? "application/octet-stream" : "application/gzip",
      "Content-Length": String(info.size),
      "Content-Disposition": `attachment; filename="${file}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
