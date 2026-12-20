import "server-only";
import { constants } from "node:fs";
import { access, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { env } from "./env";

/**
 * The backup service (deploy/backup/backup.sh) writes backup sets into a shared volume; the web app only
 * reads them, and asks for a backup by creating a `.run-now` file. File names are validated against a
 * strict pattern before any path is built, so a request can never reach outside the backup directory.
 */
const SET_NAME = /^certforge-(\d{4}-\d{2}-\d{2})T(\d{2})(\d{2})Z$/;
const FILE_NAME = /^certforge-\d{4}-\d{2}-\d{2}T\d{4}Z(\.dump|-data\.tgz)$/;

const statusSchema = z.object({
  lastRunAt: z.string().nullable(),
  ok: z.boolean(),
  lastSuccessAt: z.string().nullable(),
  latest: z.string().nullable(),
  error: z.string().nullable(),
  keep: z.number(),
  time: z.string(),
});
export type BackupStatus = z.infer<typeof statusSchema>;

export interface BackupSet {
  name: string;
  takenAt: Date;
  database: { file: string; bytes: number } | null;
  data: { file: string; bytes: number } | null;
}

export function backupDir() {
  return env().CERTFORGE_BACKUP_DIR;
}

export function isBackupFileName(name: string) {
  return FILE_NAME.test(name);
}

/** Whether the backup volume is mounted and writable by the web app (it is not in local development). */
export async function backupsAvailable(): Promise<boolean> {
  try {
    await access(backupDir(), constants.R_OK | constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

export async function readBackupStatus(): Promise<BackupStatus | null> {
  try {
    const parsed = statusSchema.safeParse(JSON.parse(await readFile(join(backupDir(), ".status.json"), "utf8")));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function listBackups(): Promise<BackupSet[]> {
  let names: string[];
  try {
    names = await readdir(backupDir());
  } catch {
    return [];
  }
  const sets = new Map<string, BackupSet>();
  for (const file of names) {
    if (!isBackupFileName(file)) continue;
    const name = file.replace(/(\.dump|-data\.tgz)$/, "");
    const m = SET_NAME.exec(name);
    if (!m) continue;
    const bytes = (await stat(join(backupDir(), file)).catch(() => null))?.size ?? 0;
    const set = sets.get(name) ?? { name, takenAt: new Date(`${m[1]}T${m[2]}:${m[3]}:00Z`), database: null, data: null };
    if (file.endsWith(".dump")) set.database = { file, bytes };
    else set.data = { file, bytes };
    sets.set(name, set);
  }
  return [...sets.values()].sort((a, b) => b.takenAt.getTime() - a.takenAt.getTime());
}

/** Ask the backup service for a backup now; it checks every 20 seconds. */
export async function requestBackup(): Promise<void> {
  await writeFile(join(backupDir(), ".run-now"), new Date().toISOString());
}

export async function backupRequested(): Promise<boolean> {
  try {
    await access(join(backupDir(), ".run-now"));
    return true;
  } catch {
    return false;
  }
}
