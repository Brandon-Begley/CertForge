"use client";
import type { QuestionResponse } from "@certforge/certification-engine";
import { ArrowDown, ArrowUp, Check, CircleAlert, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Panel, PanelBody } from "@/components/ui/panel";
import { cn } from "@/lib/utils";
import { nextQuestion, submitAnswer, type AnswerFeedback, type ServedQuestion } from "./actions";

export interface ObjectiveOption {
  key: string;
  title: string;
  questions: number;
}

type Draft =
  | { type: "single_choice"; choiceId: string | null }
  | { type: "multiple_choice"; choiceIds: string[] }
  | { type: "true_false"; value: boolean | null }
  | { type: "matching"; pairs: Record<string, string> }
  | { type: "ordering"; order: string[] }
  | { type: "fill_blank"; text: string };

function emptyDraft(q: ServedQuestion): Draft {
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

function toResponse(d: Draft, q: ServedQuestion): QuestionResponse | null {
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

const DIFFICULTY = ["", "Warm-up", "Easy", "Medium", "Hard", "Very hard"];

export function PracticeSession({ objectives, initialObjective }: { objectives: ObjectiveOption[]; initialObjective: string | null }) {
  const [objectiveKey, setObjectiveKey] = useState<string | null>(initialObjective);
  const [question, setQuestion] = useState<ServedQuestion | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [done, setDone] = useState<{ poolSize: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const [tally, setTally] = useState({ answered: 0, correct: 0 });
  const [pending, start] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const filterId = useId();

  const load = useCallback((key: string | null, exclude: string[]) => {
    start(async () => {
      setError(null);
      const r = await nextQuestion({ objectiveKey: key, exclude });
      if ("error" in r) return setError(r.error);
      setFeedback(null);
      if ("done" in r) {
        setQuestion(null);
        setDone({ poolSize: r.poolSize });
        return;
      }
      setDone(null);
      setQuestion(r);
      setDraft(emptyDraft(r));
      requestAnimationFrame(() => headingRef.current?.focus());
    });
  }, []);

  useEffect(() => {
    load(initialObjective, []);
  }, [initialObjective, load]);

  const changeObjective = (key: string | null) => {
    setObjectiveKey(key);
    setSeen([]);
    setTally({ answered: 0, correct: 0 });
    const url = new URL(window.location.href);
    if (key) url.searchParams.set("objective", key);
    else url.searchParams.delete("objective");
    window.history.replaceState(null, "", url);
    load(key, []);
  };

  const response = question && draft ? toResponse(draft, question) : null;

  const check = () => {
    if (!question || !response) return;
    start(async () => {
      const r = await submitAnswer({ questionId: question.questionId, response });
      if ("error" in r) return setError(r.error);
      setFeedback(r);
      setSeen((s) => [...s, question.questionId]);
      setTally((t) => ({ answered: t.answered + 1, correct: t.correct + (r.correct ? 1 : 0) }));
    });
  };

  const next = () => load(objectiveKey, seen);

  const restart = () => {
    setSeen([]);
    setTally({ answered: 0, correct: 0 });
    load(objectiveKey, []);
  };

  const total = objectives.reduce((n, o) => n + o.questions, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={filterId} className="text-xs font-medium text-text-2">
            Questions from
          </label>
          <select
            id={filterId}
            value={objectiveKey ?? ""}
            onChange={(e) => changeObjective(e.target.value || null)}
            className="h-9 max-w-full rounded-md border border-border-strong bg-surface px-2 text-sm sm:w-96"
            disabled={pending}
          >
            <option value="">All objectives ({total} questions)</option>
            {objectives.map((o) => (
              <option key={o.key} value={o.key} disabled={o.questions === 0}>
                {o.key} {o.title} ({o.questions})
              </option>
            ))}
          </select>
        </div>
        <p className="text-sm text-text-2" aria-live="polite">
          {tally.answered === 0 ? "No answers yet this session." : `This session: ${tally.correct} of ${tally.answered} correct.`}
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      ) : null}

      {done ? (
        <Panel>
          <PanelBody className="flex flex-col items-start gap-3 py-8">
            <h2 ref={headingRef} tabIndex={-1} className="font-serif text-xl font-semibold outline-none">
              {done.poolSize === 0 ? "No practice questions here yet" : "You've been through this whole set"}
            </h2>
            <p className="text-sm text-text-2">
              {done.poolSize === 0
                ? "This objective has no questions yet. Pick another, or practise all objectives."
                : `${tally.correct} of ${tally.answered} correct this session. Going again starts with the ones you got wrong.`}
            </p>
            <div className="flex flex-wrap gap-2">
              {done.poolSize > 0 ? (
                <Button variant="primary" onClick={restart} disabled={pending}>
                  <RotateCcw /> Practise this set again
                </Button>
              ) : null}
              <Button asChild>
                <Link href="/learn">Back to Study</Link>
              </Button>
            </div>
          </PanelBody>
        </Panel>
      ) : null}

      {question && draft ? (
        <Panel>
          <PanelBody className="flex flex-col gap-4 py-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-text-2">
              {question.objectiveKeys.map((k) => (
                <Link key={k} href={`/learn/${encodeURIComponent(k)}`} className="hover:underline">
                  <Badge>Objective {k}</Badge>
                </Link>
              ))}
              <span>{DIFFICULTY[question.difficulty]}</span>
              {question.origin === "ai_generated" && question.reviewStatus !== "reviewed" ? (
                <span className="inline-flex items-center gap-1 text-warning">
                  <CircleAlert className="size-3.5" aria-hidden /> AI-drafted, not yet reviewed by a person
                </span>
              ) : null}
            </div>

            <h2 ref={headingRef} tabIndex={-1} className="sr-only outline-none">
              Question {tally.answered + (feedback ? 0 : 1)}
            </h2>
            {question.view.scenarioHtml ? (
              <div className="prose-cf rounded-md bg-surface-2 px-4 py-2 text-sm" dangerouslySetInnerHTML={{ __html: question.view.scenarioHtml }} />
            ) : null}
            <div className="prose-cf text-[17px] [&>p:first-child]:mt-0" dangerouslySetInnerHTML={{ __html: question.view.stemHtml }} />

            <AnswerInput question={question} draft={draft} setDraft={setDraft} feedback={feedback} />

            {feedback ? (
              <div className={cn("rounded-lg border px-4 py-3", feedback.correct ? "border-success/40 bg-success/10" : "border-danger/40 bg-danger/10")} role="status">
                <p className={cn("flex items-center gap-2 font-semibold", feedback.correct ? "text-success" : "text-danger")}>
                  {feedback.correct ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
                  {feedback.correct ? "Correct" : feedback.score > 0 ? `Partly correct (${Math.round(feedback.score * 100)}%)` : "Not quite"}
                </p>
                {!feedback.correct && feedback.answer.type === "fill_blank" ? (
                  <p className="mt-1 text-sm">
                    Accepted answer: <strong>{feedback.answer.text}</strong>
                  </p>
                ) : null}
                <div className="prose-cf mt-1 text-sm [&>p:first-child]:mt-1" dangerouslySetInnerHTML={{ __html: feedback.explanationHtml }} />
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              {feedback ? (
                <Button variant="primary" onClick={next} disabled={pending}>
                  Next question
                </Button>
              ) : (
                <Button variant="primary" onClick={check} disabled={pending || !response}>
                  Check answer
                </Button>
              )}
              {!feedback && !response ? <span className="text-xs text-text-3">Answer first, then check.</span> : null}
            </div>
          </PanelBody>
        </Panel>
      ) : null}

      {!question && !done && !error ? <p className="text-sm text-text-2">Loading a question…</p> : null}
    </div>
  );
}

function AnswerInput({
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
    const text = new Map(v.items!.map((i) => [i.id, i.text]));
    const right = ans?.type === "ordering" ? ans.order : [];
    const move = (i: number, dir: -1 | 1) => {
      const order = [...draft.order];
      const j = i + dir;
      if (j < 0 || j >= order.length) return;
      [order[i], order[j]] = [order[j]!, order[i]!];
      setDraft({ ...draft, order });
    };
    return (
      <fieldset disabled={locked}>
        <legend className="mb-2 text-sm text-text-2">Put these in the right order, first at the top. Use the arrows to move an item.</legend>
        <ol className="flex flex-col gap-2">
          {draft.order.map((id, i) => {
            const ok = locked && right[i] === id;
            return (
              <li key={id} className={cn("flex items-center gap-2 rounded-lg border px-3 py-2 text-sm", locked && (ok ? "border-success bg-success/10" : "border-danger bg-danger/10"))}>
                <span className="tabular w-5 text-text-3">{i + 1}.</span>
                <span className="flex-1">{text.get(id)}</span>
                {locked && !ok ? <span className="text-xs text-text-2">Should be {right.indexOf(id) + 1}</span> : null}
                {!locked ? (
                  <span className="flex gap-1">
                    <Button size="icon" variant="ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move "${text.get(id)}" up`}>
                      <ArrowUp />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => move(i, 1)} disabled={i === draft.order.length - 1} aria-label={`Move "${text.get(id)}" down`}>
                      <ArrowDown />
                    </Button>
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
      </fieldset>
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
