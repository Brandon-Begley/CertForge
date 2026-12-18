import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { getActiveStudy, getProfile } from "@/server/learner";
import { requireUser } from "@/server/session";
import { ExamDateForm, PasswordForm, ProfileForm, StudyPrefsForm } from "./forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const [profile, study] = await Promise.all([getProfile(user.id), getActiveStudy(user.id)]);
  return (
    <>
      <PageHeader eyebrow="Settings" title="Your preferences" description="Profile, study schedule, exam date, notifications and password." />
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
        <Panel id="study-preferences">
          <PanelHeader title="Study preferences" description="Used for streaks, daily goals and plan ordering." />
          <PanelBody>
            <StudyPrefsForm timezone={profile?.timezone ?? "UTC"} studyDays={profile?.studyDays ?? []} dailyStudyMinutes={profile?.dailyStudyMinutes ?? null} experienceLevel={profile?.experienceLevel ?? null} autoTrackStudy={profile?.autoTrackStudy ?? true} newCardsPerDay={profile?.newCardsPerDay ?? 20} />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelHeader title="Notifications" description="Daily reminders, a weekly summary and exam countdowns, in the app, by browser push, email, ntfy, Discord, Slack, Telegram or webhook." />
          <PanelBody>
            <Button asChild variant="secondary">
              <Link href="/settings/notifications">Notification settings</Link>
            </Button>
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
