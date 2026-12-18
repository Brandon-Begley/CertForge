import { Check, Circle, CircleDot } from "lucide-react";
import { setObjectiveStatus } from "@/app/(app)/study-actions";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "not_started", label: "Not started", Icon: Circle },
  { value: "in_progress", label: "In progress", Icon: CircleDot },
  { value: "completed", label: "Completed", Icon: Check },
] as const;

/** Segmented control backed by a server action; works without JavaScript. */
export function StatusControl({ objectiveId, status }: { objectiveId: string; status: string }) {
  return (
    <form action={setObjectiveStatus} className="inline-flex rounded-md border p-0.5" aria-label="Learning status">
      <input type="hidden" name="objectiveId" value={objectiveId} />
      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="submit"
          name="status"
          value={value}
          aria-pressed={status === value}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-sm px-2.5 text-xs font-medium text-text-2 hover:text-text",
            status === value && (value === "completed" ? "bg-success-soft text-success" : value === "in_progress" ? "bg-accent-soft text-accent" : "bg-surface-3 text-text"),
          )}
        >
          <Icon className="size-3.5" aria-hidden />
          {label}
        </button>
      ))}
    </form>
  );
}

export function StatusIcon({ status }: { status: string }) {
  if (status === "completed") return <Check className="size-4 text-success" aria-label="Completed" />;
  if (status === "in_progress") return <CircleDot className="size-4 text-accent" aria-label="In progress" />;
  return <Circle className="size-4 text-text-3" aria-label="Not started" />;
}
