"use client";
import { ArrowLeft, ArrowRight, Flag, LayoutGrid, ListChecks, RotateCcw, Timer, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { nextQuestion, submitAnswer, type AnswerFeedback, type ServedQuestion } from "./actions";
import { resumeMockExam, startMockExam, submitMockExam, type MockStart } from "./mock-actions";
import { AnswerInput, emptyDraft, toResponse, type Draft } from "./answer-input";
import { BadgeArt, CompassArt } from "@/components/cfx/art";
import { ProgressLine } from "@/components/cfx/gauge";
import { cn } from "@/lib/utils";

export interface SetObjective {
  key: string;
  title: string;
  domainKey: string;
  domainTitle: string;
  questions: number;
}

interface Slot {
  q: ServedQuestion;
  draft: Draft;
  flagged: boolean;
  feedback: AnswerFeedback | null;
  /** Mock exams: the answer and explanation for a question left blank. */
  revealed?: Omit<AnswerFeedback, "correct" | "score"> | null;
}

export interface MockOptions {
  sizes: Array<{ key: "diagnostic" | "short" | "full"; label: string; questions: number; minutes: number }>;
  /** An exam still running (e.g. after a reload): seconds left. */
  resumable: number | null;
}

type Phase = "setup" | "loading" | "running" | "submitting" | "results";

function clock(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function PracticeSet({ objectives, initialObjective, certification, mock }: { objectives: SetObjective[]; initialObjective: string | null; certification: string; mock?: MockOptions }) {
  const [scope, setScope] = useState<string>(initialObjective ?? "");
  const [size, setSize] = useState(10);
  const [phase, setPhase] = useState<Phase>("setup");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [showNav, setShowNav] = useState(true);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [reviewOnlyWrong, setReviewOnlyWrong] = useState(false);
  const headingRef = useRef<HTMLDivElement>(null);
  const isMock = Boolean(mock);
  const [mockSize, setMockSize] = useState<"diagnostic" | "short" | "full">(mock?.sizes.find((o) => o.key === "short")?.key ?? mock?.sizes[0]?.key ?? "short");
  const [examId, setExamId] = useState<string | null>(null);
  const [deadline, setDeadline] = useState(0);
  const [mockOutcome, setMockOutcome] = useState<{ late: boolean; counted: boolean; unseenCount: number; questionCount: number; weakObjectives?: Array<{ key: string; title: string }> } | null>(null);
  const finishing = useRef(false);

  const domainOf = useMemo(() => new Map(objectives.map((o) => [o.key, o])), [objectives]);
  const available = objectives.filter((o) => o.questions > 0);
  const poolSize = scope.startsWith("d:")
    ? available.filter((o) => o.domainKey === scope.slice(2)).reduce((s, o) => s + o.questions, 0)
    : scope
      ? (domainOf.get(scope)?.questions ?? 0)
      : available.reduce((s, o) => s + o.questions, 0);
  const domainGroups = [...new Map(available.map((o) => [o.domainKey, o.domainTitle])).entries()].map(([key, title]) => ({
    key,
    title,
    objectives: available.filter((o) => o.domainKey === key),
  }));

  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(t);
  }, [phase, startedAt]);

  const remaining = isMock ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : 0;
  // Time's up: hand the exam in automatically, as the real exam does.
  useEffect(() => {
    if (isMock && phase === "running" && deadline && elapsed >= 0 && Date.now() >= deadline) void finish();
  }, [elapsed, phase, isMock, deadline]);

  function loadExam(r: MockStart) {
    setSlots(r.questions.map((q) => ({ q, draft: emptyDraft(q), flagged: false, feedback: null })));
    setExamId(r.examId);
    setDeadline(r.deadline);
    setIndex(0);
    setStartedAt(Date.now() - Math.max(0, r.timeLimitSec * 1000 - (r.deadline - Date.now())));
    setElapsed(0);
    setReviewOnlyWrong(false);
    setMockOutcome(null);
    finishing.current = false;
    setPhase("running");
  }

  async function startMock(resume: boolean) {
    setPhase("loading");
    setError(null);
    const r = resume ? await resumeMockExam() : await startMockExam({ size: mockSize });
    if ("error" in r) {
      setError(r.error);
      setPhase("setup");
      return;
    }
    loadExam(r);
  }

  useEffect(() => {
    if (phase === "running") headingRef.current?.focus();
  }, [index, phase]);

  async function start() {
    if (isMock) return startMock(false);
    setPhase("loading");
    setError(null);
    const got: Slot[] = [];
    const exclude: string[] = [];
    for (let i = 0; i < size; i++) {
      const r = await nextQuestion({ objectiveKey: scope || null, exclude });
      if ("error" in r) {
        setError(r.error);
        setPhase("setup");
        return;
      }
      if ("done" in r) break;
      exclude.push(r.questionId);
      got.push({ q: r, draft: emptyDraft(r), flagged: false, feedback: null });
    }
    if (got.length === 0) {
      setError("There are no questions for this choice yet.");
      setPhase("setup");
      return;
    }
    setSlots(got);
    setIndex(0);
    setStartedAt(Date.now());
    setElapsed(0);
    setReviewOnlyWrong(false);
    setPhase("running");
  }

  async function finish() {
    if (finishing.current) return;
    finishing.current = true;
    setConfirmFinish(false);
    setPhase("submitting");
    if (isMock && examId) {
      const r = await submitMockExam({ examId, answers: slots.map((s) => ({ questionId: s.q.questionId, response: toResponse(s.draft, s.q) })) });
      if ("error" in r) {
        setError(r.error);
        setPhase("results");
        return;
      }
      setSlots(slots.map((s, i) => ({ ...s, feedback: r.feedback[i] ?? null, revealed: r.revealed[i] ?? null })));
      setMockOutcome({ late: r.late, counted: r.counted, unseenCount: r.unseenCount, questionCount: r.questionCount, weakObjectives: r.weakObjectives });
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
      setPhase("results");
      window.scrollTo({ top: 0 });
      return;
    }
    const out = [...slots];
    for (let i = 0; i < out.length; i++) {
      const s = out[i]!;
      const response = toResponse(s.draft, s.q);
      if (!response) continue; // Skipped questions are not recorded.
      const r = await submitAnswer({ questionId: s.q.questionId, response });
      if ("error" in r) {
        setError(r.error);
        continue;
      }
      out[i] = { ...s, feedback: r };
    }
    setSlots(out);
    setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    setPhase("results");
    window.scrollTo({ top: 0 });
  }

  const update = (patch: Partial<Slot>) => setSlots((all) => all.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  const answered = slots.filter((s) => toResponse(s.draft, s.q) !== null).length;

  // ---------- Setup ----------
  if ((phase === "setup" || phase === "loading") && mock) {
    const chosen = mock.sizes.find((o) => o.key === mockSize);
    return (
      <div className="mx-auto flex max-w-[760px] flex-col gap-6">
        <div>
          <p className="text-[14px] text-text-2">{certification}</p>
          <h1 className="text-[24px] font-semibold tracking-tight lg:text-[30px]">Take a mock exam</h1>
          <p className="mt-1 text-[15px] text-text-2">
            Timed like the real exam, with questions spread across the domains by their exam weight. Questions you haven&apos;t seen come first. Results come at the end.
          </p>
        </div>
        {mock.resumable ? (
          <div className="cfx-card flex flex-wrap items-center gap-3 p-5">
            <p className="flex-1 text-[15px]">
              You have a mock exam in progress, {clock(mock.resumable)} left. Answers given before you left the page weren&apos;t saved.
            </p>
            <button type="button" onClick={() => startMock(true)} disabled={phase === "loading"} className="cfx-btn cfx-btn-primary">
              Resume
            </button>
          </div>
        ) : null}
        <div className="cfx-card flex flex-col gap-5 p-5 sm:p-6">
          {mock.sizes.length === 0 || mock.sizes[0]!.questions === 0 ? (
            <p className="text-[15px] text-text-2">There are no questions for this certification yet.</p>
          ) : (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-[14px] font-medium">Length</legend>
              <div className="flex flex-wrap gap-2">
                {mock.sizes.map((o) => (
                  <label key={o.key} className={cn("flex min-h-11 cursor-pointer items-center rounded-full border px-5 text-[15px] transition-colors", mockSize === o.key ? "border-brand bg-brand text-white" : "border-border hover:border-accent")}>
                    <input type="radio" name="mock-size" value={o.key} checked={mockSize === o.key} onChange={() => setMockSize(o.key)} className="sr-only" />
                    {o.label}: {o.questions} questions, {o.minutes} min
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {mockSize === "diagnostic" ? (
            <p className="rounded-xl border border-border bg-surface-2 px-4 py-3 text-[14px] text-text-2">
              <strong className="font-medium text-text">Diagnostic:</strong> one question from every objective, to find your weak areas at the start. Afterwards you get a list of the objectives you missed, each linking to its lesson. It doesn&apos;t count as a mock exam score; your answers still count as practice.
            </p>
          ) : null}
          <ul className="flex list-disc flex-col gap-1 pl-5 text-[14px] text-text-2">
            <li>The clock starts now and keeps running even if you close the page. Keep this page open: when the clock reaches zero, your answers are handed in automatically.</li>
            <li>You can move between questions and flag them. Unanswered questions count as wrong.</li>
            <li>It counts towards your readiness if you finish in time and at least half the questions were new to you.</li>
          </ul>
          {error ? <p role="alert" className="text-[14px] text-[#ff8a87]">{error}</p> : null}
          <button type="button" onClick={start} disabled={phase === "loading" || !chosen || chosen.questions === 0} className="cfx-btn cfx-btn-primary self-start">
            {phase === "loading" ? "Preparing your exam…" : "Start the clock"}
            {phase === "loading" ? null : <Timer />}
          </button>
        </div>
        <p className="text-[13px] text-text-3">
          CompTIA reports a scaled score from 100 to 900. There&apos;s no public way to convert a percentage into that scale, so CertForge shows the share of points you earned.
        </p>
      </div>
    );
  }
  if (phase === "setup" || phase === "loading") {
    return (
      <div className="mx-auto flex max-w-[760px] flex-col gap-6">
        <div>
          <p className="text-[14px] text-text-2">{certification}</p>
          <h1 className="text-[24px] font-semibold tracking-tight lg:text-[30px]">Start a practice set</h1>
          <p className="mt-1 text-[15px] text-text-2">Answer every question, then see your score, the explanations and what to study next. New questions come first.</p>
        </div>
        <div className="cfx-card flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex flex-col gap-2">
            <label htmlFor="set-scope" className="text-[14px] font-medium">
              Questions from
            </label>
            <select id="set-scope" value={scope} onChange={(e) => setScope(e.target.value)} className="h-12 rounded-xl border border-border bg-surface-2 px-3 text-[15px] focus:border-accent focus:outline-none">
              <option value="">All objectives (mixed)</option>
              {domainGroups.map((d) => (
                <optgroup key={d.key} label={`${d.key} ${d.title}`}>
                  <option value={`d:${d.key}`}>
                    All of {d.key} {d.title} ({d.objectives.reduce((s, o) => s + o.questions, 0)})
                  </option>
                  {d.objectives.map((o) => (
                    <option key={o.key} value={o.key}>
                      {o.key} {o.title} ({o.questions})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[14px] font-medium">How many</legend>
            <div className="flex flex-wrap gap-2">
              {[5, 10, 20].map((n) => (
                <label key={n} className={cn("flex min-h-11 cursor-pointer items-center rounded-full border px-5 text-[15px] transition-colors", size === n ? "border-brand bg-brand text-white" : "border-border hover:border-accent")}>
                  <input type="radio" name="size" value={n} checked={size === n} onChange={() => setSize(n)} className="sr-only" />
                  {n} questions
                </label>
              ))}
            </div>
            <p className="text-[13px] text-text-2">{poolSize} questions available{poolSize < size ? `, so this set will have ${poolSize}` : ""}.</p>
          </fieldset>
          {error ? <p role="alert" className="text-[14px] text-[#ff8a87]">{error}</p> : null}
          <button type="button" onClick={start} disabled={phase === "loading" || poolSize === 0} className="cfx-btn cfx-btn-primary self-start">
            {phase === "loading" ? "Getting questions…" : "Start"}
            {phase === "loading" ? null : <ArrowRight />}
          </button>
        </div>
        <p className="text-[13px] text-text-3">
          Untimed practice: the clock only shows how long you took. Questions not yet reviewed by a person are labelled and count at reduced weight towards readiness.
        </p>
      </div>
    );
  }

  // ---------- Results ----------
  if (phase === "results") {
    const total = slots.length;
    const right = slots.filter((s) => s.feedback?.correct).length;
    const skipped = slots.filter((s) => !s.feedback).length;
    const wrong = total - right - skipped;
    const points = slots.reduce((sum, s) => sum + (s.feedback?.score ?? 0), 0);
    const pct = Math.round((points / total) * 100);
    const strong = pct >= 80;

    const byDomain = new Map<string, { title: string; points: number; count: number }>();
    for (const s of slots) {
      const o = domainOf.get(s.q.objectiveKeys[0] ?? "");
      const key = o?.domainKey ?? "?";
      const row = byDomain.get(key) ?? { title: o?.domainTitle ?? "Other", points: 0, count: 0 };
      row.points += s.feedback?.score ?? 0;
      row.count += 1;
      byDomain.set(key, row);
    }
    const missed = [...new Set(slots.filter((s) => !s.feedback?.correct).flatMap((s) => s.q.objectiveKeys))].map((k) => domainOf.get(k)).filter((o): o is SetObjective => !!o);
    const review = slots.map((s, i) => ({ s, i })).filter(({ s }) => !reviewOnlyWrong || !s.feedback?.correct);

    return (
      <div className="mx-auto flex max-w-[960px] flex-col gap-6">
        <div className={cn("flex flex-col items-center gap-3 rounded-3xl px-6 py-8 text-center", strong ? "cfx-feature" : "cfx-card")}>
          {strong ? <BadgeArt className="size-24" /> : <CompassArt className="size-24" />}
          <h1 className="text-[24px] font-semibold tracking-tight">{isMock ? (mockOutcome?.weakObjectives ? "Diagnostic result" : "Mock exam result") : strong ? "Strong set" : pct >= 50 ? "Good progress" : "Now you know where to focus"}</h1>
          <p className={cn("text-[44px] leading-none font-semibold tabular", !strong && "text-text")}>{pct}%</p>
          <p className={cn("max-w-md text-[15px]", strong ? "text-white" : "text-text-2")}>
            {strong
              ? "Most of these are solid. Keep mixing objectives so the score reflects the whole exam."
              : "Every miss below has an explanation. Read those, then try the objectives listed under What to study next."}
          </p>
          <dl className="mt-2 grid w-full max-w-md grid-cols-4 gap-2 text-center">
            {[
              ["Right", right],
              ["Wrong", wrong],
              ["Skipped", skipped],
              ["Time", clock(elapsed)],
            ].map(([k, v]) => (
              <div key={k} className={cn("rounded-2xl px-2 py-3", strong ? "bg-white/12" : "bg-surface-2")}>
                <dt className={cn("text-[12px]", strong ? "text-white" : "text-text-2")}>{k}</dt>
                <dd className="text-[20px] font-semibold tabular">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        {error ? <p role="alert" className="text-[14px] text-[#ff8a87]">Some answers could not be saved: {error}</p> : null}
        {mockOutcome?.weakObjectives ? (
          <div className="cfx-card flex flex-col gap-3 p-5">
            <h3 className="text-[16px] font-semibold">{mockOutcome.weakObjectives.length ? `Start with these ${mockOutcome.weakObjectives.length} objectives` : "No weak spots found"}</h3>
            {mockOutcome.weakObjectives.length ? (
              <ul className="flex flex-col divide-y divide-border">
                {mockOutcome.weakObjectives.map((o) => (
                  <li key={o.key}>
                    <a href={`/learn/${encodeURIComponent(o.key)}`} className="flex min-h-11 items-center justify-between gap-3 py-2 text-[14px] hover:text-accent">
                      <span>
                        <span className="font-medium">{o.key}</span> {o.title}
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-text-3" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[14px] text-text-2">You answered every objective&apos;s question correctly. One question each is a small sample, so keep practising, but no objective stands out as weak.</p>
            )}
          </div>
        ) : null}
        {mockOutcome ? (
          <p role="status" className="cfx-card px-5 py-4 text-[14px] text-text-2">
            {mockOutcome.weakObjectives
              ? "Diagnostics don't count as a mock exam score in your readiness. Your answers count as practice for each objective."
              : mockOutcome.late
              ? "This exam was handed in after time ran out, so it isn't counted towards your readiness."
              : mockOutcome.counted
                ? `Counted towards your readiness: ${mockOutcome.unseenCount} of ${mockOutcome.questionCount} questions were new to you.`
                : `Not counted towards readiness: only ${mockOutcome.unseenCount} of ${mockOutcome.questionCount} questions were new to you, so the score could reflect memory rather than understanding. Your answers still count as practice.`}
          </p>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          <div className="cfx-card flex flex-col gap-3 p-5">
            <h3 className="text-[16px] font-semibold">By domain</h3>
            <ul className="flex flex-col gap-3">
              {[...byDomain.entries()].map(([k, d]) => (
                <li key={k} className="flex flex-col gap-1.5">
                  <span className="flex justify-between gap-2 text-[14px]">
                    <span className="truncate">
                      {k} {d.title}
                    </span>
                    <span className="shrink-0 text-text-2 tabular">
                      {Math.round((d.points / d.count) * 100)}% · {d.count} q
                    </span>
                  </span>
                  <ProgressLine value={d.points / d.count} label={`${d.title} score`} />
                </li>
              ))}
            </ul>
          </div>
          <div className="cfx-card flex flex-col gap-3 p-5">
            <h3 className="text-[16px] font-semibold">What to study next</h3>
            {missed.length ? (
              <ul className="flex flex-col gap-2">
                {missed.slice(0, 5).map((o) => (
                  <li key={o.key}>
                    <Link href={`/learn/${o.key}`} className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-[14px] hover:bg-surface-2">
                      <span className="font-medium text-accent">{o.key}</span>
                      <span className="line-clamp-1 flex-1">{o.title}</span>
                      <ArrowRight className="size-4 text-text-3" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[14px] text-text-2">Nothing missed in this set.</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => setReviewOnlyWrong((v) => !v)} aria-pressed={reviewOnlyWrong} className="cfx-btn cfx-btn-outline">
            {reviewOnlyWrong ? "Show all answers" : "Review incorrect answers"}
          </button>
          <button type="button" onClick={isMock ? () => setPhase("setup") : start} className="cfx-btn cfx-btn-primary">
            <RotateCcw /> {isMock ? "New mock exam" : "New set"}
          </button>
          <Link href="/dashboard" className="cfx-btn cfx-btn-outline">
            Back to home
          </Link>
        </div>

        <ol className="flex flex-col gap-4">
          {review.map(({ s, i }) => (
            <li key={s.q.questionId} className="cfx-card flex flex-col gap-4 p-5">
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="font-medium">Question {i + 1}</span>
                <span className="text-text-2">Objective {s.q.objectiveKeys.join(", ")}</span>
                <span className={cn("ml-auto rounded-full px-2.5 py-0.5 font-medium", !s.feedback ? "bg-surface-2 text-text-2" : s.feedback.correct ? "bg-success-soft text-success" : "bg-danger-soft text-[#ff8a87]")}>
                  {!s.feedback ? "Skipped" : s.feedback.correct ? "Right" : s.feedback.score > 0 ? `Partly right (${Math.round(s.feedback.score * 100)}%)` : "Wrong"}
                </span>
              </div>
              {s.q.view.scenarioHtml ? <div className="prose-cf text-text-2" dangerouslySetInnerHTML={{ __html: s.q.view.scenarioHtml }} /> : null}
              <div className="prose-cf text-[16px] font-medium" dangerouslySetInnerHTML={{ __html: s.q.view.stemHtml }} />
              {s.feedback ? (
                <>
                  <AnswerInput question={s.q} draft={s.draft} setDraft={() => {}} feedback={s.feedback} />
                  <div className="rounded-xl border-l-4 border-brand bg-surface-2 px-4 py-3">
                    <p className="mb-1 text-[13px] font-medium text-text-2">Explanation</p>
                    <div className="prose-cf text-[15px]" dangerouslySetInnerHTML={{ __html: s.feedback.explanationHtml }} />
                  </div>
                </>
              ) : s.revealed ? (
                <>
                  <AnswerInput question={s.q} draft={s.draft} setDraft={() => {}} feedback={{ ...s.revealed, correct: false, score: 0 }} />
                  <div className="rounded-xl border-l-4 border-brand bg-surface-2 px-4 py-3">
                    <p className="mb-1 text-[13px] font-medium text-text-2">Not answered, so it counted as wrong. Explanation</p>
                    <div className="prose-cf text-[15px]" dangerouslySetInnerHTML={{ __html: s.revealed.explanationHtml }} />
                  </div>
                </>
              ) : (
                <p className="text-[14px] text-text-2">Not answered, so not recorded. It will come up again in a later set.</p>
              )}
            </li>
          ))}
        </ol>
      </div>
    );
  }

  // ---------- Running (full screen, navigation hidden) ----------
  const s = slots[index]!;
  const last = index === slots.length - 1;
  const unanswered = slots.length - answered;
  return (
    <div className="cfx fixed inset-0 z-50 flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label={isMock ? "Mock exam" : "Practice set"}>
      <header className="flex items-center gap-3 border-b border-border px-4 py-3 sm:px-6">
        <button type="button" onClick={() => setConfirmFinish(true)} className="flex size-11 items-center justify-center rounded-full text-text-2 hover:bg-surface hover:text-text" aria-label={isMock ? "Hand in or leave this exam" : "Finish or leave this set"}>
          <X className="size-5" />
        </button>
        <span className="text-[15px] font-medium tabular">
          Question {index + 1} <span className="text-text-2">of {slots.length}</span>
        </span>
        {isMock ? (
          <span
            className={cn("ml-auto flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium text-white tabular", remaining <= 300 ? "bg-danger" : "bg-brand")}
            aria-label={`Time left ${clock(remaining)}`}
            title="Time left"
          >
            <Timer className="size-4" aria-hidden="true" />
            {clock(remaining)}
          </span>
        ) : (
          <span className="ml-auto flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-[13px] font-medium text-white tabular" aria-label={`Time taken ${clock(elapsed)}`}>
            <Timer className="size-4" aria-hidden="true" />
            {clock(elapsed)}
          </span>
        )}
        <button
          type="button"
          onClick={() => setShowNav((v) => !v)}
          aria-pressed={showNav}
          className="hidden size-11 items-center justify-center rounded-full text-text-2 hover:bg-surface hover:text-text lg:flex"
          aria-label="Question navigator"
        >
          <LayoutGrid className="size-5" />
        </button>
      </header>
      <div className="px-4 sm:px-6">
        <div className="mx-auto max-w-[1200px] py-2">
          <ProgressLine value={answered / slots.length} label={`${answered} of ${slots.length} answered`} />
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-[760px] flex-col gap-5 px-4 py-6 sm:px-6">
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-text-2">
              <span>Objective {s.q.objectiveKeys.join(", ")}</span>
              {s.q.reviewStatus !== "reviewed" ? <span className="rounded-full bg-surface-2 px-2.5 py-0.5">AI-drafted, not yet reviewed</span> : null}
            </div>
            {s.q.view.scenarioHtml ? <div className="prose-cf rounded-xl bg-surface p-4 text-text-2" dangerouslySetInnerHTML={{ __html: s.q.view.scenarioHtml }} /> : null}
            <div
              ref={headingRef}
              tabIndex={-1}
              role="heading"
              aria-level={2}
              className="prose-cf text-[19px] leading-snug font-medium outline-none sm:text-[21px]"
              dangerouslySetInnerHTML={{ __html: s.q.view.stemHtml }}
            />
            <AnswerInput key={s.q.questionId} question={s.q} draft={s.draft} setDraft={(d) => update({ draft: d })} feedback={null} />
            <button
              type="button"
              onClick={() => update({ flagged: !s.flagged })}
              aria-pressed={s.flagged}
              className={cn("flex min-h-11 items-center gap-2 self-start rounded-full px-4 text-[14px]", s.flagged ? "bg-warning-soft text-warning" : "text-text-2 hover:bg-surface")}
            >
              <Flag className="size-4" aria-hidden="true" fill={s.flagged ? "currentColor" : "none"} />
              {s.flagged ? "Flagged for review" : "Flag for review"}
            </button>
          </div>
        </div>

        {showNav ? (
          <aside className="hidden w-[280px] shrink-0 flex-col gap-4 overflow-y-auto border-l border-border p-5 lg:flex" aria-label="Question navigator">
            <h3 className="text-[15px] font-semibold">Questions</h3>
            <ol className="grid grid-cols-5 gap-2">
              {slots.map((x, i) => {
                const done = toResponse(x.draft, x.q) !== null;
                return (
                  <li key={x.q.questionId}>
                    <button
                      type="button"
                      onClick={() => setIndex(i)}
                      aria-current={i === index ? "step" : undefined}
                      aria-label={`Question ${i + 1}: ${done ? "answered" : "not answered"}${x.flagged ? ", flagged" : ""}`}
                      className={cn(
                        "relative flex size-11 items-center justify-center rounded-xl border text-[14px] font-medium tabular",
                        done ? "border-brand bg-[#16264d] text-[#a9c3ff]" : "border-border text-text-2",
                        i === index && "ring-2 ring-accent ring-offset-2 ring-offset-bg",
                      )}
                    >
                      {i + 1}
                      {x.flagged ? <Flag className="absolute -top-1.5 -right-1.5 size-4 fill-warning text-warning" aria-hidden="true" /> : null}
                    </button>
                  </li>
                );
              })}
            </ol>
            <ul className="flex flex-col gap-1.5 text-[13px] text-text-2">
              <li className="flex items-center gap-2"><span className="size-3 rounded-[4px] border border-brand bg-[#16264d]" /> Answered ({answered})</li>
              <li className="flex items-center gap-2"><span className="size-3 rounded-[4px] border border-border" /> Not answered ({unanswered})</li>
              <li className="flex items-center gap-2"><Flag className="size-3 fill-warning text-warning" aria-hidden="true" /> Flagged ({slots.filter((x) => x.flagged).length})</li>
            </ul>
          </aside>
        ) : null}
      </div>

      <footer className="cfx-bottom-nav border-t border-border bg-bg-2">
        <div className="mx-auto flex max-w-[760px] items-center gap-3 px-4 py-3 sm:px-6">
          <button type="button" onClick={() => setIndex((i) => i - 1)} disabled={index === 0} className="cfx-btn cfx-btn-outline">
            <ArrowLeft /> <span className="max-sm:sr-only">Previous</span>
          </button>
          <span className="flex-1" />
          {last ? (
            <button type="button" onClick={() => (unanswered ? setConfirmFinish(true) : finish())} className="cfx-btn cfx-btn-primary min-w-40">
              <ListChecks /> {isMock ? "Hand in" : "Finish and check"}
            </button>
          ) : (
            <button type="button" onClick={() => setIndex((i) => i + 1)} className="cfx-btn cfx-btn-primary min-w-40">
              Next question <ArrowRight />
            </button>
          )}
        </div>
      </footer>

      {confirmFinish || phase === "submitting" ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center">
          <div role="alertdialog" aria-modal="true" aria-labelledby="fin-h" className="cfx-card flex w-full max-w-sm flex-col gap-4 p-6">
            {phase === "submitting" ? (
              <p id="fin-h" className="text-[16px] font-medium" aria-live="polite">
                Checking your answers…
              </p>
            ) : (
              <>
                <h3 id="fin-h" className="text-[18px] font-semibold">
                  {isMock ? "Hand in this exam?" : "Finish this set?"}
                </h3>
                <p className="text-[15px] text-text-2">
                  {unanswered
                    ? `${unanswered} question${unanswered === 1 ? " is" : "s are"} not answered. ${isMock ? "Unanswered questions count as wrong." : "Unanswered questions are skipped and not recorded."}`
                    : "All questions are answered."}
                </p>
                <div className="flex flex-col gap-2 sm:flex-row-reverse">
                  <button type="button" onClick={finish} className="cfx-btn cfx-btn-primary">
                    {isMock ? "Hand in" : "Finish and check"}
                  </button>
                  <button type="button" onClick={() => setConfirmFinish(false)} className="cfx-btn cfx-btn-outline">
                    Keep going
                  </button>
                </div>
                <Link href="/dashboard" className="text-center text-[14px] text-accent">
                  {isMock ? "Leave without handing in (the clock keeps running)" : "Leave without saving any answers"}
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
