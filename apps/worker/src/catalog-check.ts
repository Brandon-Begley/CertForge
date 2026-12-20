import type { Logger } from "@certforge/core";
import { CatalogError, compareWithInstalled, fetchCatalogIndex, getSetting, installFromCatalog, resolveCatalogUrl, setSetting, type Db } from "@certforge/database";
import { createNotification } from "@certforge/notifications";

/**
 * Daily catalog check, only when an administrator turned it on (Admin → Add a certification). It reads the
 * catalog index (a plain GET, nothing about this server is sent), records new packs and updates for the
 * admin page, optionally installs updates to packs already installed (never new packs), and tells
 * administrators once per catalog change. Returns the notification deliveries to queue.
 */
export async function checkCatalog(db: Db, catalogUrlEnv: string | undefined, log: Logger): Promise<string[]> {
  const settings = await getSetting(db, "catalog_updates");
  if (!settings.checkDaily) return [];
  const checkedAt = new Date().toISOString();
  let url: URL | null;
  try {
    url = resolveCatalogUrl(catalogUrlEnv);
  } catch (e) {
    await setSetting(db, "catalog_status", { checkedAt, error: (e as Error).message, updates: [], newPacks: [], autoUpdated: [] });
    return [];
  }
  if (!url) return [];

  let comparison: Awaited<ReturnType<typeof compareWithInstalled>>;
  let index: Awaited<ReturnType<typeof fetchCatalogIndex>>;
  try {
    index = await fetchCatalogIndex(url);
    comparison = await compareWithInstalled(db, index);
  } catch (e) {
    if (!(e instanceof CatalogError)) throw e;
    log.warn("catalog check failed", { error: e.message });
    await setSetting(db, "catalog_status", { checkedAt, error: e.message, updates: [], newPacks: [], autoUpdated: [] });
    return [];
  }

  const autoUpdated: Array<{ name: string; examCode: string; version: string }> = [];
  if (settings.autoUpdate) {
    for (const u of comparison.updates) {
      const entry = index.packs.find((p) => p.id === u.id && p.examCode === u.examCode)!;
      try {
        const outcome = await installFromCatalog(db, url, entry);
        if (outcome.ok && (outcome.result.plan.action === "update" || outcome.result.plan.action === "install")) {
          autoUpdated.push({ name: u.name, examCode: u.examCode, version: outcome.version });
          await db.auditLog.create({ data: { actorId: null, action: "packs.catalog_auto_updated", metadata: { id: u.id, examCode: u.examCode, from: u.installed, to: outcome.version, catalog: url.origin } } });
        } else {
          const why = outcome.ok ? (outcome.result.plan.action === "refused" ? outcome.result.plan.reason : outcome.result.plan.action) : outcome.reason;
          await db.auditLog.create({ data: { actorId: null, action: "packs.catalog_auto_update_skipped", metadata: { id: u.id, examCode: u.examCode, version: u.available, reason: String(why) } } });
        }
      } catch (e) {
        if (!(e instanceof CatalogError)) throw e;
        log.warn("catalog auto-update failed", { id: u.id, examCode: u.examCode, error: e.message });
      }
    }
  }

  const done = new Set(autoUpdated.map((a) => `${a.examCode}`));
  const updates = comparison.updates.filter((u) => !done.has(u.examCode));
  await setSetting(db, "catalog_status", { checkedAt, error: null, updates, newPacks: comparison.newPacks, autoUpdated });
  log.info("catalog checked", { updates: updates.length, newPacks: comparison.newPacks.length, autoUpdated: autoUpdated.length });

  // One notification per distinct catalog state, so the same news is never repeated daily.
  const parts: string[] = [];
  if (autoUpdated.length) parts.push(`Updated automatically: ${autoUpdated.map((a) => `${a.name} ${a.examCode} v${a.version}`).join(", ")}.`);
  if (updates.length) parts.push(`${updates.length} update${updates.length === 1 ? "" : "s"} available: ${updates.map((u) => `${u.name} ${u.examCode} v${u.available}`).join(", ")}.`);
  if (comparison.newPacks.length) parts.push(`${comparison.newPacks.length} certification${comparison.newPacks.length === 1 ? "" : "s"} you can add: ${comparison.newPacks.map((p) => `${p.name} ${p.examCode}`).join(", ")}.`);
  if (!parts.length) return [];
  const fingerprint = [...autoUpdated.map((a) => `a:${a.examCode}@${a.version}`), ...updates.map((u) => `u:${u.examCode}@${u.available}`), ...comparison.newPacks.map((p) => `n:${p.examCode}@${p.version}`)].sort().join(",");
  const dedupeKey = `catalog:${hash(fingerprint)}`;
  const admins = await db.user.findMany({ where: { role: "admin", banned: false }, select: { id: true } });
  const deliveries: string[] = [];
  for (const a of admins) {
    const created = await createNotification(db, a.id, { kind: "system", title: "Certification catalog", body: parts.join(" "), href: "/admin/catalog", dedupeKey });
    if (created) deliveries.push(...created.deliveryIds);
  }
  return deliveries;
}

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
