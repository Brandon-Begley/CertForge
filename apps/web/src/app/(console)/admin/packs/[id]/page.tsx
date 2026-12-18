import type { CoverageReport, Issue } from "@certforge/certification-engine";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { Table, Td, Th } from "@/components/ui/table";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

export default async function PackDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pack = await db().certificationPack.findUnique({ where: { id } });
  if (!pack) notFound();
  const coverage = pack.coverage as unknown as CoverageReport;
  const warnings = pack.warnings as unknown as Issue[];
  const grouped = new Map<string, number>();
  for (const w of warnings) grouped.set(w.message, (grouped.get(w.message) ?? 0) + 1);
  const t = coverage.totals;

  return (
    <div className="grid grid-cols-1 gap-4">
      <p className="text-xs text-text-3">
        <Link href="/admin/packs" className="hover:text-text">
          Certification packs
        </Link>{" "}
        / {pack.name} {pack.examCode}
      </p>
      <Panel>
        <PanelHeader title="Content coverage" description={`v${pack.version} · checksum ${pack.checksum.slice(0, 12)}… · installed ${pack.installedAt.toISOString().slice(0, 10)}`} />
        <PanelBody className="grid grid-cols-3 gap-3 text-sm sm:grid-cols-6">
          {(
            [
              ["Lessons", t.lessons],
              ["Questions", `${t.questions} (${t.reviewedQuestions} reviewed)`],
              ["Flashcards", t.flashcards],
              ["Resources", t.resources],
              ["Labs", t.labs],
              ["Glossary", t.glossaryTerms],
            ] as const
          ).map(([k, v]) => (
            <div key={k}>
              <p className="text-xs text-text-3">{k}</p>
              <p className="tabular font-medium">{v}</p>
            </div>
          ))}
        </PanelBody>
        <Table>
          <thead>
            <tr>
              <Th className="w-14">#</Th>
              <Th>Objective</Th>
              <Th className="text-right">Lessons</Th>
              <Th className="text-right">Questions</Th>
              <Th className="text-right">Cards</Th>
              <Th className="text-right">Resources</Th>
              <Th>Gaps</Th>
            </tr>
          </thead>
          <tbody>
            {coverage.objectives.map((o) => (
              <tr key={o.objectiveId}>
                <Td className="tabular text-text-3">{o.objectiveId}</Td>
                <Td className="max-w-80 truncate" title={o.title}>
                  {o.title}
                </Td>
                <Td className="tabular text-right">{o.lessons}</Td>
                <Td className="tabular text-right">{o.questions}</Td>
                <Td className="tabular text-right">{o.flashcards}</Td>
                <Td className="tabular text-right">{o.resources}</Td>
                <Td>
                  <div className="flex flex-wrap gap-1">
                    {o.gaps.map((g) => (
                      <Badge key={g} tone={g.includes("unverified") ? "warning" : "neutral"}>
                        {g}
                      </Badge>
                    ))}
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Panel>
      <Panel>
        <PanelHeader title="Validation warnings" description="Non-fatal issues found when the pack was installed" />
        <PanelBody>
          {grouped.size === 0 ? (
            <EmptyState title="No warnings" />
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {[...grouped].map(([msg, n]) => (
                <li key={msg}>
                  {msg} {n > 1 ? <span className="text-text-3">×{n}</span> : null}
                </li>
              ))}
            </ul>
          )}
        </PanelBody>
      </Panel>
    </div>
  );
}
