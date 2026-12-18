"use client";
import { Check, CircleAlert, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Panel, PanelBody } from "@/components/ui/panel";
import { cn } from "@/lib/utils";
import { nextQuestion, submitAnswer, type AnswerFeedback, type ServedQuestion } from "./actions";
import { AnswerInput, emptyDraft, toResponse, type Draft } from "./answer-input";

export interface ObjectiveOption {
  key: string;
  title: string;
  questions: number;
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

