import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { getActiveStudy } from "@/server/learner";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Glossary" };
export const dynamic = "force-dynamic";

/** Shared with search: does a term match the query (term, any alias or definition)? */
function matches(t: { term: string; aliases: string[]; definition: string }, q: string) {
  const n = q.toLowerCase();
  return t.term.toLowerCase().includes(n) || t.aliases.some((a) => a.toLowerCase().includes(n)) || t.definition.toLowerCase().includes(n);
}

export default async function GlossaryPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const study = await getActiveStudy(user.id);
  if (!study) redirect("/certifications");
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const all = await db().glossaryTerm.findMany({
    where: { packRowId: study.pack.id, retiredAt: null },
    select: { key: true, term: true, aliases: true, definition: true, objectiveKeys: true, reviewStatus: true, origin: true },
  });
  all.sort((a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base", numeric: true }));
  const shown = q ? all.filter((t) => matches(t, q)) : all;
  const letter = (term: string) => (/^[a-z]/i.test(term) ? term[0]!.toUpperCase() : "#");
  const groups = [...new Set(shown.map((t) => letter(t.term)))];
  const unreviewed = all.filter((t) => t.reviewStatus !== "reviewed").length;
  const objectiveTitle = new Map(study.domains.flatMap((d) => d.objectives.map((o) => [o.key, o.title] as const)));

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-6">
      <div>
        <p className="text-[14px] text-text-2">
          {study.pack.name} {study.pack.examCode}
        </p>
        <h1 className="text-[24px] font-semibold tracking-tight lg:text-[30px]">Glossary</h1>
        <p className="mt-1 text-[15px] text-text-2">
          {all.length} terms and acronyms, each linked to the objectives where it matters.
          {unreviewed ? ` ${unreviewed} were drafted by AI and haven't been reviewed by a person yet.` : ""}
        </p>
      </div>

      <form role="search" className="flex h-12 items-center gap-2 rounded-full border border-border-strong bg-surface px-4 focus-within:border-accent">
        <Search className="size-5 text-text-3" aria-hidden="true" />
        <label htmlFor="g-q" className="sr-only">
          Filter terms
        </label>
        <input id="g-q" name="q" defaultValue={q} placeholder="Filter terms, e.g. DHCP or spanning tree" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-text-3" />
      </form>

      {all.length === 0 ? (
        <p className="text-text-2">This certification has no glossary yet.</p>
      ) : shown.length === 0 ? (
        <p className="text-text-2">
          No terms match “{q}”.{" "}
          <Link href="/glossary" className="text-accent">
            Show all
          </Link>
        </p>
      ) : (
        <>
          {!q ? (
            <nav aria-label="Jump to letter" className="flex flex-wrap gap-1">
              {groups.map((g) => (
                <a key={g} href={`#letter-${g}`} className="flex size-10 items-center justify-center rounded-full bg-surface text-[14px] font-medium hover:bg-surface-2">
                  {g}
                </a>
              ))}
            </nav>
          ) : (
            <p className="text-[14px] text-text-2" role="status">
              {shown.length} of {all.length} terms match “{q}”.{" "}
              <Link href="/glossary" className="text-accent">
                Show all
              </Link>
            </p>
          )}
          {groups.map((g) => (
            <section key={g} aria-labelledby={`letter-${g}`} className="flex flex-col gap-2">
              <h2 id={`letter-${g}`} className="scroll-mt-20 text-[18px] font-semibold">
                {g}
              </h2>
              <dl className="cfx-card divide-y divide-border">
                {shown
                  .filter((t) => letter(t.term) === g)
                  .map((t) => (
                    <div key={t.key} id={t.key} className="scroll-mt-20 px-5 py-4 target:bg-surface-2">
                      <dt className="text-[16px] font-semibold">
                        {t.term}
                        {t.aliases.length ? <span className="ml-2 text-[14px] font-normal text-text-2">{t.aliases.join(" · ")}</span> : null}
                      </dt>
                      <dd className="mt-1 text-[15px] leading-relaxed">{t.definition}</dd>
                      <dd className="mt-2 flex flex-wrap items-center gap-2 text-[13px]">
                        {t.objectiveKeys.map((k) => (
                          <Link key={k} href={`/learn/${k}`} className="rounded-full bg-surface-2 px-2.5 py-0.5 text-accent hover:bg-surface-3" title={objectiveTitle.get(k)}>
                            Objective {k}
                          </Link>
                        ))}
                        {t.reviewStatus !== "reviewed" ? <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-warning">AI-drafted, not reviewed</span> : null}
                      </dd>
                    </div>
                  ))}
              </dl>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
