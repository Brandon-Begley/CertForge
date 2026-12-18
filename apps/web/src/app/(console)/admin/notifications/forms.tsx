"use client";

import { useActionState } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { savePolicy, saveSmtp, testSmtp } from "./actions";

export function SmtpForm({ smtp }: { smtp: { host: string; port: number; secure: boolean; user: string | null; hasPassword: boolean; from: string } | null }) {
  const [state, action] = useActionState(saveSmtp, null);
  return (
    <ActionForm action={action} className="flex flex-col gap-3">
      <FormMessage state={state} />
      <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
        <Field label="SMTP server" htmlFor="host" error={state?.errors?.host}>
          <Input id="host" name="host" defaultValue={smtp?.host} placeholder="smtp.example.com" required autoComplete="off" />
        </Field>
        <Field label="Port" htmlFor="port" error={state?.errors?.port}>
          <Input id="port" name="port" type="number" defaultValue={smtp?.port ?? 587} min={1} max={65535} required />
        </Field>
      </div>
      <Field label="Security" htmlFor="security">
        <Select id="security" name="security" defaultValue={smtp ? (smtp.secure ? "tls" : "starttls") : "starttls"} className="max-w-72">
          <option value="starttls">STARTTLS (usually port 587)</option>
          <option value="tls">TLS from the start (usually port 465)</option>
        </Select>
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Username" htmlFor="user" hint="Leave empty if the server needs no sign-in.">
          <Input id="user" name="user" defaultValue={smtp?.user ?? ""} autoComplete="off" />
        </Field>
        <Field label="Password" htmlFor="password" hint={smtp?.hasPassword ? "Saved. Leave empty to keep it." : "Stored encrypted."}>
          <Input id="password" name="password" type="password" autoComplete="new-password" />
        </Field>
      </div>
      <Field label="Send as" htmlFor="from" hint='For example: CertForge <certforge@example.com>' error={state?.errors?.from}>
        <Input id="from" name="from" defaultValue={smtp?.from} required />
      </Field>
      <div>
        <SubmitButton size="sm">Save SMTP settings</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function SmtpTestForm() {
  const [state, action] = useActionState(testSmtp, null);
  return (
    <ActionForm action={action} className="flex flex-col gap-3">
      <FormMessage state={state} />
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Send a test to" htmlFor="to" className="min-w-60 flex-1" error={state?.errors?.to}>
          <Input id="to" name="to" type="email" required />
        </Field>
        <SubmitButton size="sm" variant="secondary">
          Send test email
        </SubmitButton>
      </div>
    </ActionForm>
  );
}

export function PolicyForm({ policy }: { policy: { allowHttp: boolean; privateHosts: string[] } }) {
  const [state, action] = useActionState(savePolicy, null);
  return (
    <ActionForm action={action} className="flex flex-col gap-3">
      <FormMessage state={state} />
      <Field
        label="Hosts allowed on private networks"
        htmlFor="privateHosts"
        hint="One per line, e.g. ntfy.lan or 192.168.1.20. Only these may resolve to LAN, Tailscale (100.64.0.0/10) or loopback addresses."
        error={state?.errors?.privateHosts}
      >
        <Textarea id="privateHosts" name="privateHosts" defaultValue={policy.privateHosts.join("\n")} rows={4} spellCheck={false} />
      </Field>
      <label className="flex min-h-11 items-start gap-3 text-sm">
        <Checkbox name="allowHttp" defaultChecked={policy.allowHttp} className="mt-0.5" />
        <span>
          <span className="font-medium">Allow plain http:// URLs</span>
          <span className="block text-text-2">Not recommended: tokens would travel unencrypted. Only for LAN servers without TLS.</span>
        </span>
      </label>
      <div>
        <SubmitButton size="sm">Save</SubmitButton>
      </div>
    </ActionForm>
  );
}
