import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { PageHeader, Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { Table, Td, Th } from "@/components/ui/table";
import { db } from "@/server/db";
import { requireUser } from "@/server/session";
import { CertBadge } from "@/components/cert-badge";

export const dynamic = "force-dynamic";

interface Manifest {
  description?: string;
  disclaimer: string;
  certification: { name: string; level?: string };
  exam: {
    code: string;
    revision?: string;
    status: string;
    launchDate?: string;
    retirementDate?: string;
    retirementNote?: string;
    durationMinutes?: number;
    maxQuestions?: number;
    questionFormats: string[];
    passingScore?: { score: number; scaleMin: number; scaleMax: number };
    officialUrl?: string;
    verification: { status: string; source?: string; checkedAt?: string };
  };
  license: { content: string };
  authors: Array<{ name: string }>;
}

export default async function CertificationDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const pack = await db().certificationPack.findFirst({
    where: { id, enabled: true },
    include: {
      domains: { where: { retiredAt: null }, orderBy: { sortOrder: "asc" } },
      objectives: { where: { retiredAt: null, parentId: null }, orderBy: { sortOrder: "asc" } },
    },
  });
  if (!pack) notFound();
  const m = pack.manifest as unknown as Manifest;
  const attribution = (pack.attribution as { entries: Array<{ subject: string; source: string; url?: string; license: string; notes?: string }> }).entries;
  const facts: Array<[string, string | undefined]> = [
    ["Exam code", `${m.exam.code}${m.exam.revision ? ` (${m.exam.revision})` : ""}`],
    ["Status", m.exam.status],
    ["Launched", m.exam.launchDate],
    ["Retirement", m.exam.retirementDate ?? m.exam.retirementNote],
    ["Length", m.exam.durationMinutes ? `${m.exam.durationMinutes} minutes` : undefined],
    ["Questions", m.exam.maxQuestions ? `Up to ${m.exam.maxQuestions}` : undefined],
    ["Formats", m.exam.questionFormats.join(", ") || undefined],
    ["Passing score", m.exam.passingScore ? `${m.exam.passingScore.score} on a ${m.exam.passingScore.scaleMin}–${m.exam.passingScore.scaleMax} scale` : undefined],
  ];

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-3 text-xs text-text-3">
        <Link href="/certifications" className="hover:text-text">
          Certifications
        </Link>
      </nav>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            <CertBadge name={pack.name} vendor={pack.vendorName} code={pack.examCode} size="lg" />
            <span>
              {pack.name} {pack.examCode}
            </span>
          </span>
        }
        description={m.description}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Panel>
            <PanelHeader title="Exam outline" description="Domains, weights and objectives from the installed pack" />
            <Table>
              <thead>
                <tr>
                  <Th className="w-16">#</Th>
                  <Th>Domain / objective</Th>
                  <Th className="w-20 text-right">Weight</Th>
                </tr>
              </thead>
              <tbody>
                {pack.domains.map((d) => (
                  <Fragment key={d.id}>
                    <tr className="bg-surface-2">
                      <Td className="tabular font-medium">{d.key}</Td>
                      <Td className="font-medium">{d.title}</Td>
                      <Td className="tabular text-right font-medium">{d.weight}%</Td>
                    </tr>
                    {pack.objectives
                      .filter((o) => o.domainId === d.id)
                      .map((o) => (
                        <tr key={o.id}>
                          <Td className="tabular text-text-3">{o.key}</Td>
                          <Td>
                            {o.title} {o.verification !== "verified" ? <Badge tone="warning">unverified</Badge> : null}
                          </Td>
                          <Td />
                        </tr>
                      ))}
                  </Fragment>
                ))}
              </tbody>
            </Table>
          </Panel>
        </div>
        <div className="flex flex-col gap-4">
          <Panel>
            <PanelHeader title="Exam facts" description={m.exam.verification.status === "verified" ? `Checked ${m.exam.verification.checkedAt ?? ""} against the vendor` : "Not verified against the vendor"} />
            <PanelBody>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                {facts
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-text-3">{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
              </dl>
              {m.exam.officialUrl ? (
                <a href={m.exam.officialUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm text-accent hover:underline">
                  Official exam page <ExternalLink className="size-3.5" aria-hidden />
                </a>
              ) : null}
            </PanelBody>
          </Panel>
          <Notice tone="info">{m.disclaimer}</Notice>
          <Panel>
            <PanelHeader title="Pack" description={`v${pack.version} · ${pack.source} · content ${m.license.content}`} />
            <PanelBody className="flex flex-col gap-2 text-xs text-text-2">
              {attribution.map((a) => (
                <div key={a.subject}>
                  <p className="font-medium text-text">{a.subject}</p>
                  <p>
                    {a.url ? (
                      <a href={a.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                        {a.source}
                      </a>
                    ) : (
                      a.source
                    )}{" "}
                    · {a.license}
                  </p>
                  {a.notes ? <p className="text-text-3">{a.notes}</p> : null}
                </div>
              ))}
            </PanelBody>
          </Panel>
        </div>
      </div>
    </>
  );
}
