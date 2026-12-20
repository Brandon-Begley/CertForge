"use client";
import { ActionForm } from "@/components/ui/action-form";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { authClient } from "@/lib/auth-client";
import { hasRealEmail } from "@/lib/no-email";
import { deleteAccount, updateExamDate, updateProfile, updateStudyPrefs } from "./actions";

export function ProfileForm({ name, username, email }: { name: string; username: string | null; email: string }) {
  const [state, action] = useActionState(updateProfile, null);
  return (
    <ActionForm action={action} className="flex flex-col gap-3">
      <FormMessage state={state} />
      <Field label="Name" htmlFor="name" error={state?.errors?.name}>
        <Input id="name" name="name" defaultValue={name} required />
      </Field>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-xs text-text-3">Username</p>
          <p>{username ? `@${username}` : "—"}</p>
        </div>
        <div className="min-w-0">
          <p className="text-xs text-text-3">Email</p>
          <p className="truncate">{hasRealEmail(email) ? email : <span className="text-text-3">No email</span>}</p>
        </div>
      </div>
      <div>
        <SubmitButton size="sm">Save profile</SubmitButton>
      </div>
    </ActionForm>
  );
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function StudyPrefsForm({
  timezone,
  studyDays,
  dailyStudyMinutes,
  experienceLevel,
  autoTrackStudy,
  newCardsPerDay,
}: {
  timezone: string;
  studyDays: number[];
  dailyStudyMinutes: number | null;
  experienceLevel: string | null;
  autoTrackStudy: boolean;
  newCardsPerDay: number;
}) {
  const [state, action] = useActionState(updateStudyPrefs, null);
  const zones = useMemo(() => (typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [timezone]), [timezone]);
  return (
    <ActionForm action={action} className="flex flex-col gap-3">
      <FormMessage state={state} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Timezone" htmlFor="timezone" error={state?.errors?.timezone}>
          <Select id="timezone" name="timezone" defaultValue={timezone}>
            {(zones.includes(timezone) ? zones : [timezone, ...zones]).map((z) => (
              <option key={z} value={z}>
                {z.replaceAll("_", " ")}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Study time per day" htmlFor="dailyStudyMinutes">
          <Select id="dailyStudyMinutes" name="dailyStudyMinutes" defaultValue={dailyStudyMinutes ?? ""}>
            <option value="">No daily goal</option>
            {[15, 30, 45, 60, 90, 120, 180].map((m) => (
              <option key={m} value={m}>
                {m < 60 ? `${m} minutes` : `${m / 60} hour${m > 60 ? "s" : ""}`}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Experience" htmlFor="experienceLevel">
          <Select id="experienceLevel" name="experienceLevel" defaultValue={experienceLevel ?? "some_experience"}>
            <option value="new_to_it">New to IT</option>
            <option value="some_experience">Some experience</option>
            <option value="working_professional">Working IT professional</option>
            <option value="expert">Experienced specialist</option>
          </Select>
        </Field>
        <Field label="New flashcards a day" htmlFor="newCardsPerDay">
          <Select id="newCardsPerDay" name="newCardsPerDay" defaultValue={String(newCardsPerDay)}>
            {[...new Set([0, 5, 10, 20, 30, 50, newCardsPerDay])].sort((a, b) => a - b).map((n) => (
              <option key={n} value={n}>
                {n === 0 ? "None (reviews only)" : `${n} cards`}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium">Study days</p>
        <div className="flex flex-wrap gap-1.5">
          {DAYS.map((d, i) => (
            <label key={d} className="cursor-pointer">
              <input type="checkbox" name="studyDays" value={i} defaultChecked={studyDays.includes(i)} className="peer sr-only" />
              <span className="inline-flex h-11 min-w-12 items-center justify-center rounded-full border border-border-strong px-3 text-sm text-text-2 peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--focus)]">
                {d}
              </span>
            </label>
          ))}
        </div>
      </div>
      <label className="flex min-h-11 items-start gap-3 text-sm">
        <Checkbox name="autoTrackStudy" defaultChecked={autoTrackStudy} className="mt-0.5" />
        <span>
          <span className="font-medium">Track study time automatically</span>
          <span className="block text-text-2">Counts minutes you spend actively on lessons and practice, and adds a video&apos;s length when you mark it watched. Only you see it.</span>
        </span>
      </label>
      <div>
        <SubmitButton size="sm">Save preferences</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function ExamDateForm({ examDate, certification }: { examDate: string | null; certification: string }) {
  const [state, action] = useActionState(updateExamDate, null);
  const [value, setValue] = useState(examDate ?? "");
  return (
    <ActionForm action={action} className="flex flex-col gap-3">
      <FormMessage state={state} />
      <Field label={`Target exam date for ${certification}`} htmlFor="examDate" error={state?.errors?.examDate} hint="Leave empty to study without a date.">
        <Input id="examDate" name="examDate" type="date" value={value} onChange={(e) => setValue(e.target.value)} className="max-w-48" />
      </Field>
      <div className="flex gap-2">
        <SubmitButton size="sm">Save date</SubmitButton>
        {value ? (
          <Button
            type="submit"
            size="sm"
            variant="ghost"
            onClick={(e) => {
              // Clear the field in the DOM before the form data is read, then sync React state.
              const input = e.currentTarget.form?.elements.namedItem("examDate") as HTMLInputElement | null;
              if (input) input.value = "";
              setValue("");
            }}
          >
            Clear date
          </Button>
        ) : null}
      </div>
    </ActionForm>
  );
}

export function PasswordForm() {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const currentPassword = String(f.get("currentPassword"));
        const newPassword = String(f.get("newPassword"));
        if (newPassword.length < 12) return setMsg({ ok: false, text: "Use at least 12 characters." });
        if (newPassword !== String(f.get("confirm"))) return setMsg({ ok: false, text: "The new passwords do not match." });
        setPending(true);
        const res = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: f.get("revoke") === "on" });
        setPending(false);
        if (res.error) return setMsg({ ok: false, text: res.error.status === 429 ? "Too many attempts. Wait a minute." : "Your current password is incorrect." });
        (e.target as HTMLFormElement).reset();
        setMsg({ ok: true, text: "Password changed." });
        router.refresh();
      }}
    >
      {msg ? <Notice tone={msg.ok ? "success" : "danger"}>{msg.text}</Notice> : null}
      <Field label="Current password" htmlFor="currentPassword">
        <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="New password" htmlFor="newPassword">
          <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={12} required />
        </Field>
        <Field label="Confirm new password" htmlFor="confirm">
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={12} required />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm text-text-2">
        <Checkbox name="revoke" defaultChecked /> Sign out my other devices
      </label>
      <div>
        <Button type="submit" size="sm" disabled={pending}>
          Change password
        </Button>
      </div>
    </form>
  );
}

export function DeleteAccountForm({ confirmText, onlyAdmin }: { confirmText: string; onlyAdmin: boolean }) {
  const [state, action] = useActionState(deleteAccount, null);
  const [open, setOpen] = useState(false);
  if (onlyAdmin) {
    return <p className="text-sm text-text-2">You're the only administrator, so this account can't be deleted. Make someone else an administrator first (Admin → Users).</p>;
  }
  if (!open) {
    return (
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        Delete my account…
      </Button>
    );
  }
  return (
    <ActionForm action={action} className="flex flex-col gap-3">
      <Notice tone="danger" title="This can't be undone">
        Your account, every certification you're studying, your progress, answers, flashcards, notes and notification settings are deleted
        permanently. Download your data first if you want to keep it.
      </Notice>
      <FormMessage state={state} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Your password" htmlFor="delete-password" error={state?.errors?.password}>
          <Input id="delete-password" name="password" type="password" autoComplete="current-password" required />
        </Field>
        <Field label={`Type ${confirmText} to confirm`} htmlFor="delete-confirm" error={state?.errors?.confirm}>
          <Input id="delete-confirm" name="confirm" autoComplete="off" required />
        </Field>
      </div>
      <div className="flex gap-2">
        <SubmitButton size="sm" variant="danger">
          Delete my account permanently
        </SubmitButton>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </ActionForm>
  );
}
