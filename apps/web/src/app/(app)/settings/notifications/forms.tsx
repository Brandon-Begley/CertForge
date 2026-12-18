"use client";

import { BellRing, Trash2 } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { addChannel, addPushChannel, getPushKey, removeChannel, saveReminderPrefs, sendTest, toggleChannel } from "@/app/(app)/notifications/actions";
import { ActionForm } from "@/components/ui/action-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

export interface ProviderInfo {
  kind: string;
  name: string;
  description: string;
  fields: Array<{ name: string; label: string; type: "url" | "text" | "password" | "email"; placeholder?: string; help?: string; optional?: boolean; defaultValue?: string }>;
}

export interface ChannelView {
  id: string;
  kind: string;
  kindName: string;
  label: string;
  hint: string;
  enabled: boolean;
  lastSuccess: string | null;
  lastError: string | null;
}

const TIMES = Array.from({ length: 34 }, (_, i) => {
  const minutes = 6 * 60 + i * 30; // 06:00 … 22:30
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

export function ReminderForm({ prefs, hasExamDate }: { prefs: { dailyReminder: boolean; weeklySummary: boolean; examCountdown: boolean; reminderTime: string }; hasExamDate: boolean }) {
  const [state, action] = useActionState(saveReminderPrefs, null);
  const times = TIMES.includes(prefs.reminderTime) ? TIMES : [...TIMES, prefs.reminderTime].sort();
  return (
    <ActionForm action={action} className="flex flex-col gap-4">
      <FormMessage state={state} />
      <div className="flex flex-col gap-1">
        {[
          { name: "dailyReminder", label: "Daily study reminder", hint: "On your study days, if you haven't reached your daily goal yet.", on: prefs.dailyReminder },
          { name: "weeklySummary", label: "Weekly summary", hint: "Sunday: minutes studied, questions answered and objectives completed.", on: prefs.weeklySummary },
          { name: "examCountdown", label: "Exam countdown", hint: hasExamDate ? "60, 30, 14, 7, 3 and 1 day before your exam, and on the day." : "Set an exam date in Settings for this one to send anything.", on: prefs.examCountdown },
        ].map((o) => (
          <label key={o.name} className="flex min-h-11 items-start gap-3 rounded-xl px-1 py-2 text-sm">
            <Checkbox name={o.name} defaultChecked={o.on} className="mt-0.5" />
            <span>
              <span className="font-medium">{o.label}</span>
              <span className="block text-text-2">{o.hint}</span>
            </span>
          </label>
        ))}
      </div>
      <Field label="Send at" htmlFor="reminderTime" hint="Your local time, from your timezone in Settings." error={state?.errors?.reminderTime}>
        <Select id="reminderTime" name="reminderTime" defaultValue={prefs.reminderTime} className="max-w-40">
          {times.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Select>
      </Field>
      <div>
        <SubmitButton size="sm">Save reminders</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function ChannelRow({ channel }: { channel: ChannelView }) {
  const [state, action] = useActionState(sendTest, null);
  return (
    <li className="flex flex-col gap-3 px-5 py-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-medium">
            {channel.label} {!channel.enabled ? <Badge tone="warning">off</Badge> : null}
          </p>
          <p className="text-sm text-text-2">
            {channel.kindName} · {channel.hint}
          </p>
          <p className="mt-0.5 text-xs text-text-3">
            {channel.lastError ? <span className="text-danger">Last attempt failed: {channel.lastError}</span> : channel.lastSuccess ? `Last delivered ${channel.lastSuccess}` : "Nothing sent yet"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionForm action={action}>
            <input type="hidden" name="id" value={channel.id} />
            <SubmitButton size="sm" variant="secondary" disabled={!channel.enabled}>
              Send test
            </SubmitButton>
          </ActionForm>
          <form action={toggleChannel}>
            <input type="hidden" name="id" value={channel.id} />
            <Button type="submit" size="sm" variant="ghost">
              {channel.enabled ? "Turn off" : "Turn on"}
            </Button>
          </form>
          <form action={removeChannel}>
            <input type="hidden" name="id" value={channel.id} />
            <Button type="submit" size="icon" variant="ghost" aria-label={`Remove ${channel.label}`} title="Remove">
              <Trash2 className="size-4" />
            </Button>
          </form>
        </div>
      </div>
      <FormMessage state={state} />
    </li>
  );
}

export function AddChannelForm({ providers, emailReady }: { providers: ProviderInfo[]; emailReady: boolean }) {
  const [kind, setKind] = useState(providers[0]?.kind ?? "");
  const [state, action] = useActionState(addChannel, null);
  const provider = providers.find((p) => p.kind === kind);
  return (
    <ActionForm action={action} className="flex flex-col gap-3" key={state?.ok ? String(Math.random()) : "form"}>
      <FormMessage state={state} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Type" htmlFor="kind">
          <Select id="kind" name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
            {providers.map((p) => (
              <option key={p.kind} value={p.kind}>
                {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Name" htmlFor="label" hint="Optional, e.g. “My phone”.">
          <Input id="label" name="label" maxLength={60} placeholder={provider?.name} />
        </Field>
      </div>
      {provider ? <p className="text-sm text-text-2">{provider.description}</p> : null}
      {kind === "email" && !emailReady ? <Notice tone="warning">Email isn&apos;t set up on this server yet. An administrator can add SMTP settings under Admin → Notifications.</Notice> : null}
      {provider?.fields.map((f) => (
        <Field key={`${kind}-${f.name}`} label={f.optional ? `${f.label} (optional)` : f.label} htmlFor={`f-${f.name}`} hint={f.help} error={state?.errors?.[f.name]}>
          <Input
            id={`f-${f.name}`}
            name={f.name}
            type={f.type === "password" ? "password" : f.type === "email" ? "email" : f.type === "url" ? "url" : "text"}
            placeholder={f.placeholder}
            defaultValue={f.defaultValue}
            required={!f.optional}
            autoComplete="off"
            spellCheck={false}
          />
        </Field>
      ))}
      <div>
        <SubmitButton size="sm">Add channel</SubmitButton>
      </div>
    </ActionForm>
  );
}

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function deviceName(): string {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return os ? `${browser} on ${os}` : browser;
}

/** Turns on push notifications for the current browser (or installed app). */
export function PushButton() {
  const [support, setSupport] = useState<"checking" | "ok" | "insecure" | "unsupported" | "ios-install">("checking");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!window.isSecureContext) return setSupport("insecure");
    const ios = /iPhone|iPad/.test(navigator.userAgent);
    const standalone = window.matchMedia("(display-mode: standalone)").matches;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return setSupport(ios && !standalone ? "ios-install" : "unsupported");
    setSupport("ok");
  }, []);

  async function enable() {
    setBusy(true);
    setResult(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setResult({ ok: false, message: "Notifications are blocked for this site. Allow them in your browser's site settings, then try again." });
        return;
      }
      const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const key = await getPushKey();
      const subscription = (await registration.pushManager.getSubscription()) ?? (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) }));
      const json = subscription.toJSON();
      setResult(await addPushChannel({ endpoint: json.endpoint, keys: json.keys, device: deviceName() }));
    } catch (error) {
      setResult({ ok: false, message: `Could not turn on notifications: ${(error as Error).message}` });
    } finally {
      setBusy(false);
    }
  }

  if (support === "checking") return null;
  if (support === "insecure") return <Notice tone="info">Browser notifications need CertForge to be opened over HTTPS.</Notice>;
  if (support === "ios-install") return <Notice tone="info">On iPhone and iPad, first add CertForge to your Home Screen (Share → Add to Home Screen), open it from there, then turn notifications on.</Notice>;
  if (support === "unsupported") return <Notice tone="info">This browser doesn&apos;t support push notifications. Try ntfy, Telegram or email instead.</Notice>;
  return (
    <div className="flex flex-col gap-3">
      <div>
        <Button type="button" onClick={enable} disabled={busy}>
          <BellRing className="size-4" aria-hidden /> {busy ? "Turning on…" : "Turn on for this browser"}
        </Button>
      </div>
      {result ? <Notice tone={result.ok ? "success" : "danger"}>{result.message}</Notice> : null}
    </div>
  );
}
