import { renderMarkdown } from "@certforge/certification-engine";
import { Check, ListChecks } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { toggleLessonRead } from "@/app/(app)/study-actions";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { db } from "@/server/db";
import { StudyTracker } from "@/components/study-tracker";
import { getActiveStudy, getTrackerState } from "@/server/learner";
import { requireUser } from "@/server/session";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ key: string; lesson: string }> };

async function load({ params }: Params) {
  const user = await requireUser();
  const study = await getActiveStudy(user.id);
  if (!study) redirect("/certifications");
  const { key: rawKey, lesson: rawLesson } = await params;
  const key = decodeURIComponent(rawKey);
  const objective = study.domains.flatMap((d) => d.objectives).find((o) => o.key === key);
  if (!objective) notFound();
  const lesson = await db().packLesson.findFirst({
    where: { packRowId: study.pack.id, key: decodeURIComponent(rawLesson), retiredAt: null, objectives: { some: { objectiveId: objective.id } } },
    include: { reads: { where: { enrollmentId: study.enrollment.id } } },
  });
  if (!lesson) notFound();
  return { objective, lesson, study };
}

export async function generateMetadata(p: Params): Promise<Metadata> {
  const { lesson } = await load(p);
  return { title: lesson.title };
}

export default async function LessonPage(p: Params) {
  const { objective, lesson, study } = await load(p);
  const tracker = await getTrackerState(study);
  const read = lesson.reads[0];
  const html = renderMarkdown(lesson.markdown);
  const unreviewed = lesson.reviewStatus !== "reviewed";

  return (
    <article className="mx-auto max-w-3xl">
      <nav aria-label="Breadcrumb" className="mb-3 text-xs text-text-3">
        <Link href="/learn" className="hover:text-text">
          Study
        </Link>{" "}
        /{" "}
        <Link href={`/learn/${encodeURIComponent(objective.key)}`} className="hover:text-text">
          {objective.key} {objective.title}
        </Link>
      </nav>
      <p className="mb-1 text-sm text-text-2">Lesson · about {lesson.estimatedMinutes} min</p>
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{lesson.title}</h1>
      <StudyTracker kind="reading" objectiveKey={objective.key} enabled={tracker.enabled} initialMinutes={tracker.minutesToday} className="mt-3" />

      {unreviewed ? (
        <Notice tone="warning" className="mt-4">
          {lesson.origin === "ai_generated" ? "Drafted by AI and not yet reviewed by a person." : "Not yet reviewed."} It may contain mistakes, so check anything
          surprising against the linked videos or official documentation.
        </Notice>
      ) : lesson.origin === "ai_generated" || lesson.origin === "ai_assisted" ? (
        <p className="mt-3 text-[13px] text-text-2">Drafted with AI and reviewed by a person.</p>
      ) : null}

      <div className="prose-cf mt-6 rounded-xl border bg-surface px-5 py-6 shadow-sm md:px-8" dangerouslySetInnerHTML={{ __html: html }} />

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <form action={toggleLessonRead}>
          <input type="hidden" name="lessonId" value={lesson.id} />
          <Button type="submit" variant={read ? "secondary" : "primary"} aria-pressed={!!read}>
            <Check /> {read ? "Read" : "Mark as read"}
          </Button>
        </form>
        <Button asChild>
          <Link href={`/practice?objective=${encodeURIComponent(objective.key)}`}>
            <ListChecks /> Practise {objective.key}
          </Link>
        </Button>
        {read && read.revision < lesson.revision ? <span className="text-xs text-warning">Updated since you read it.</span> : null}
      </div>
    </article>
  );
}
