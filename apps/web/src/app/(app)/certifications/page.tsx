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
import { CertBadge } from "@/components/cert-badge";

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
        <Panel>
          <ul className="divide-y">
            {packs.map((p) => {
              const m = p.manifest as { exam: { status: string; durationMinutes?: number; maxQuestions?: number; revision?: string } };
              const enrollmentId = enrolled.get(p.id);
              const active = enrollmentId && enrollmentId === profile?.activeEnrollmentId;
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <CertBadge name={p.name} vendor={p.vendorName} size="md" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/certifications/${p.id}`} className="text-sm font-medium hover:text-accent">
                      {p.name} <span className="font-mono text-text-2">{p.examCode}</span>
                    </Link>
                    <p className="mt-0.5 text-xs text-text-3">
                      {p.vendorName} · {p._count.objectives} objectives
                      {m.exam.maxQuestions ? ` · up to ${m.exam.maxQuestions} questions` : ""}
                      {m.exam.durationMinutes ? ` · ${m.exam.durationMinutes} min` : ""} · pack v{p.version}
                    </p>
                  </div>
                  {m.exam.status !== "current" ? <Badge tone="warning">{m.exam.status}</Badge> : null}
                  {active ? (
                    <Badge tone="accent">Studying</Badge>
                  ) : (
                    <form action={studyCertification}>
                      <input type="hidden" name="packRowId" value={p.id} />
                      <SubmitButton size="sm">{enrollmentId ? "Switch to this" : "Study this"}</SubmitButton>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
    </>
  );
}
