import { z } from "zod";
import type { Db } from "./client";

/** Typed instance settings stored in app_setting. Add new keys here with a schema and default. */
export const SETTINGS = {
  registration_policy: { schema: z.enum(["closed", "invite", "open"]), default: "closed" as const },
  instance_name: { schema: z.string().min(1).max(80), default: "CertForge" },
  setup_completed_at: { schema: z.string().nullable(), default: null as string | null },
  /** SHA-256 of the first-run setup token; cleared when setup completes. */
  setup_token_hash: { schema: z.string().nullable(), default: null as string | null },
  /** ISO timestamp written by the worker every minute (health check). */
  worker_heartbeat: { schema: z.string().nullable(), default: null as string | null },
} as const;

export type SettingKey = keyof typeof SETTINGS;
export type SettingValue<K extends SettingKey> = z.infer<(typeof SETTINGS)[K]["schema"]>;

export async function getSetting<K extends SettingKey>(db: Pick<Db, "appSetting">, key: K): Promise<SettingValue<K>> {
  const row = await db.appSetting.findUnique({ where: { key } });
  if (!row) return SETTINGS[key].default as SettingValue<K>;
  const parsed = SETTINGS[key].schema.safeParse(row.value);
  return (parsed.success ? parsed.data : SETTINGS[key].default) as SettingValue<K>;
}

export async function setSetting<K extends SettingKey>(db: Pick<Db, "appSetting">, key: K, value: SettingValue<K>): Promise<void> {
  const v = SETTINGS[key].schema.parse(value);
  await db.appSetting.upsert({ where: { key }, create: { key, value: v as never }, update: { value: v as never } });
}
