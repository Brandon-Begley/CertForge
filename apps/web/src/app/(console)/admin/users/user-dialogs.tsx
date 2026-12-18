"use client";
import { ActionForm } from "@/components/ui/action-form";
import { UserPlus } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { adminCreateUser, adminResetPassword } from "../actions";

export function CreateUserDialog() {
  const [state, action] = useActionState(adminCreateUser, null);
  const err = (k: string) => state?.errors?.[k];
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus aria-hidden /> Create user
        </Button>
      </DialogTrigger>
      <DialogContent title="Create user" description="Set a temporary password and share it privately.">
        <ActionForm action={action} className="flex flex-col gap-3">
          <FormMessage state={state} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name" htmlFor="cu-name" error={err("name")}>
              <Input id="cu-name" name="name" required />
            </Field>
            <Field label="Username" htmlFor="cu-username" error={err("username")}>
              <Input id="cu-username" name="username" required />
            </Field>
          </div>
          <Field label="Email" htmlFor="cu-email" error={err("email")}>
            <Input id="cu-email" name="email" type="email" required />
          </Field>
          <Field label="Temporary password" htmlFor="cu-password" error={err("password")} hint="At least 12 characters.">
            <Input id="cu-password" name="password" type="text" autoComplete="off" minLength={12} required />
          </Field>
          <Field label="Role" htmlFor="cu-role">
            <Select id="cu-role" name="role" defaultValue="user">
              <option value="user">User</option>
              <option value="editor">Content editor</option>
              <option value="admin">Administrator</option>
            </Select>
          </Field>
          <div className="flex justify-end">
            <SubmitButton variant="primary">Create</SubmitButton>
          </div>
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}

export function ResetPasswordDialog({ userId, name }: { userId: string; name: string }) {
  const [state, action] = useActionState(adminResetPassword, null);
  return (
    <Dialog>
      <DialogTrigger className="h-7 rounded-md px-2 text-xs text-text-2 hover:bg-surface-2 hover:text-text">Reset password</DialogTrigger>
      <DialogContent title={`Reset password for ${name}`} description="Their existing sessions are signed out.">
        <form action={action} className="flex flex-col gap-3">
          <FormMessage state={state} />
          <input type="hidden" name="userId" value={userId} />
          <Field label="Temporary password" htmlFor={`rp-${userId}`} error={state?.errors?.password} hint="At least 12 characters. Share it privately.">
            <Input id={`rp-${userId}`} name="password" type="text" autoComplete="off" minLength={12} required />
          </Field>
          <div className="flex justify-end">
            <SubmitButton variant="primary">Set password</SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
