import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/cfx/bits";
import { cn } from "@/lib/utils";
import { db } from "@/server/db";
import { getActiveStudy } from "@/server/learner";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Practice history" };
export const dynamic = "force-dynamic";

const PAGE = 50;

/** Plain-text excerpt of a question stem (Markdown markers removed). Only the stem is read; never the answer. */
function excerpt(data: unknown): string {
  const stem = typeof data === "object" && data && "stem" in data ? String((data as { stem: unknown }).stem) : "";
  const plain = stem.replace(/[`*_>#[\]]/g, "").replace(/\s+/g, " ").trim();
  return plain.length > 180 ? `${plain.slice(0, 177)}…` : plain;
}

export default async function PracticeHistoryPage({ searchParams }: { searchParams: Promise<{ show?: string; page?: string }> }) {
  const user = await requireUser();
  const study = await getActiveStudy(user.id);
  if (!study) redirect("/certifications");
  const params = await searchParams;
  const wrongOnly = params.show === "wrong";
  const page = Math.max(1, Math.min(1000, Number.parseInt(params.page ?? "1", 10) || 1));
  const where = { enrollmentId: study.enrollment.id, ...(wrongOnly ? { correct: false } : {}) };

  const [rows, total, all, right] = await Promise.all([
    db().questionAttempt.findMany({
      where,
      orderBy: { answeredAt: "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
      select: { id: true, score: true, correct: true, answeredAt: true, question: { select: { data: true, objectives: { select: { objective: { select: { key: true, title: true } } }, take: 1 } } } },
    }),
    db().questionAttempt.count({ where }),
    db().questionAttempt.count({ where: { enrollmentId: study.enrollment.id } }),
    db().questionAttempt.count({ where: { enrollmentId: study.enrollment.id, correct: true } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const fmt = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: study.profile.timezone });
  const href = (p: { show?: string; page?: number }) => {
    const q = new URLSearchParams();
    if (p.show) q.set("show", p.show);
    if (p.page && p.page > 1) q.set("page", String(p.page));
    const s = q.toString();
    return `/practice/history${s ? `?${s}` : ""}`;
  };

  return (
    <div className="mx-auto flex max-w-[960px] flex-col gap-6">
      <div>
        <p className="text-[14px] text-text-2">
          {study.pack.name} {study.pack.examCode}
        </p>
        <h1 className="text-[24px] font-semibold tracking-tight lg:text-[30px]">Practice history</h1>
        <p className="mt-1 text-[15px] text-text-2">
          Every answer you&apos;ve given, newest first: {all} in total, {all ? Math.round((right / all) * 100) : 0}% right.
        </p>
      </div>

      <nav aria-label="Filter answers" className="flex gap-1 self-start rounded-full bg-surface p-1">
        {[
          { label: "All answers", show: undefined, on: !wrongOnly },
          { label: "Wrong or partly right", show: "wrong", on: wrongOnly },
        ].map((f) => (
          <Link key={f.label} href={href({ show: f.show })} aria-current={f.on ? "page" : undefined} className={cn("flex min-h-10 items-center rounded-full px-4 text-[14px]", f.on ? "bg-brand font-medium text-white" : "text-text-2 hover:text-text")}>
            {f.label}
          </Link>
        ))}
      </nav>

      {rows.length ? (
        <Card className="cfx-scroll p-0">
          <table className="w-full min-w-[640px] text-left text-[14px]">
            <thead className="text-[13px] text-text-2">
              <tr>
                <th className="px-4 py-3 font-medium">Question</th>
                <th className="px-4 py-3 font-medium">Objective</th>
                <th className="px-4 py-3 font-medium">Result</th>
                <th className="px-4 py-3 font-medium">Answered</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const o = r.question.objectives[0]?.objective;
                return (
                  <tr key={r.id} className="border-t border-border align-top">
                    <td className="max-w-[420px] px-4 py-3">{excerpt(r.question.data)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {o ? (
                        <Link href={`/practice?mode=quick&objective=${encodeURIComponent(o.key)}`} className="text-accent" title={`Practise ${o.title}`}>
                          {o.key}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={cn("rounded-full px-2.5 py-0.5 text-[13px] font-medium", r.correct ? "bg-success-soft text-success" : r.score > 0 ? "bg-warning-soft text-warning" : "bg-danger-soft text-[#ff8a87]")}>
                        {r.correct ? "Right" : r.score > 0 ? `Partly (${Math.round(r.score * 100)}%)` : "Wrong"}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-text-2">{fmt.format(r.answeredAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      ) : (
        <Card>
          <p className="text-text-2">{wrongOnly ? "No wrong answers. Nice." : "No answers yet."}</p>
        </Card>
      )}

      {pages > 1 ? (
        <nav aria-label="Pages" className="flex items-center gap-3 text-[14px]">
          {page > 1 ? (
            <Link href={href({ show: params.show, page: page - 1 })} className="cfx-btn cfx-btn-outline">
              Newer
            </Link>
          ) : null}
          <span className="text-text-2 tabular">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={href({ show: params.show, page: page + 1 })} className="cfx-btn cfx-btn-outline">
              Older
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
