import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { getActiveStudy, getProfile } from "@/server/learner";
import { requireUser } from "@/server/session";
import { db } from "@/server/db";
import { DeleteAccountForm, ExamDateForm, PasswordForm, ProfileForm, StudyPrefsForm } from "./forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const [profile, study, otherAdmins] = await Promise.all([
    getProfile(user.id),
    getActiveStudy(user.id),
    user.role === "admin" ? db().user.count({ where: { role: "admin", banned: false, id: { not: user.id } } }) : Promise.resolve(1),
  ]);
  return (
    <>
      <PageHeader eyebrow="Settings" title="Your preferences" description="Profile, study schedule, exam date, notifications, password and your data." />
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
        <Panel id="your-data">
          <PanelHeader title="Your data" description="Everything CertForge stores about you lives on this server only." />
          <PanelBody className="flex flex-col gap-5">
            <div>
              <p className="text-sm text-text-2">
                Download a copy of your account, progress, answers, flashcards, study log and notification settings as a JSON file. Notification
                secrets such as webhook addresses and tokens are left out.
              </p>
              <Button asChild variant="secondary" size="sm" className="mt-3">
                <a href="/api/me/export" download>
                  Download my data
                </a>
              </Button>
            </div>
            <div className="border-t pt-5">
              <h3 className="text-sm font-semibold">Delete account</h3>
              <p className="mt-1 mb-3 text-sm text-text-2">Removes your account and all of your study data from this server.</p>
              <DeleteAccountForm confirmText={user.username ?? user.email} onlyAdmin={user.role === "admin" && otherAdmins === 0} />
            </div>
          </PanelBody>
        </Panel>
      </div>
    </>
  );
}
