"use client";
import { ActionForm } from "@/components/ui/action-form";
import { useActionState } from "react";
import { Field, Input } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { register } from "./actions";

export function RegisterForm({ invite, invitedEmail }: { invite: string | null; invitedEmail: string | null }) {
  const [state, action] = useActionState(register, null);
  const err = (k: string) => state?.errors?.[k];
  return (
    <ActionForm action={action} className="flex flex-col gap-3" noValidate>
      {invite ? <input type="hidden" name="invite" value={invite} /> : null}
      <FormMessage state={state} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Name" htmlFor="name" error={err("name")}>
          <Input id="name" name="name" autoComplete="name" required aria-invalid={!!err("name")} />
        </Field>
        <Field label="Username" htmlFor="username" error={err("username")}>
          <Input id="username" name="username" autoComplete="username" required aria-invalid={!!err("username")} />
        </Field>
      </div>
      <Field label="Email" htmlFor="email" error={err("email")}>
        <Input id="email" name="email" type="email" autoComplete="email" defaultValue={invitedEmail ?? undefined} readOnly={!!invitedEmail} required aria-invalid={!!err("email")} />
      </Field>
      <Field label="Password" htmlFor="password" error={err("password")} hint="At least 12 characters.">
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={12} aria-invalid={!!err("password")} />
      </Field>
      <SubmitButton variant="primary" size="lg" className="mt-2" pendingText="Creating account…">
        Create account
      </SubmitButton>
    </ActionForm>
  );
}
