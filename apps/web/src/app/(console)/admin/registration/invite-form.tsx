"use client";
import { Copy } from "lucide-react";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { adminCreateInvite, type InviteState } from "../actions";

export function CreateInviteForm() {
  const [state, action] = useActionState<InviteState, FormData>(adminCreateInvite, null);
  const [copied, setCopied] = useState(false);
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormMessage state={state} />
      {state?.link ? (
        <div className="flex items-center gap-2">
          <Input readOnly value={state.link} className="font-mono text-xs" onFocus={(e) => e.currentTarget.select()} aria-label="Invitation link" />
          <Button
            type="button"
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(state.link!);
              setCopied(true);
            }}
          >
            <Copy aria-hidden /> {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem_7rem]">
        <Field label="Email (optional)" htmlFor="inv-email" error={state?.errors?.email} hint="If set, only this address can use the link.">
          <Input id="inv-email" name="email" type="email" />
        </Field>
        <Field label="Role" htmlFor="inv-role">
          <Select id="inv-role" name="role" defaultValue="user">
            <option value="user">User</option>
            <option value="editor">Content editor</option>
            <option value="admin">Administrator</option>
          </Select>
        </Field>
        <Field label="Valid for" htmlFor="inv-days">
          <Select id="inv-days" name="days" defaultValue="7">
            <option value="1">1 day</option>
            <option value="7">7 days</option>
            <option value="30">30 days</option>
          </Select>
        </Field>
      </div>
      <Field label="Note (optional)" htmlFor="inv-note">
        <Input id="inv-note" name="note" maxLength={200} />
      </Field>
      <div>
        <SubmitButton size="sm" variant="primary">
          Create invitation link
        </SubmitButton>
      </div>
    </form>
  );
}
