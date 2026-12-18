"use client";
import { createContext, useContext, useTransition, type ComponentProps, type FormEvent } from "react";

const PendingContext = createContext(false);

/**
 * A form that submits to a server action WITHOUT React's automatic reset. With `<form action>`, React 19
 * clears every uncontrolled field after the action finishes, so a validation error would wipe what the
 * user typed (dates, selects, radios). Use this for forms that return errors; keep `<form action>` where
 * clearing is wanted (password forms).
 *
 * `beforeSubmit` may return false to stop the submission (a multi-step form uses it to advance a step).
 */
export function ActionForm({
  action,
  beforeSubmit,
  ...props
}: Omit<ComponentProps<"form">, "action" | "onSubmit"> & { action: (data: FormData) => void; beforeSubmit?: (e: FormEvent<HTMLFormElement>) => boolean }) {
  const [pending, start] = useTransition();
  return (
    <PendingContext value={pending}>
      <form
        {...props}
        onSubmit={(e) => {
          e.preventDefault();
          if (beforeSubmit && !beforeSubmit(e)) return;
          const submitter = (e.nativeEvent as SubmitEvent).submitter;
          const data = new FormData(e.currentTarget, submitter);
          start(() => action(data));
        }}
      />
    </PendingContext>
  );
}

/** True while the surrounding ActionForm's action runs. */
export function useActionFormPending() {
  return useContext(PendingContext);
}
