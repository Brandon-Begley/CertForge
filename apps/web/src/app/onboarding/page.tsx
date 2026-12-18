import { redirect } from "next/navigation";
import { Wordmark } from "@/components/brand";
import { Notice } from "@/components/ui/notice";
import { db } from "@/server/db";
import { getProfile } from "@/server/learner";
import { requireUser } from "@/server/session";
import { OnboardingForm, type PackOption } from "./onboarding-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Get started" };

export default async function OnboardingPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  if (profile?.onboardingCompletedAt) redirect("/dashboard");
  const packs = await db().certificationPack.findMany({ where: { enabled: true }, orderBy: [{ name: "asc" }, { examCode: "asc" }] });
  const options: PackOption[] = packs.map((p) => {
    const m = p.manifest as { exam: { durationMinutes?: number; maxQuestions?: number; status: string }; vendor: { name: string } };
    return { id: p.id, name: p.name, examCode: p.examCode, vendor: p.vendorName, status: m.exam.status, durationMinutes: m.exam.durationMinutes ?? null, maxQuestions: m.exam.maxQuestions ?? null };
  });
  return (
    <div className="ruled min-h-dvh">
      <main className="mx-auto w-full max-w-2xl px-4 py-8 md:py-12">
        <Wordmark className="text-lg" />
        <p className="eyebrow mt-8">Welcome</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight md:text-4xl">
          Let&apos;s set up your study plan, <span className="highlighter">{user.name.split(" ")[0]}</span>.
        </h1>
        <p className="mt-2 text-base text-text-2">Five quick steps, about a minute.</p>
        <div className="mt-6">
          {options.length === 0 ? (
            <Notice tone="warning" title="No certifications are installed yet">
              {user.role === "admin" ? "Install a certification pack in Administration → Certification packs, then come back." : "Ask an administrator to install a certification pack."}
            </Notice>
          ) : (
            <OnboardingForm packs={options} />
          )}
        </div>
      </main>
    </div>
  );
}
