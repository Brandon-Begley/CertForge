/**
 * Install/update planning. Pure: compares a validated pack against what is installed and describes
 * what will change. The database layer applies the plan in one transaction.
 *
 * Rules (docs/certification-pack-spec.md §7):
 *  - A pack row is identified by (pack id, exam code). A different exam code is a different certification;
 *    progress is never merged across exam codes.
 *  - Content is matched by stable id. Matching ids keep learner progress.
 *  - Ids that disappear are retired, not deleted, so history and progress remain readable.
 *  - Installing an older version over a newer one is refused unless explicitly allowed.
 */
import { compareSemver } from "@certforge/core";
import type { ParsedPack } from "./validate";

export interface InstalledPackState {
  version: string;
  checksum: string;
  domainIds: string[];
  objectiveIds: string[];
}

export interface EntityChanges {
  created: string[];
  updated: string[];
  retired: string[];
}

export type InstallPlan =
  | { action: "install"; packId: string; examCode: string; version: string; domains: EntityChanges; objectives: EntityChanges }
  | { action: "update"; packId: string; examCode: string; fromVersion: string; version: string; domains: EntityChanges; objectives: EntityChanges }
  | { action: "unchanged"; packId: string; examCode: string; version: string }
  | { action: "refused"; packId: string; examCode: string; reason: string };

function diff(next: string[], current: string[]): EntityChanges {
  const cur = new Set(current);
  const nxt = new Set(next);
  return {
    created: next.filter((id) => !cur.has(id)),
    updated: next.filter((id) => cur.has(id)),
    retired: current.filter((id) => !nxt.has(id)),
  };
}

export function allObjectiveIds(pack: ParsedPack): string[] {
  return pack.objectives.domains.flatMap((d) => d.objectives.flatMap((o) => [o.id, ...o.children.map((c) => c.id)]));
}

export function planInstall(pack: ParsedPack, installed: InstalledPackState | null, options: { allowDowngrade?: boolean } = {}): InstallPlan {
  const { id: packId, version } = pack.manifest;
  const examCode = pack.manifest.exam.code;
  const domainIds = pack.objectives.domains.map((d) => d.id);
  const objectiveIds = allObjectiveIds(pack);

  if (!installed) {
    return { action: "install", packId, examCode, version, domains: diff(domainIds, []), objectives: diff(objectiveIds, []) };
  }
  if (installed.checksum === pack.checksum) return { action: "unchanged", packId, examCode, version };

  const cmp = compareSemver(version, installed.version);
  if (cmp < 0 && !options.allowDowngrade) {
    return { action: "refused", packId, examCode, reason: `Installed version ${installed.version} is newer than ${version}` };
  }
  if (cmp === 0) {
    return { action: "refused", packId, examCode, reason: `Version ${version} is already installed with different contents; bump the pack version` };
  }
  return {
    action: "update",
    packId,
    examCode,
    fromVersion: installed.version,
    version,
    domains: diff(domainIds, installed.domainIds),
    objectives: diff(objectiveIds, installed.objectiveIds),
  };
}
