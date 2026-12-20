import "server-only";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { loadEnvConfig } from "@next/env";
import { z } from "zod";

const schema = z.object({
  CERTFORGE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters (openssl rand -base64 32)"),
  DATABASE_URL: z.string().min(1),
  CERTFORGE_DATA_DIR: z.string().default("/data"),
  CERTFORGE_PACKS_DIR: z.string().default("/app/certification-packs"),
  CERTFORGE_BACKUP_DIR: z.string().default("/backups"),
  CERTFORGE_ENCRYPTION_KEY: z.string().optional(),
  CERTFORGE_SETUP_TOKEN: z.string().optional(),
  CERTFORGE_TRUSTED_ORIGINS: z.string().optional(),
  CERTFORGE_CLIENT_IP_HEADER: z
    .string()
    .optional()
    .transform((v) => (v?.trim() || "x-forwarded-for").toLowerCase())
    .pipe(z.string().regex(/^[a-z0-9-]+$/, "must be an HTTP header name")),
  CERTFORGE_TRUSTED_PROXIES: z.string().optional(),
  /**
   * Pack catalog for "Add a certification" (admin only, fetched only when an admin opens that page).
   * "off" disables it. HTTPS is required except for loopback addresses (local testing).
   */
  CERTFORGE_CATALOG_URL: z.string().optional(),
});

export type Env = z.infer<typeof schema> & { trustedOrigins: string[]; trustedProxies: string[]; secureCookies: boolean };
let cached: Env | null = null;

/** Validated environment. Read lazily so `next build` works without runtime secrets. */
export function env(): Env {
  if (cached) return cached;
  // Local development: fall back to the repository-root .env (apps/web is two levels down).
  if (!process.env.CERTFORGE_URL && process.env.NODE_ENV !== "production") {
    const root = resolve(process.cwd(), "../..");
    if (existsSync(resolve(root, ".env"))) loadEnvConfig(root, true);
  }
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid CertForge configuration: ${problems}. See .env.example.`);
  }
  const e = parsed.data;
  const url = new URL(e.CERTFORGE_URL);
  const extra = (e.CERTFORGE_TRUSTED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  cached = {
    ...e,
    CERTFORGE_DATA_DIR: resolve(e.CERTFORGE_DATA_DIR),
    CERTFORGE_PACKS_DIR: resolve(e.CERTFORGE_PACKS_DIR),
    CERTFORGE_BACKUP_DIR: resolve(e.CERTFORGE_BACKUP_DIR),
    trustedOrigins: [url.origin, ...extra],
    trustedProxies: (e.CERTFORGE_TRUSTED_PROXIES ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    secureCookies: url.protocol === "https:",
  };
  return cached;
}
