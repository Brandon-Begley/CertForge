import { Notice } from "./notice";

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string> } | null;

export function FormMessage({ state }: { state: FormState }) {
  if (!state?.message) return null;
  return <Notice tone={state.ok ? "success" : "danger"}>{state.message}</Notice>;
}
