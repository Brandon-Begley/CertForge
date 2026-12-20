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
  /** Outbound notification policy: allow http://, and hosts that may resolve to private addresses. */
  notify_policy: {
    schema: z.object({ allowHttp: z.boolean(), privateHosts: z.array(z.string().max(253)).max(50) }),
    default: { allowHttp: false, privateHosts: [] as string[] },
  },
  /** Instance SMTP server for the email channel. `passwordEnc` is encrypted (ADR-0007). */
  smtp: {
    schema: z
      .object({
        host: z.string().min(1).max(253),
        port: z.number().int().min(1).max(65535),
        secure: z.boolean(),
        user: z.string().max(200).nullable(),
        passwordEnc: z.string().nullable(),
        from: z.string().min(3).max(254),
      })
      .nullable(),
    default: null as null | { host: string; port: number; secure: boolean; user: string | null; passwordEnc: string | null; from: string },
  },
  /** Remote catalog: check once a day for new packs and updates; optionally install updates to installed packs. */
  catalog_updates: {
    schema: z.object({ checkDaily: z.boolean(), autoUpdate: z.boolean() }),
    default: { checkDaily: false, autoUpdate: false },
  },
  /** Result of the last daily catalog check (written by the worker). */
  catalog_status: {
    schema: z
      .object({
        checkedAt: z.string(),
        error: z.string().nullable(),
        updates: z.array(z.object({ id: z.string(), examCode: z.string(), name: z.string(), installed: z.string(), available: z.string() })),
        newPacks: z.array(z.object({ id: z.string(), examCode: z.string(), name: z.string(), version: z.string() })),
        autoUpdated: z.array(z.object({ name: z.string(), examCode: z.string(), version: z.string() })),
      })
      .nullable(),
    default: null as null | {
      checkedAt: string;
      error: string | null;
      updates: Array<{ id: string; examCode: string; name: string; installed: string; available: string }>;
      newPacks: Array<{ id: string; examCode: string; name: string; version: string }>;
      autoUpdated: Array<{ name: string; examCode: string; version: string }>;
    },
  },
  /** Web Push VAPID key pair; the private key is encrypted (ADR-0007). */
  vapid: {
    schema: z.object({ publicKey: z.string(), privateKeyEnc: z.string() }).nullable(),
    default: null as null | { publicKey: string; privateKeyEnc: string },
  },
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
