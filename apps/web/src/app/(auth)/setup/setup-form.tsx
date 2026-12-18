"use client";
import { ActionForm } from "@/components/ui/action-form";
import { useActionState } from "react";
import { Field, Input } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { completeSetup } from "./actions";

export function SetupForm({ tokenRequired }: { tokenRequired: boolean }) {
  const [state, action] = useActionState(completeSetup, null);
  const err = (k: string) => state?.errors?.[k];
  return (
    <ActionForm action={action} className="flex flex-col gap-3" noValidate>
      <FormMessage state={state} />
      {tokenRequired && (
        <Field label="Setup token" htmlFor="token" error={err("token")} hint={<>The <code className="font-mono">CERTFORGE_SETUP_TOKEN</code> value from this server&apos;s .env file.</>}>
          <Input id="token" name="token" autoComplete="off" spellCheck={false} required className="font-mono" />
        </Field>
      )}
      <Field label="Username" htmlFor="username" error={err("username")} hint="Letters, digits, '.' and '_'.">
        <Input id="username" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
      </Field>
      <Field label="Password" htmlFor="password" error={err("password")} hint="At least 12 characters.">
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={12} />
      </Field>
      <Field label="Confirm password" htmlFor="confirmPassword" error={err("confirmPassword")}>
        <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required />
      </Field>
      <Field label="Email (optional)" htmlFor="email" error={err("email")} hint="Lets you sign in with your email too.">
        <Input id="email" name="email" type="email" autoComplete="email" />
      </Field>
      <SubmitButton variant="primary" size="lg" className="mt-2" pendingText="Creating account…">
        Create administrator
      </SubmitButton>
    </ActionForm>
  );
}
