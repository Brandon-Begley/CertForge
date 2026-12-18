"use client";
import type { QuestionResponse } from "@certforge/certification-engine";
import { useId } from "react";
import { cn } from "@/lib/utils";
import type { AnswerFeedback, ServedQuestion } from "./actions";
import { OrderingInput } from "./ordering-input";

export type Draft =
  | { type: "single_choice"; choiceId: string | null }
  | { type: "multiple_choice"; choiceIds: string[] }
  | { type: "true_false"; value: boolean | null }
  | { type: "matching"; pairs: Record<string, string> }
  | { type: "ordering"; order: string[] }
  | { type: "fill_blank"; text: string };

export function emptyDraft(q: ServedQuestion): Draft {
  switch (q.view.type) {
    case "single_choice":
      return { type: "single_choice", choiceId: null };
    case "multiple_choice":
      return { type: "multiple_choice", choiceIds: [] };
    case "true_false":
      return { type: "true_false", value: null };
    case "matching":
      return { type: "matching", pairs: {} };
    case "ordering":
      return { type: "ordering", order: q.view.items!.map((i) => i.id) };
    case "fill_blank":
      return { type: "fill_blank", text: "" };
  }
}

export function toResponse(d: Draft, q: ServedQuestion): QuestionResponse | null {
  switch (d.type) {
    case "single_choice":
      return d.choiceId ? { type: d.type, choiceId: d.choiceId } : null;
    case "multiple_choice":
      return d.choiceIds.length ? { type: d.type, choiceIds: d.choiceIds } : null;
    case "true_false":
      return d.value === null ? null : { type: d.type, value: d.value };
    case "matching": {
      const prompts = q.view.prompts ?? [];
      if (prompts.some((p) => !d.pairs[p.id])) return null;
      return { type: d.type, pairs: prompts.map((p) => ({ promptId: p.id, targetId: d.pairs[p.id]! })) };
    }
    case "ordering":
      return { type: d.type, order: d.order };
    case "fill_blank":
      return d.text.trim() ? { type: d.type, text: d.text } : null;
  }
}

export function AnswerInput({
  question,
  draft,
  setDraft,
  feedback,
}: {
  question: ServedQuestion;
  draft: Draft;
  setDraft: (d: Draft) => void;
  feedback: AnswerFeedback | null;
}) {
  const name = useId();
  const locked = feedback !== null;
  const v = question.view;
  const ans = feedback?.answer;

  if (draft.type === "single_choice" || draft.type === "multiple_choice") {
    const multi = draft.type === "multiple_choice";
    const right = new Set(ans?.type === "single_choice" ? [ans.choiceId] : ans?.type === "multiple_choice" ? ans.choiceIds : []);
    const chosen = new Set(draft.type === "single_choice" ? (draft.choiceId ? [draft.choiceId] : []) : draft.choiceIds);
    return (
      <fieldset className="flex flex-col gap-2" disabled={locked}>
        <legend className="mb-2 text-sm text-text-2">{multi ? `Choose ${v.pick}.` : "Choose one."}</legend>
        {v.choices!.map((c) => {
          const isChosen = chosen.has(c.id);
          const isRight = right.has(c.id);
          return (
            <label
              key={c.id}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors",
                !locked && "hover:bg-surface-2",
                !locked && isChosen && "border-accent bg-highlight hover:bg-highlight",
                locked && isRight && "border-success bg-success/10",
                locked && isChosen && !isRight && "border-danger bg-danger/10",
                locked && "cursor-default",
              )}
            >
              <input
                type={multi ? "checkbox" : "radio"}
                name={name}
                className="mt-0.5 size-4 accent-[var(--accent)]"
                checked={isChosen}
                onChange={() => {
                  if (draft.type === "single_choice") setDraft({ ...draft, choiceId: c.id });
                  else setDraft({ ...draft, choiceIds: isChosen ? draft.choiceIds.filter((x) => x !== c.id) : [...draft.choiceIds, c.id] });
                }}
              />
              <span className="flex flex-col gap-1">
                <span>
                  {c.text}
                  {locked && isRight ? <span className="ml-2 text-xs font-semibold text-success">Correct answer</span> : null}
                  {locked && isChosen && !isRight ? <span className="ml-2 text-xs font-semibold text-danger">Your answer</span> : null}
                </span>
                {locked && feedback?.choiceExplanations[c.id] && (isChosen || isRight) ? <span className="text-xs text-text-2">{feedback.choiceExplanations[c.id]}</span> : null}
              </span>
            </label>
          );
        })}
      </fieldset>
    );
  }

  if (draft.type === "true_false") {
    const right = ans?.type === "true_false" ? ans.value : null;
    return (
      <fieldset className="flex flex-wrap gap-2" disabled={locked}>
        <legend className="mb-2 text-sm text-text-2">True or false?</legend>
        {[true, false].map((val) => {
          const isChosen = draft.value === val;
          return (
            <label
              key={String(val)}
              className={cn(
                "flex min-w-28 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                !locked && isChosen && "border-accent bg-highlight",
                locked && right === val && "border-success bg-success/10",
                locked && isChosen && right !== val && "border-danger bg-danger/10",
              )}
            >
              <input type="radio" name={name} className="size-4 accent-[var(--accent)]" checked={isChosen} onChange={() => setDraft({ ...draft, value: val })} />
              {val ? "True" : "False"}
            </label>
          );
        })}
      </fieldset>
    );
  }

  if (draft.type === "matching") {
    const right = new Map(ans?.type === "matching" ? ans.pairs.map((p) => [p.promptId, p.targetId]) : []);
    const targetText = new Map(v.targets!.map((t) => [t.id, t.text]));
    return (
      <fieldset className="flex flex-col gap-2" disabled={locked}>
        <legend className="mb-2 text-sm text-text-2">Match each item on the left with one on the right.</legend>
        {v.prompts!.map((p) => {
          const val = draft.pairs[p.id] ?? "";
          const ok = locked && right.get(p.id) === val;
          return (
            <div key={p.id} className={cn("grid grid-cols-1 items-center gap-2 rounded-lg border px-3 py-2 sm:grid-cols-2", locked && (ok ? "border-success bg-success/10" : "border-danger bg-danger/10"))}>
              <label htmlFor={`${name}-${p.id}`} className="text-sm font-medium">
                {p.text}
              </label>
              <div className="flex flex-col gap-1">
                <select
                  id={`${name}-${p.id}`}
                  value={val}
                  onChange={(e) => setDraft({ ...draft, pairs: { ...draft.pairs, [p.id]: e.target.value } })}
                  className="h-9 rounded-md border border-border-strong bg-surface px-2 text-sm"
                >
                  <option value="">Choose…</option>
                  {v.targets!.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.text}
                    </option>
                  ))}
                </select>
                {locked && !ok ? <span className="text-xs text-text-2">Correct: {targetText.get(right.get(p.id) ?? "")}</span> : null}
              </div>
            </div>
          );
        })}
      </fieldset>
    );
  }

  if (draft.type === "ordering") {
    return (
      <OrderingInput
        order={draft.order}
        text={new Map(v.items!.map((i) => [i.id, i.text]))}
        onChange={(order) => setDraft({ ...draft, order })}
        locked={locked}
        correctOrder={ans?.type === "ordering" ? ans.order : []}
      />
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="text-sm text-text-2">
        Your answer
      </label>
      <input
        id={name}
        type="text"
        autoComplete="off"
        spellCheck={false}
        value={draft.text}
        disabled={locked}
        onChange={(e) => setDraft({ ...draft, text: e.target.value })}
        className={cn(
          "h-10 max-w-sm rounded-md border border-border-strong bg-surface px-3 text-base",
          locked && (feedback?.correct ? "border-success bg-success/10" : "border-danger bg-danger/10"),
        )}
      />
    </div>
  );
}
