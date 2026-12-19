"use client";
import { checkAnswer, generateRound, wrongSlots, type CheckResult, type LabTypeName, type Problem, type Response } from "@certforge/drills";
import { Check, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { OrderingInput } from "../../practice/ordering-input";
import { recordLabRound } from "../actions";
import { DiagramBoard } from "./diagram-board";

type Draft =
  | { kind: "text"; value: string }
  | { kind: "choice"; index: number | null }
  | { kind: "order"; order: string[] }
  | { kind: "assign"; placements: Record<string, string | null> };

const emptyDraft = (p: Problem): Draft =>
  p.kind === "text"
    ? { kind: "text", value: "" }
    : p.kind === "choice"
      ? { kind: "choice", index: null }
      : p.kind === "assign"
        ? { kind: "assign", placements: {} }
        : { kind: "order", order: p.items.map((_, i) => `s${i}`) };

function toResponse(p: Problem, d: Draft): Response | null {
  if (d.kind === "text") return d.value.trim() ? { kind: "text", value: d.value } : null;
  if (d.kind === "choice") return d.index === null ? null : { kind: "choice", index: d.index };
  if (d.kind === "assign") return p.kind === "assign" && p.slots.every((s) => d.placements[s.id]) ? { kind: "assign", placements: d.placements } : null;
  if (p.kind !== "order") return null;
  return { kind: "order", items: d.order.map((id) => p.items[Number(id.slice(1))]!) };
}

/**
 * Runs one drill: generates a round in the browser, checks each answer as it is given, then saves the score.
 * Enter checks the answer, and Enter again moves on.
 */
export function DrillRunner({ labKey, labType, params, sizes }: { labKey: string; labType: LabTypeName; params: unknown; sizes: number[] }) {
  const [size, setSize] = useState(sizes.includes(10) ? 10 : sizes[sizes.length - 1]!);
  const [problems, setProblems] = useState<Problem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [score, setScore] = useState(0);
  const [saved, setSaved] = useState<"saving" | "saved" | "error" | null>(null);
  const started = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const start = () => {
    const round = generateRound(labType, params, size);
    setProblems(round);
    setIndex(0);
    setScore(0);
    setResult(null);
    setSaved(null);
    setDraft(round[0] ? emptyDraft(round[0]) : null);
    started.current = Date.now();
  };

  const problem = problems?.[index] ?? null;
  const finished = problems !== null && index >= problems.length;

  useEffect(() => {
    if (!problem) return;
    if (result) nextRef.current?.focus();
    else if (problem.kind === "text") inputRef.current?.focus();
  }, [problem, result]);

  useEffect(() => {
    if (!finished || saved || !problems) return;
    setSaved("saving");
    recordLabRound({ labKey, correct: score, total: problems.length, seconds: Math.round((Date.now() - started.current) / 1000) }).then(
      (r) => setSaved("ok" in r ? "saved" : "error"),
      () => setSaved("error"),
    );
  }, [finished, saved, problems, labKey, score]);

  // Ordering ids are positions in the shown list, so they stay stable while the learner reorders.
  const orderText = useMemo(() => new Map(problem?.kind === "order" ? problem.items.map((t, i) => [`s${i}`, t] as const) : []), [problem]);
  const response = problem && draft ? toResponse(problem, draft) : null;
  const check = () => {
    if (!problem || !response || result) return;
    const r = checkAnswer(problem, response);
    setResult(r);
    if (r.correct) setScore((s) => s + 1);
  };
  const next = () => {
    const i = index + 1;
    setIndex(i);
    setResult(null);
    setDraft(problems?.[i] ? emptyDraft(problems[i]) : null);
  };

  if (!problems) {
    return (
      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-[15px] font-medium">Questions in this round</legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((n) => (
              <label key={n} className={cn("flex min-h-11 cursor-pointer items-center rounded-full border px-5 text-[15px] transition-colors", size === n ? "border-brand bg-brand text-white" : "border-border hover:border-accent")}>
                <input type="radio" name="size" value={n} checked={size === n} onChange={() => setSize(n)} className="sr-only" />
                {n}
              </label>
            ))}
          </div>
        </fieldset>
        <Button variant="primary" size="lg" className="self-start" onClick={start}>
          Start drill
        </Button>
      </div>
    );
  }

  if (finished) {
    const pct = Math.round((score / problems.length) * 100);
    return (
      <div className="flex flex-col items-start gap-4 rounded-2xl border border-border bg-surface p-5 sm:p-6" role="status">
        <p className="text-[15px] text-text-2">Round complete</p>
        <p className="text-[32px] font-semibold tabular">
          {score} / {problems.length} <span className="text-[20px] text-text-2">({pct}%)</span>
        </p>
        <p className="text-[14px] text-text-2">
          {saved === "saved" ? "Saved to your drill history." : saved === "error" ? "Couldn't save this round. Your connection may have dropped." : "Saving…"}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={start}>
            <RotateCcw /> Another round
          </Button>
          <Link href="/drills" className="inline-flex min-h-10 items-center rounded-full px-4 text-[14px] text-accent">
            All drills
          </Link>
        </div>
      </div>
    );
  }

  if (!problem || !draft) return null;
  return (
    <form
      className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (result) next();
        else check();
      }}
    >
      <div className="flex items-center justify-between text-[14px] text-text-2">
        <span>
          Question {index + 1} of {problems.length}
        </span>
        <span className="tabular">Score {score}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${(index / problems.length) * 100}%` }} />
      </div>
      {problem.exhibit ? (
        <figure className="m-0">
          <figcaption className="sr-only">Exhibit</figcaption>
          <pre tabIndex={0} aria-label="Exhibit" className="max-h-[420px] overflow-auto rounded-xl border border-border bg-[#0b0d12] p-4 font-mono text-[12.5px] leading-[1.45] whitespace-pre text-[#d7dde8]">
            {problem.exhibit}
          </pre>
        </figure>
      ) : null}
      <h2 className="text-[18px] font-medium leading-snug" id="drill-prompt">
        {problem.prompt}
      </h2>

      {problem.kind === "text" && draft.kind === "text" ? (
        <input
          ref={inputRef}
          aria-labelledby="drill-prompt"
          value={draft.value}
          onChange={(e) => setDraft({ kind: "text", value: e.target.value })}
          readOnly={!!result}
          placeholder={problem.placeholder}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          inputMode={problem.match.type === "int" || problem.match.type === "binary" ? "numeric" : problem.match.type === "ipv4" ? "decimal" : "text"}
          className={cn(
            "h-12 rounded-xl border bg-surface-2 px-4 font-mono text-[16px] focus:outline-none",
            result ? (result.correct ? "border-success" : "border-danger") : "border-border focus:border-accent",
          )}
        />
      ) : null}

      {problem.kind === "choice" && draft.kind === "choice" ? (
        <fieldset className="flex flex-col gap-2" aria-labelledby="drill-prompt">
          {problem.choices.map((c, i) => {
            const chosen = draft.index === i;
            const right = result && i === problem.answerIndex;
            const wrong = result && chosen && !result.correct;
            return (
              <label
                key={c}
                className={cn(
                  "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-2 text-[15px] transition-colors",
                  right ? "border-success bg-success/10" : wrong ? "border-danger bg-danger/10" : chosen ? "border-brand bg-[#16264d]" : "border-border hover:border-accent",
                  result && "cursor-default",
                )}
              >
                <input type="radio" name="choice" className="sr-only" checked={chosen} disabled={!!result} onChange={() => setDraft({ kind: "choice", index: i })} />
                <span className="flex-1">{c}</span>
                {right ? <Check className="size-5 text-success" aria-label="Correct answer" /> : wrong ? <X className="size-5 text-danger" aria-label="Your answer" /> : null}
              </label>
            );
          })}
        </fieldset>
      ) : null}

      {problem.kind === "order" && draft.kind === "order" ? (
        <OrderingInput
          order={draft.order}
          text={orderText}
          onChange={(order) => setDraft({ kind: "order", order })}
          locked={!!result}
          correctOrder={result ? problem.answer.map((step) => `s${problem.items.indexOf(step)}`) : []}
        />
      ) : null}

      {problem.kind === "assign" && draft.kind === "assign" ? (
        <DiagramBoard
          problem={problem}
          placements={draft.placements}
          onChange={(placements) => setDraft({ kind: "assign", placements })}
          locked={!!result}
          wrong={result ? wrongSlots(problem, draft.placements) : []}
        />
      ) : null}

      {result ? (
        <div className={cn("flex flex-col gap-2 rounded-xl border-l-4 bg-surface-2 px-4 py-3", result.correct ? "border-success" : "border-danger")} role="status">
          <p className="text-[15px] font-medium">{result.correct ? "Correct" : "Not quite"}</p>
          {result.note ? <p className="text-[14px]">{result.note}</p> : null}
          {!result.correct && problem.kind === "text" ? (
            <p className="text-[14px]">
              Answer: <span className="font-mono">{problem.answer}</span>
            </p>
          ) : null}
          {problem.kind === "assign" ? (
            <ul className="flex list-disc flex-col gap-1 pl-5 text-[14px] text-text-2">
              {problem.slots.map((s) => (
                <li key={s.id}>{problem.slotExplanations[s.id]}</li>
              ))}
            </ul>
          ) : null}
          <p className="whitespace-pre-line text-[14px] text-text-2">{problem.explanation}</p>
        </div>
      ) : null}

      <div className="flex items-center gap-3">
        {result ? (
          <Button ref={nextRef} type="submit" variant="primary">
            {index + 1 === problems.length ? "See results" : "Next"}
          </Button>
        ) : (
          <Button type="submit" variant="primary" disabled={!response}>
            Check
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={() => setProblems(null)}>
          Stop
        </Button>
      </div>
    </form>
  );
}

