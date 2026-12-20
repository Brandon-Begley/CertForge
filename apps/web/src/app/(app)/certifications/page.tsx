import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { EmptyState, PageHeader, Panel, PanelBody } from "@/components/ui/panel";
import { db } from "@/server/db";
import { getProfile } from "@/server/learner";
import { requireUser } from "@/server/session";
import { studyCertification } from "./actions";
import { CertBadge, VendorBadge } from "@/components/cert-badge";
import { examLabel, groupByVendor, levelRank } from "@/lib/vendor-groups";

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

export const dynamic = "force-dynamic";
export const metadata = { title: "Certifications" };

export default async function CertificationsPage({ searchParams }: { searchParams: Promise<{ vendor?: string }> }) {
  const user = await requireUser();
  const { vendor } = await searchParams;
  const [packs, enrollments, profile] = await Promise.all([
    db().certificationPack.findMany({ where: { enabled: true }, orderBy: [{ name: "asc" }, { examCode: "asc" }], include: { _count: { select: { objectives: { where: { retiredAt: null, parentId: null } } } } } }),
    db().enrollment.findMany({ where: { userId: user.id }, select: { id: true, packRowId: true } }),
    getProfile(user.id),
  ]);
  const enrolled = new Map(enrollments.map((e) => [e.packRowId, e.id]));
  const exams = packs.map((p) => {
    const m = p.manifest as { certification?: { name?: string; level?: string }; exam: { status: string; durationMinutes?: number; maxQuestions?: number } };
    return {
      id: p.id,
      name: p.name,
      examCode: p.examCode,
      vendor: p.vendorName,
      certification: m.certification?.name ?? p.name,
      level: m.certification?.level ?? null,
      status: m.exam.status,
      durationMinutes: m.exam.durationMinutes ?? null,
      maxQuestions: m.exam.maxQuestions ?? null,
      version: p.version,
      objectives: p._count.objectives,
    };
  });
  // Entry-level certifications first within each vendor (Fundamentals before Associate before Professional).
  exams.sort((a, b) => levelRank(a.level) - levelRank(b.level) || a.certification.localeCompare(b.certification) || a.name.localeCompare(b.name));
  const groups = groupByVendor(exams, (e) => e.vendor, (e) => e.certification);

  return (
    <>
      <PageHeader
        eyebrow="Certifications"
        title="What you can study"
        description={
          user.role === "admin"
            ? "Exams installed on this server. Pick one to study; each exam code keeps its own progress."
            : "Exams installed on this server. Pick one to study; each exam code keeps its own progress. Ask an administrator to add others."
        }
        actions={
          user.role === "admin" ? (
            <Button asChild variant="primary">
              <Link href="/admin/catalog">
                <Plus aria-hidden /> Add a certification
              </Link>
            </Button>
          ) : null
        }
      />
      {packs.length === 0 ? (
        <Panel>
          <PanelBody>
            <EmptyState title="No certifications installed">{user.role === "admin" ? <Link href="/admin/catalog" className="text-accent hover:underline">Add a certification</Link> : "Ask an administrator to install one."}</EmptyState>
          </PanelBody>
        </Panel>
      ) : (
        (() => {
          const chosen = groups.length === 1 ? groups[0]! : groups.find((g) => g.slug === `vendor-${vendor}`);
          if (!chosen) {
            // Shelf view: one big tile per vendor.
            return (
              <ul aria-label="Vendors" className="grid gap-4 sm:grid-cols-2">
                {groups.map((g) => {
                  const studying = g.certifications.flatMap((c) => c.exams).find((e) => enrolled.get(e.id) && enrolled.get(e.id) === profile?.activeEnrollmentId);
                  return (
                    <li key={g.slug}>
                      <Link
                        href={`/certifications?vendor=${g.slug.slice("vendor-".length)}`}
                        className="group flex h-full flex-col rounded-3xl border bg-surface p-5 transition-colors hover:border-accent focus-visible:border-accent md:p-6"
                      >
                        <span className="flex items-center gap-4">
                          <VendorBadge vendor={g.vendor} className="size-14 rounded-2xl text-[18px]" />
                          <span className="min-w-0">
                            <span className="block text-[22px] leading-tight font-semibold tracking-tight group-hover:text-accent">{g.vendor}</span>
                            <span className="mt-0.5 block text-sm text-text-2">
                              {plural(g.certifications.length, "certification")} · {plural(g.examCount, "exam")}
                            </span>
                          </span>
                          <ChevronRight aria-hidden className="ml-auto size-5 shrink-0 text-text-3 group-hover:text-accent" />
                        </span>
                        <span className="mt-5 flex flex-wrap items-center gap-2">
                          {g.certifications.map((c) => (
                            <span key={c.name} title={c.name} className="flex items-center">
                              <CertBadge name={c.exams[0]!.name} vendor={g.vendor} code={c.exams[0]!.examCode} size="md" />
                            </span>
                          ))}
                        </span>
                        {studying ? (
                          <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-accent">
                            <span aria-hidden className="size-1.5 rounded-full bg-accent" />
                            Studying {studying.name} {studying.examCode}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            );
          }
          const g = chosen;
          return (
            <section aria-labelledby="vendor-title">
              {groups.length > 1 ? (
                <Link href="/certifications" className="-mt-2 mb-3 inline-flex items-center gap-1 text-sm text-accent hover:underline">
                  <ChevronLeft aria-hidden className="size-4" /> All vendors
                </Link>
              ) : null}
              <div className="mb-4 flex items-center gap-3">
                <VendorBadge vendor={g.vendor} className="size-10 rounded-xl text-[14px]" />
                <div>
                  <h2 id="vendor-title" className="text-[22px] leading-tight font-semibold tracking-tight">
                    {g.vendor}
                  </h2>
                  <p className="text-sm text-text-2">
                    {plural(g.certifications.length, "certification")} · {plural(g.examCount, "exam")}
                  </p>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {g.certifications.map((c) => (
                  <Panel key={c.name} className="flex flex-col">
                    <div className="flex items-center gap-3 px-4 pt-4 pb-3">
                      <CertBadge name={c.exams[0]!.name} vendor={g.vendor} code={c.exams[0]!.examCode} size="lg" />
                      <div className="min-w-0">
                        <h3 className="text-[17px] leading-tight font-semibold">{c.name}</h3>
                        <p className="mt-0.5 text-xs text-text-3">
                          {c.exams[0]!.level ? `${c.exams[0]!.level} · ` : ""}
                          {plural(c.exams.length, "exam")}
                        </p>
                      </div>
                    </div>
                    <ul className="mt-auto divide-y border-t">
                      {c.exams.map((p) => {
                        const enrollmentId = enrolled.get(p.id);
                        const active = enrollmentId && enrollmentId === profile?.activeEnrollmentId;
                        const label = c.exams.length > 1 ? examLabel(p.name, c.name) : "";
                        return (
                          <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                            <div className="min-w-0 flex-1">
                              <Link href={`/certifications/${p.id}`} className="text-sm font-medium hover:text-accent">
                                {label ? `${label} ` : ""}
                                <span className={label ? "font-mono text-text-2" : "font-mono"}>{p.examCode}</span>
                              </Link>
                              <p className="mt-0.5 text-xs text-text-3">
                                {p.objectives} objectives
                                {p.maxQuestions ? ` · up to ${p.maxQuestions} questions` : ""}
                                {p.durationMinutes ? ` · ${p.durationMinutes} min` : ""} · pack v{p.version}
                              </p>
                            </div>
                            {p.status !== "current" ? <Badge tone="warning">{p.status}</Badge> : null}
                            {active ? (
                              <Badge tone="accent">Studying</Badge>
                            ) : (
                              <form action={studyCertification}>
                                <input type="hidden" name="packRowId" value={p.id} />
                                <SubmitButton size="sm" aria-label={`${enrollmentId ? "Switch to" : "Study"} ${p.name} ${p.examCode}`}>
                                  {enrollmentId ? "Switch to this" : "Study this"}
                                </SubmitButton>
                              </form>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </Panel>
                ))}
              </div>
            </section>
          );
        })()
      )}
    </>
  );
}
