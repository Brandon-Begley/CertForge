"use server";
import { randomToken, sha256Hex } from "@certforge/core";
import { compareWithInstalled, installFromCatalog, installPack, setSetting, syncBundledPacks } from "@certforge/database";
import { loadPack } from "@certforge/certification-engine";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/ui/form-message";
import { audit } from "@/server/audit";
import { backupsAvailable, requestBackup } from "@/server/backups";
import { CatalogError, fetchCatalog } from "@/server/catalog";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { requireRole } from "@/server/session";
import { createUserWithPassword, newUserSchema, UserExistsError } from "@/server/users";

const roleSchema = z.enum(["user", "editor", "admin"]);
const errorsOf = (e: z.ZodError) => Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message]));

// ---------------------------------------------------------------- users

export async function adminCreateUser(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireRole("admin");
  const parsed = newUserSchema.extend({ role: roleSchema }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: "Check the highlighted fields.", errors: errorsOf(parsed.error) };
  try {
    const user = await createUserWithPassword(db(), parsed.data, parsed.data.role);
    await audit(admin.id, "user.created", { type: "user", id: user.id }, { role: parsed.data.role, username: user.username });
  } catch (e) {
    if (e instanceof UserExistsError) return { message: e.message };
    throw e;
  }
  revalidatePath("/admin/users");
  return { ok: true, message: `Account created for ${parsed.data.username}. Share the temporary password privately and ask them to change it in Settings.` };
}

async function countOtherActiveAdmins(excludeId: string) {
  return db().user.count({ where: { role: "admin", banned: false, id: { not: excludeId } } });
}

export async function adminSetRole(form: FormData): Promise<void> {
  const admin = await requireRole("admin");
  const parsed = z.object({ userId: z.string().min(1), role: roleSchema }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return;
  const { userId, role } = parsed.data;
  const target = await db().user.findUnique({ where: { id: userId } });
  if (!target || target.role === role) return;
  // Never leave the instance without an administrator.
  if (target.role === "admin" && role !== "admin" && (await countOtherActiveAdmins(userId)) === 0) return;
  await db().user.update({ where: { id: userId }, data: { role } });
  await audit(admin.id, "user.role_changed", { type: "user", id: userId }, { from: target.role, to: role });
  revalidatePath("/admin/users");
}

export async function adminSetBanned(form: FormData): Promise<void> {
  const admin = await requireRole("admin");
  const parsed = z.object({ userId: z.string().min(1), banned: z.enum(["true", "false"]) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return;
  const banned = parsed.data.banned === "true";
  const { userId } = parsed.data;
  if (userId === admin.id) return; // cannot disable yourself
  const target = await db().user.findUnique({ where: { id: userId } });
  if (!target) return;
  if (banned && target.role === "admin" && (await countOtherActiveAdmins(userId)) === 0) return;
  await db().$transaction([
    db().user.update({ where: { id: userId }, data: { banned } }),
    ...(banned ? [db().session.deleteMany({ where: { userId } })] : []),
  ]);
  await audit(admin.id, banned ? "user.disabled" : "user.enabled", { type: "user", id: userId });
  revalidatePath("/admin/users");
}

export async function adminResetPassword(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireRole("admin");
  const parsed = z.object({ userId: z.string().min(1), password: z.string().min(12, "Use at least 12 characters").max(128) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: "Check the highlighted fields.", errors: errorsOf(parsed.error) };
  const { getAuth } = await import("@/server/auth");
  const hash = await (await getAuth().$context).password.hash(parsed.data.password);
  const d = db();
  const updated = await d.account.updateMany({ where: { userId: parsed.data.userId, providerId: "credential" }, data: { password: hash } });
  if (updated.count === 0) return { message: "That user has no password login." };
  await d.session.deleteMany({ where: { userId: parsed.data.userId } });
  await audit(admin.id, "user.password_reset", { type: "user", id: parsed.data.userId });
  return { ok: true, message: "Temporary password set and the user's sessions were signed out." };
}

// ---------------------------------------------------------------- registration

export async function adminSetRegistrationPolicy(form: FormData): Promise<void> {
  const admin = await requireRole("admin");
  const parsed = z.enum(["closed", "invite", "open"]).safeParse(form.get("policy"));
  if (!parsed.success) return;
  await setSetting(db(), "registration_policy", parsed.data);
  await audit(admin.id, "settings.registration_policy", undefined, { policy: parsed.data });
  revalidatePath("/admin/registration");
}

export type InviteState = (NonNullable<FormState> & { link?: string }) | null;

export async function adminCreateInvite(_: InviteState, form: FormData): Promise<InviteState> {
  const admin = await requireRole("admin");
  const parsed = z
    .object({
      email: z.preprocess((v) => (v === "" ? undefined : v), z.string().trim().toLowerCase().email("Enter a valid email").optional()),
      role: roleSchema,
      days: z.coerce.number().int().min(1).max(30),
      note: z.string().trim().max(200).optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: "Check the highlighted fields.", errors: errorsOf(parsed.error) };
  const token = randomToken(24);
  const invite = await db().invite.create({
    data: {
      tokenHash: sha256Hex(token),
      email: parsed.data.email ?? null,
      role: parsed.data.role,
      note: parsed.data.note || null,
      createdById: admin.id,
      expiresAt: new Date(Date.now() + parsed.data.days * 86_400_000),
    },
  });
  await audit(admin.id, "invite.created", { type: "invite", id: invite.id }, { role: parsed.data.role, days: parsed.data.days });
  revalidatePath("/admin/registration");
  return { ok: true, message: "Invitation created. Copy the link now — it is not shown again.", link: `${env().CERTFORGE_URL.replace(/\/$/, "")}/register?invite=${token}` };
}

export async function adminRevokeInvite(form: FormData): Promise<void> {
  const admin = await requireRole("admin");
  const id = String(form.get("id") ?? "");
  const res = await db().invite.updateMany({ where: { id, usedAt: null, revokedAt: null }, data: { revokedAt: new Date() } });
  if (res.count) await audit(admin.id, "invite.revoked", { type: "invite", id });
  revalidatePath("/admin/registration");
}

// ---------------------------------------------------------------- packs

export type PackActionState = (NonNullable<FormState> & { details?: string[] }) | null;

export async function adminSyncBundledPacks(_: PackActionState): Promise<PackActionState> {
  const admin = await requireRole("admin");
  const results = await syncBundledPacks(db(), env().CERTFORGE_PACKS_DIR);
  const details = results.map((r) => {
    const name = r.dir.split(/[\\/]/).slice(-2).join("/");
    if (!r.report.ok) return `${name}: rejected — ${r.report.errors.slice(0, 3).map((e) => `${e.file}: ${e.message}`).join("; ")}`;
    const p = r.result!.plan;
    return `${name}: ${p.action}${p.action === "refused" ? ` — ${p.reason}` : ""}`;
  });
  await audit(admin.id, "packs.sync_bundled", undefined, { results: details });
  revalidatePath("/admin/packs");
  return { ok: results.every((r) => r.report.ok), message: results.length ? "Bundled packs checked." : `No packs found in ${env().CERTFORGE_PACKS_DIR}.`, details };
}

export async function adminUploadPack(_: PackActionState, form: FormData): Promise<PackActionState> {
  const admin = await requireRole("admin");
  const file = form.get("archive");
  if (!(file instanceof File) || file.size === 0) return { message: "Choose a .zip pack archive." };
  if (!file.name.toLowerCase().endsWith(".zip")) return { message: "Pack archives must be .zip files." };
  const report = loadPack({ archive: new Uint8Array(await file.arrayBuffer()) });
  if (!report.ok || !report.pack) {
    await audit(admin.id, "packs.upload_rejected", undefined, { file: file.name, errors: report.errors.slice(0, 10) });
    return { message: `The pack was rejected (${report.errors.length} problem${report.errors.length === 1 ? "" : "s"}).`, details: report.errors.slice(0, 25).map((e) => `${e.file}${e.path ? ` [${e.path}]` : ""}: ${e.message}`) };
  }
  const allowDowngrade = form.get("allowDowngrade") === "on";
  const { plan } = await installPack(db(), report.pack, "upload", report.warnings, { allowDowngrade });
  await audit(admin.id, "packs.uploaded", undefined, { file: file.name, packId: report.pack.manifest.id, examCode: report.pack.manifest.exam.code, version: report.pack.manifest.version, action: plan.action });
  revalidatePath("/admin/packs");
  if (plan.action === "refused") return { message: `Not installed: ${plan.reason}.` };
  if (plan.action === "unchanged") return { ok: true, message: "This exact pack is already installed." };
  const details =
    plan.action === "update"
      ? [`Objectives: ${plan.objectives.created.length} new, ${plan.objectives.updated.length} kept (progress preserved), ${plan.objectives.retired.length} retired.`]
      : [`${plan.objectives.created.length} objectives installed.`];
  return { ok: true, message: `${report.pack.manifest.name} ${report.pack.manifest.exam.code} v${report.pack.manifest.version}: ${plan.action === "install" ? "installed" : "updated"}.`, details: [...details, ...(report.warnings.length ? [`${report.warnings.length} warning(s) — see the pack details.`] : [])] };
}

/** Install or update a pack from the catalog. The catalog is re-read here; nothing from the browser is trusted but the key. */
export async function adminInstallFromCatalog(_: PackActionState, form: FormData): Promise<PackActionState> {
  const admin = await requireRole("admin");
  const key = z.object({ id: z.string().min(1).max(80), examCode: z.string().min(1).max(40) }).safeParse(Object.fromEntries(form));
  if (!key.success) return { message: "Unknown pack." };
  const { id, examCode } = key.data;
  try {
    const catalog = await fetchCatalog();
    if (!catalog) return { message: "The catalog is turned off on this server." };
    const entry = catalog.index.packs.find((p) => p.id === id && p.examCode === examCode);
    if (!entry) return { message: "That pack is no longer in the catalog." };
    const outcome = await installFromCatalog(db(), catalog.url, entry);
    if (!outcome.ok && outcome.reason === "invalid") {
      await audit(admin.id, "packs.catalog_rejected", undefined, { id, examCode, version: entry.version, errors: outcome.errors.slice(0, 10) });
      return { message: `The pack failed validation (${outcome.errors.length} problem${outcome.errors.length === 1 ? "" : "s"}), so nothing was installed.`, details: outcome.errors.slice(0, 10).map((e) => `${e.file}: ${e.message}`) };
    }
    if (!outcome.ok) {
      await audit(admin.id, "packs.catalog_rejected", undefined, { id, examCode, reason: "manifest does not match catalog entry" });
      return { message: "The downloaded pack is not the one the catalog describes, so it was not installed." };
    }
    const { plan } = outcome.result;
    await audit(admin.id, "packs.catalog_installed", undefined, { id, examCode, version: outcome.version, action: plan.action, catalog: catalog.url.origin });
    // Not the catalog page itself: re-rendering it would replace this result message with the new status.
    for (const path of ["/certifications", "/admin/packs", "/onboarding"]) revalidatePath(path);
    if (plan.action === "refused") return { message: `Not installed: ${plan.reason}.` };
    if (plan.action === "unchanged") return { ok: true, message: "Already up to date." };
    return { ok: true, message: `${outcome.name} ${examCode} v${outcome.version} ${plan.action === "install" ? "installed" : "updated"}. Learners can pick it under Certifications.` };
  } catch (e) {
    if (e instanceof CatalogError) {
      await audit(admin.id, "packs.catalog_failed", undefined, { id, examCode, error: e.message });
      return { message: e.message };
    }
    throw e;
  }
}

/** Update every installed pack that has a newer version in the catalog. */
export async function adminUpdateAllFromCatalog(_: PackActionState): Promise<PackActionState> {
  const admin = await requireRole("admin");
  try {
    const catalog = await fetchCatalog();
    if (!catalog) return { message: "The catalog is turned off on this server." };
    const { updates } = await compareWithInstalled(db(), catalog.index);
    if (!updates.length) return { ok: true, message: "Everything is up to date." };
    const details: string[] = [];
    let updated = 0;
    for (const u of updates) {
      const entry = catalog.index.packs.find((p) => p.id === u.id && p.examCode === u.examCode)!;
      try {
        const outcome = await installFromCatalog(db(), catalog.url, entry);
        if (outcome.ok && outcome.result.plan.action === "update") {
          updated++;
          details.push(`${u.name} ${u.examCode}: v${u.installed} → v${outcome.version}`);
          await audit(admin.id, "packs.catalog_installed", undefined, { id: u.id, examCode: u.examCode, version: outcome.version, action: "update", catalog: catalog.url.origin });
        } else {
          details.push(`${u.name} ${u.examCode}: not updated (${outcome.ok ? (outcome.result.plan.action === "refused" ? outcome.result.plan.reason : outcome.result.plan.action) : outcome.reason === "invalid" ? "failed validation" : "didn't match the catalog"})`);
        }
      } catch (e) {
        if (!(e instanceof CatalogError)) throw e;
        details.push(`${u.name} ${u.examCode}: ${e.message}`);
      }
    }
    for (const path of ["/certifications", "/admin/packs", "/onboarding", "/admin/catalog"]) revalidatePath(path);
    return { ok: updated === updates.length, message: `Updated ${updated} of ${updates.length} pack${updates.length === 1 ? "" : "s"}.`, details };
  } catch (e) {
    if (e instanceof CatalogError) return { message: e.message };
    throw e;
  }
}

export async function adminSaveCatalogUpdates(form: FormData): Promise<void> {
  const admin = await requireRole("admin");
  const checkDaily = form.get("checkDaily") === "on";
  const autoUpdate = checkDaily && form.get("autoUpdate") === "on";
  await setSetting(db(), "catalog_updates", { checkDaily, autoUpdate });
  await audit(admin.id, "packs.catalog_settings", undefined, { checkDaily, autoUpdate });
  revalidatePath("/admin/catalog");
}

export async function adminSetPackEnabled(form: FormData): Promise<void> {
  const admin = await requireRole("admin");
  const parsed = z.object({ id: z.string().min(1), enabled: z.enum(["true", "false"]) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return;
  const enabled = parsed.data.enabled === "true";
  await db().certificationPack.update({ where: { id: parsed.data.id }, data: { enabled } });
  await audit(admin.id, enabled ? "packs.enabled" : "packs.disabled", { type: "certification_pack", id: parsed.data.id });
  revalidatePath("/admin/packs");
}

// ---------------------------------------------------------------- backups

export async function adminRequestBackup() {
  const admin = await requireRole("admin");
  if (!(await backupsAvailable())) return;
  await requestBackup();
  await audit(admin.id, "backup.requested");
  revalidatePath("/admin/backups");
}
