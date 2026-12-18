"use client";
import { RefreshCw, Upload } from "lucide-react";
import { useActionState } from "react";
import { Checkbox, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { adminSyncBundledPacks, adminUploadPack, type PackActionState } from "../actions";

function Result({ state }: { state: PackActionState }) {
  if (!state?.message) return null;
  return (
    <Notice tone={state.ok ? "success" : "danger"} title={state.message}>
      {state.details?.length ? (
        <ul className="mt-1 list-disc pl-4 text-xs">
          {state.details.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      ) : null}
    </Notice>
  );
}

export function SyncBundledForm() {
  const [state, action] = useActionState<PackActionState>(adminSyncBundledPacks, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <Result state={state} />
      <div>
        <SubmitButton size="sm" pendingText="Checking…">
          <RefreshCw aria-hidden /> Install / update bundled packs
        </SubmitButton>
      </div>
    </form>
  );
}

export function UploadPackForm() {
  const [state, action] = useActionState<PackActionState, FormData>(adminUploadPack, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <Result state={state} />
      <Input type="file" name="archive" accept=".zip,application/zip" required className="h-auto py-1.5 file:mr-3 file:rounded-sm file:border-0 file:bg-surface-3 file:px-2 file:py-0.5 file:text-xs" aria-label="Pack archive (.zip)" />
      <label className="flex items-center gap-2 text-xs text-text-2">
        <Checkbox name="allowDowngrade" /> Allow installing an older version
      </label>
      <div>
        <SubmitButton size="sm" variant="primary" pendingText="Validating…">
          <Upload aria-hidden /> Validate and install
        </SubmitButton>
      </div>
      <p className="text-xs text-text-3">Max 25 MB. Packs are validated (schema, file hashes, references, unsafe content) before anything is installed. Packs never contain executable code.</p>
    </form>
  );
}
