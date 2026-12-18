"use client";
import { Plus } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { logStudyActivity } from "@/app/(app)/study-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

const KINDS = [
  ["reading", "Reading"],
  ["video", "Video"],
  ["practice", "Practice questions"],
  ["flashcards", "Flashcards"],
  ["lab", "Lab / hands-on"],
  ["review", "Review"],
  ["other", "Other"],
] as const;

export interface ObjectiveOption {
  id: string;
  key: string;
  title: string;
}

function localInputValue(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function LogStudyDialog({ objectives, defaultObjectiveId, trigger }: { objectives: ObjectiveOption[]; defaultObjectiveId?: string; trigger?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(logStudyActivity, null);
  const [when, setWhen] = useState("");
  const isoRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) setWhen(localInputValue(new Date()));
  }, [open]);
  useEffect(() => {
    if (state?.ok) setOpen(false);
  }, [state]);
  const err = (k: string) => state?.errors?.[k];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm">
            <Plus aria-hidden /> Log study time
          </Button>
        )}
      </DialogTrigger>
      <DialogContent title="Log study time" description="Counts toward your streak and weekly activity. Logging time does not mark anything as mastered.">
        <form
          action={action}
          onSubmit={() => {
            // Send an unambiguous instant: the browser's local time with its UTC offset.
            if (isoRef.current) isoRef.current.value = when ? new Date(when).toISOString() : "";
          }}
          className="flex flex-col gap-3"
        >
          <FormMessage state={state && !state.ok ? state : null} />
          <input ref={isoRef} type="hidden" name="occurredAt" />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Minutes" htmlFor="minutes" error={err("minutes")}>
              <Input id="minutes" name="minutes" type="number" inputMode="numeric" min={1} max={720} defaultValue={30} required />
            </Field>
            <Field label="Activity" htmlFor="kind">
              <Select id="kind" name="kind" defaultValue="reading">
                {KINDS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Objective" htmlFor="objectiveId" hint="Optional. Studying an objective marks it as in progress.">
            <Select id="objectiveId" name="objectiveId" defaultValue={defaultObjectiveId ?? ""}>
              <option value="">General study</option>
              {objectives.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.key} {o.title.length > 60 ? `${o.title.slice(0, 60)}…` : o.title}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="When" htmlFor="when" error={err("occurredAt")}>
            <Input id="when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} max={localInputValue(new Date())} />
          </Field>
          <Field label="Note" htmlFor="note">
            <Textarea id="note" name="note" rows={2} maxLength={500} placeholder="What did you study?" />
          </Field>
          <div className="flex justify-end">
            <SubmitButton variant="primary" pendingText="Saving…">
              Save
            </SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
