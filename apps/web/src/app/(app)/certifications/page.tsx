import { Plus } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { EmptyState, PageHeader, Panel, PanelBody } from "@/components/ui/panel";
import { db } from "@/server/db";
import { getProfile } from "@/server/learner";
import { requireUser } from "@/server/session";
import { studyCertification } from "./actions";
import { CertBadge, VendorBadge, VendorBanner } from "@/components/cert-badge";
import { examLabel, groupByVendor, levelRank, vendorShortName } from "@/lib/vendor-groups";

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

export const dynamic = "force-dynamic";
export const metadata = { title: "Certifications" };

export default async function CertificationsPage() {
  const user = await requireUser();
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
        <>
          {groups.length > 1 ? (
            <nav aria-label="Vendors" className="-mt-2 mb-5 flex flex-wrap gap-2">
              {groups.map((g) => (
                <a key={g.slug} href={`#${g.slug}`} className="inline-flex items-center gap-2 rounded-full border bg-surface-2 py-1.5 pr-3.5 pl-1.5 text-sm font-medium hover:border-border-strong">
                  <VendorBadge vendor={g.vendor} className="size-6 rounded-full" />
                  {vendorShortName(g.vendor)}
                  <span className="text-text-3">{g.examCount}</span>
                </a>
              ))}
            </nav>
          ) : null}
          <div className="space-y-8">
            {groups.map((g) => (
              <section key={g.slug} id={g.slug} aria-labelledby={`${g.slug}-title`} className="scroll-mt-20">
                <VendorBanner vendor={g.vendor}>
                  <span id={`${g.slug}-title`} className="sr-only">
                    {g.vendor}
                  </span>
                  {plural(g.certifications.length, "certification")} · {plural(g.examCount, "exam")}
                </VendorBanner>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {g.certifications.map((c) => (
                    <Panel key={c.name} className="flex flex-col">
                      <div className="flex items-center gap-3 px-4 pt-4 pb-3">
                        <CertBadge name={c.exams[0]!.name} vendor={g.vendor} code={c.exams[0]!.examCode} size="lg" />
                        <div className="min-w-0">
                          <h3 className="text-[17px] leading-tight font-semibold">{c.name}</h3>
                          <p className="mt-0.5 text-xs text-text-3">
                            {c.exams[0]!.level ? `${c.exams[0]!.level} · ` : ""}
                            {c.exams.length > 1 ? `${c.exams.length} exams` : "1 exam"}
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
            ))}
          </div>
        </>
      )}
    </>
  );
}
