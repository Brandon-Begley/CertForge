import { compareSemver } from "@certforge/core";
import type { CatalogEntry } from "@certforge/schemas";
import { CircleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { EmptyState, Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { CatalogError, fetchCatalog } from "@/server/catalog";
import { db } from "@/server/db";
import { requireRole } from "@/server/session";
import { InstallFromCatalog } from "./install-button";
import { CertBadge, VendorBadge } from "@/components/cert-badge";
import { groupByVendor } from "@/lib/vendor-groups";

export const dynamic = "force-dynamic";
export const metadata = { title: "Add a certification" };

export default async function CatalogPage() {
  await requireRole("admin");
  let catalog: Awaited<ReturnType<typeof fetchCatalog>> = null;
  let error: string | null = null;
  try {
    catalog = await fetchCatalog();
  } catch (e) {
    if (!(e instanceof CatalogError)) throw e;
    error = e.message;
  }
  const installed = await db().certificationPack.findMany({ select: { packId: true, examCode: true, version: true } });
  const installedVersion = new Map(installed.map((p) => [`${p.packId}|${p.examCode}`, p.version]));

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-serif text-xl font-semibold">Add a certification</h2>
        <p className="mt-0.5 text-sm text-text-2">
          Certification packs from the catalog. Installing downloads the pack, checks its checksum and validates every file, exactly like an upload.
          Packs contain study content only, never code.
        </p>
      </div>

      {error ? (
        <Notice tone="danger" title="The catalog couldn't be loaded">
          {error} You can still upload a pack archive under Certification packs.
        </Notice>
      ) : null}
      {!catalog && !error ? <Notice title="The catalog is turned off on this server (CERTFORGE_CATALOG_URL=off).">You can still upload a pack archive under Certification packs.</Notice> : null}

      {catalog ? (
        <Panel>
          <PanelHeader title={catalog.index.name} description={<span className="break-all">{catalog.url.href} · updated {catalog.index.updatedAt}</span>} />
          {catalog.index.packs.length === 0 ? (
            <PanelBody>
              <EmptyState title="This catalog lists no packs yet" />
            </PanelBody>
          ) : (
            <div className="divide-y">
              {groupByVendor(catalog.index.packs, (p) => p.vendor, (p) => p.certification ?? p.name).map((g) => (
                <section key={g.slug} aria-label={g.vendor}>
                  <h3 className="flex items-center gap-2 bg-surface-2/60 px-5 py-2.5 text-sm font-semibold">
                    <VendorBadge vendor={g.vendor} className="size-6" />
                    {g.vendor}
                    <span className="font-normal text-text-3">{g.examCount}</span>
                  </h3>
                  <ul className="divide-y border-t">
                    {g.certifications.flatMap((c) => c.exams).map((p) => (
                      <CatalogRow key={`${p.id}|${p.examCode}`} entry={p} current={installedVersion.get(`${p.id}|${p.examCode}`) ?? null} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </Panel>
      ) : null}
    </div>
  );
}

function CatalogRow({ entry: p, current }: { entry: CatalogEntry; current: string | null }) {
  const cmp = current ? compareSemver(p.version, current) : 1;
  const label = `${p.name} ${p.examCode}`;
  return (
    <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <CertBadge name={p.name} vendor={p.vendor} code={p.examCode} size="sm" />
        <div className="min-w-0">
        <p className="font-medium">
          {p.name} <span className="text-text-2">{p.examCode}</span>
          <span className="ml-2 text-xs text-text-3">
            {p.vendor} · v{p.version} · {Math.ceil(p.archive.bytes / 1024)} KB
          </span>
        </p>
        {p.description ? <p className="mt-1 max-w-2xl text-sm text-text-2">{p.description}</p> : null}
        {p.counts ? (
          <p className="mt-1 text-xs text-text-3">
            {p.counts.objectives} objectives · {p.counts.lessons} lessons · {p.counts.questions} practice questions{p.counts.flashcards ? ` · ${p.counts.flashcards} flashcards` : ""} · {p.counts.resources} linked resources
          </p>
        ) : null}
        {p.contentNote ? (
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-warning">
            <CircleAlert className="size-3.5" aria-hidden /> {p.contentNote}
          </p>
        ) : null}
        </div>
      </div>
      <div className="shrink-0">
        {current && cmp === 0 ? <Badge tone="success">Installed</Badge> : null}
        {current && cmp < 0 ? <Badge>Newer version installed (v{current})</Badge> : null}
        {cmp > 0 ? (
          <div className="flex flex-col items-start gap-1 sm:items-end">
            {current ? <span className="text-xs text-text-3">Installed: v{current}</span> : null}
            <InstallFromCatalog id={p.id} examCode={p.examCode} label={label} update={!!current} />
          </div>
        ) : null}
      </div>
    </li>
  );
}
