import { ArrowUpRight, BookA, BookOpen, Search, Target } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { getActiveStudy } from "@/server/learner";
import { requireUser } from "@/server/session";

/** Search the active certification's objectives, lessons and resources by title. */
export const dynamic = "force-dynamic";
export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const study = await getActiveStudy(user.id);
  if (!study) redirect("/certifications");
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const has = q.length >= 2;
  const match = { contains: q, mode: "insensitive" as const };
  const packRowId = study.pack.id;
  const [objectives, lessons, resources, glossaryAll] = has
    ? await Promise.all([
        db().objective.findMany({ where: { packRowId, retiredAt: null, OR: [{ title: match }, { key: { startsWith: q } }] }, orderBy: { sortOrder: "asc" }, take: 20, select: { key: true, title: true } }),
        db().packLesson.findMany({ where: { packRowId, retiredAt: null, title: match }, take: 20, select: { key: true, title: true, objectives: { select: { objective: { select: { key: true } } }, take: 1 } } }),
        db().packResource.findMany({ where: { packRowId, retiredAt: null, OR: [{ title: match }, { provider: match }] }, take: 20, select: { id: true, title: true, provider: true, url: true } }),
        db().glossaryTerm.findMany({ where: { packRowId, retiredAt: null }, select: { key: true, term: true, aliases: true, definition: true } }),
      ])
    : [[], [], [], []];
  // Glossary: terms and aliases first, then definitions that mention the query.
  const ql = q.toLowerCase();
  const glossary = [
    ...glossaryAll.filter((t) => t.term.toLowerCase().includes(ql) || t.aliases.some((a) => a.toLowerCase().includes(ql))),
    ...glossaryAll.filter((t) => !t.term.toLowerCase().includes(ql) && !t.aliases.some((a) => a.toLowerCase().includes(ql)) && t.definition.toLowerCase().includes(ql)),
  ].slice(0, 12);
  const total = objectives.length + lessons.length + resources.length + glossary.length;

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-6">
      <h1 className="sr-only">Search</h1>
      <form role="search" className="flex h-12 items-center gap-2 rounded-full border border-border bg-surface px-4 focus-within:border-accent">
        <Search className="size-5 text-text-3" aria-hidden="true" />
        <label htmlFor="s-q" className="sr-only">
          Search
        </label>
        <input id="s-q" name="q" defaultValue={q} autoFocus placeholder="Search terms, objectives, lessons, resources" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-text-3" />
      </form>
      {!has ? (
        <p className="text-text-2">Type at least two characters, or an objective number such as 2.3.</p>
      ) : total === 0 ? (
        <p className="text-text-2">Nothing in {study.pack.name} matches “{q}”.</p>
      ) : (
        <div className="flex flex-col gap-6">
          {glossary.length ? (
            <Group title="Glossary">
              {glossary.map((t) => (
                <li key={t.key}>
                  <Link href={`/glossary?q=${encodeURIComponent(t.term)}#${t.key}`} className="flex min-h-14 items-start gap-3 px-4 py-3 hover:bg-surface-2">
                    <span className="mt-0.5 text-accent" aria-hidden="true">
                      <BookA className="size-5" />
                    </span>
                    <span className="flex-1">
                      <span className="block text-[15px] font-medium">
                        {t.term}
                        {t.aliases[0] ? <span className="font-normal text-text-2"> · {t.aliases[0]}</span> : null}
                      </span>
                      <span className="line-clamp-2 text-[13px] text-text-2">{t.definition}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </Group>
          ) : null}
          {objectives.length ? (
            <Group title="Objectives">
              {objectives.map((o) => (
                <Row key={o.key} href={`/learn/${o.key}`} icon={<Target className="size-5" />} title={`${o.key} ${o.title}`} />
              ))}
            </Group>
          ) : null}
          {lessons.length ? (
            <Group title="Lessons">
              {lessons.map((l) => {
                const key = l.objectives[0]?.objective.key;
                return key ? <Row key={l.key} href={`/learn/${key}/lessons/${l.key}`} icon={<BookOpen className="size-5" />} title={l.title} sub={`Objective ${key}`} /> : null;
              })}
            </Group>
          ) : null}
          {resources.length ? (
            <Group title="Videos and links">
              {resources.map((r) => (
                <li key={r.id}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-surface-2">
                    <span className="flex-1">
                      <span className="block text-[15px]">{r.title}</span>
                      <span className="text-[13px] text-text-2">{r.provider}</span>
                    </span>
                    <ArrowUpRight className="size-5 text-text-3" aria-label="Opens another site" />
                  </a>
                </li>
              ))}
            </Group>
          ) : null}
        </div>
      )}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-[16px] font-semibold">{title}</h2>
      <ul className="cfx-card divide-y divide-border overflow-hidden">{children}</ul>
    </section>
  );
}

function Row({ href, icon, title, sub }: { href: string; icon: React.ReactNode; title: string; sub?: string }) {
  return (
    <li>
      <Link href={href} className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-surface-2">
        <span className="text-accent" aria-hidden="true">
          {icon}
        </span>
        <span className="flex-1">
          <span className="block text-[15px]">{title}</span>
          {sub ? <span className="text-[13px] text-text-2">{sub}</span> : null}
        </span>
      </Link>
    </li>
  );
}
