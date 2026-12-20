"use client";
import { Download, RefreshCw } from "lucide-react";
import { useActionState } from "react";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { adminInstallFromCatalog, adminUpdateAllFromCatalog, type PackActionState } from "../actions";

export function InstallFromCatalog({ id, examCode, label, update }: { id: string; examCode: string; label: string; update: boolean }) {
  const [state, action] = useActionState<PackActionState, FormData>(adminInstallFromCatalog, null);
  return (
    <form action={action} className="flex flex-col items-start gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="examCode" value={examCode} />
      {state?.ok ? null : (
        <SubmitButton size="sm" variant="primary" pendingText="Downloading and checking…" aria-label={`${update ? "Update" : "Install"} ${label}`}>
          {update ? <RefreshCw aria-hidden /> : <Download aria-hidden />} {update ? "Update" : "Install"}
        </SubmitButton>
      )}
      {state?.message ? (
        <Notice tone={state.ok ? "success" : "danger"} title={state.message}>
          {state.details?.length ? (
            <ul className="mt-1 list-disc pl-4 text-xs">
              {state.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          ) : null}
        </Notice>
      ) : null}
    </form>
  );
}

export function UpdateAllFromCatalog({ count }: { count: number }) {
  const [state, action] = useActionState<PackActionState, FormData>(adminUpdateAllFromCatalog, null);
  return (
    <form action={action} className="flex flex-col items-start gap-2">
      {state?.ok ? null : (
        <SubmitButton size="sm" variant="primary" pendingText="Updating…">
          <RefreshCw aria-hidden /> Update all ({count})
        </SubmitButton>
      )}
      {state?.message ? (
        <Notice tone={state.ok ? "success" : "warning"} title={state.message}>
          {state.details?.length ? (
            <ul className="mt-1 list-disc pl-4 text-xs">
              {state.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          ) : null}
        </Notice>
      ) : null}
    </form>
  );
}
