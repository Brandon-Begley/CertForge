import { PageHeader, Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { getActiveStudy, getProfile } from "@/server/learner";
import { requireUser } from "@/server/session";
import { AppearanceForm, ExamDateForm, PasswordForm, ProfileForm, StudyPrefsForm } from "./forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const [profile, study] = await Promise.all([getProfile(user.id), getActiveStudy(user.id)]);
  return (
    <>
      <PageHeader eyebrow="Settings" title="Your preferences" description="Profile, study schedule, exam date and appearance." />
      <div className="grid max-w-3xl grid-cols-1 gap-4">
        <Panel>
          <PanelHeader title="Profile" />
          <PanelBody>
            <ProfileForm name={user.name} username={user.username} email={user.email} />
          </PanelBody>
        </Panel>
        {study ? (
          <Panel>
            <PanelHeader title="Exam" description="Changing the date keeps all of your progress." />
            <PanelBody>
              <ExamDateForm examDate={study.enrollment.targetExamDate?.toISOString().slice(0, 10) ?? null} certification={`${study.pack.name} ${study.pack.examCode}`} />
            </PanelBody>
          </Panel>
        ) : null}
        <Panel>
          <PanelHeader title="Study preferences" description="Used for streaks, daily goals and plan ordering." />
          <PanelBody>
            <StudyPrefsForm timezone={profile?.timezone ?? "UTC"} studyDays={profile?.studyDays ?? []} dailyStudyMinutes={profile?.dailyStudyMinutes ?? null} experienceLevel={profile?.experienceLevel ?? null} />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelHeader title="Appearance" />
          <PanelBody>
            <AppearanceForm />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelHeader title="Password" />
          <PanelBody>
            <PasswordForm />
          </PanelBody>
        </Panel>
      </div>
    </>
  );
}
