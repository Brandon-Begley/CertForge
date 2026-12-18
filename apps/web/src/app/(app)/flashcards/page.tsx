import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StudyTracker } from "@/components/study-tracker";
import { db } from "@/server/db";
import { deckStats } from "@/server/flashcards";
import { getActiveStudy, getTrackerState } from "@/server/learner";
import { requireUser } from "@/server/session";
import { PersonalCards } from "./personal-cards";
import { FlashcardReview } from "./review";

export const metadata: Metadata = { title: "Flashcards" };
export const dynamic = "force-dynamic";

export default async function FlashcardsPage({ searchParams }: { searchParams: Promise<{ objective?: string }> }) {
  const user = await requireUser();
  const study = await getActiveStudy(user.id);
  if (!study) redirect("/certifications");
  const params = await searchParams;
  const objectives = study.domains.flatMap((d) => d.objectives.map((o) => ({ id: o.id, key: o.key, title: o.title })));
  const scope = objectives.find((o) => o.key === params.objective) ?? null;

  const [stats, mine, tracker, draftCount] = await Promise.all([
    deckStats(study, scope?.id ?? null),
    db().personalFlashcard.findMany({
      where: { enrollmentId: study.enrollment.id },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, front: true, back: true, objective: { select: { key: true } } },
    }),
    getTrackerState(study),
    db().packFlashcard.count({ where: { packRowId: study.pack.id, retiredAt: null, reviewStatus: { not: "reviewed" } } }),
  ]);

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-6">
      <div>
        <p className="text-[14px] text-text-2">
          {study.pack.name} {study.pack.examCode}
        </p>
        <h1 className="text-[24px] font-semibold tracking-tight lg:text-[30px]">Flashcards</h1>
        <p className="mt-1 text-[15px] text-text-2">
          Recall the answer, then say how well you knew it. Cards you find hard come back sooner; ones you know well wait longer. Scheduling uses FSRS, a spaced-repetition model.
        </p>
      </div>
      <div className="-mt-2 flex justify-center">
        <StudyTracker kind="flashcards" objectiveKey={scope?.key ?? null} enabled={tracker.enabled} initialMinutes={tracker.minutesToday} />
      </div>
      <FlashcardReview
        objectives={objectives.map(({ key, title }) => ({ key, title }))}
        scope={scope?.key ?? null}
        initialStats={{ ...stats, nextDueAt: stats.nextDueAt?.toISOString() ?? null }}
        timeZone={study.profile.timezone}
      />
      {draftCount > 0 ? (
        <p className="text-[13px] text-text-3">
          {draftCount} of the certification&apos;s cards were drafted by AI and haven&apos;t been reviewed by a person yet; they&apos;re labelled on the card. Check anything that looks wrong against official documentation.
        </p>
      ) : null}
      <PersonalCards cards={mine.map((c) => ({ id: c.id, front: c.front, back: c.back, objectiveKey: c.objective?.key ?? null }))} objectives={objectives.map(({ key, title }) => ({ key, title }))} />
    </div>
  );
}
