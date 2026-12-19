"use client";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { Button } from "@/components/ui/button";
import { groupByVendor } from "@/lib/vendor-groups";
import { Checkbox, Field, Input, Select } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { COMMON_CERTIFICATION_GROUPS, COMMON_CERTIFICATIONS } from "@/lib/common-certifications";
import { cn } from "@/lib/utils";
import { completeOnboarding } from "./actions";
import { CertBadge, VendorBadge } from "@/components/cert-badge";

export interface PackOption {
  id: string;
  name: string;
  examCode: string;
  vendor: string;
  status: string;
  durationMinutes: number | null;
  maxQuestions: number | null;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EXPERIENCE = [
  { value: "new_to_it", label: "New to IT", hint: "Start with the foundations. Your plan follows a beginner-friendly order." },
  { value: "some_experience", label: "Some experience", hint: "Hobbyist, homelab or helpdesk background." },
  { value: "working_professional", label: "Working IT professional", hint: "You work with this stuff and want to fill gaps quickly." },
  { value: "expert", label: "Experienced specialist", hint: "Mostly here to validate what you know and practise exam style." },
];
const MINUTES = [15, 30, 45, 60, 90, 120, 180];
const STEPS = [
  { key: "cert", label: "Certification", title: "What are you studying for?", lead: "Pick the exam you're preparing for. You can add more later." },
  { key: "experience", label: "Experience", title: "How much IT experience do you have?", lead: "This sets the order of your study plan. No wrong answers." },
  { key: "prior", label: "Certifications", title: "Any certifications already?", lead: "Tap the ones you hold, or choose None yet." },
  { key: "schedule", label: "Schedule", title: "When do you want to be ready?", lead: "An exam date and a daily target let CertForge pace your plan." },
  { key: "plan", label: "Your plan", title: "Here's your plan", lead: "Check it over. Everything here can be changed later in Settings." },
] as const;

/** Which step holds each field, so a server-side error reopens the right step. */
const FIELD_STEP: Record<string, number> = { packRowId: 0, experienceLevel: 1, priorCertifications: 2, priorOther: 2, examDate: 3, dailyStudyMinutes: 3, studyDays: 3, timezone: 3 };

const minutesLabel = (m: number) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`);

export function OnboardingForm({ packs }: { packs: PackOption[] }) {
  const [state, action] = useActionState(completeOnboarding, null);
  const [step, setStep] = useState(0);
  const [localError, setLocalError] = useState<string | null>(null);

  const packGroups = useMemo(() => groupByVendor(packs, (p) => p.vendor, () => ""), [packs]);
  const [pack, setPack] = useState(packGroups[0]?.certifications[0]?.exams[0]?.id ?? "");
  const [experience, setExperience] = useState("some_experience");
  const [none, setNone] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [other, setOther] = useState("");
  const [examDate, setExamDate] = useState("");
  const [noDate, setNoDate] = useState(false);
  const [minutes, setMinutes] = useState(45);
  const [days, setDays] = useState<Set<number>>(new Set([1, 2, 3, 4, 5]));
  const [tz, setTz] = useState("UTC");
  const zones = useMemo(() => (typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : ["UTC"]), []);
  useEffect(() => setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"), []);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  // A server-side validation error jumps back to the first step that holds a failing field.
  useEffect(() => {
    const keys = Object.keys(state?.errors ?? {});
    if (keys.length) setStep(Math.min(...keys.map((k) => FIELD_STEP[k] ?? STEPS.length - 1)));
  }, [state]);

  const err = (k: string) => state?.errors?.[k];
  const priorAnswered = none || selected.size > 0 || other.trim() !== "";

  const validate = (s: number): string | null => {
    if (s === 0 && !pack) return "Pick a certification to continue.";
    if (s === 2 && !priorAnswered) return "Pick the certifications you hold, or None yet.";
    if (s === 3 && days.size === 0) return "Pick at least one study day.";
    return null;
  };
  const next = () => {
    const problem = validate(step);
    setLocalError(problem);
    if (!problem) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };
  const back = () => {
    setLocalError(null);
    setStep((s) => Math.max(s - 1, 0));
  };

  const chosenPack = packs.find((p) => p.id === pack);
  const daysUntil = !noDate && examDate ? Math.ceil((new Date(`${examDate}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000) : null;
  const priorNames = none
    ? []
    : [...selected].map((id) => COMMON_CERTIFICATIONS.get(id) ?? id).concat(
        other
          .split(/[,\n]/)
          .map((s) => s.trim())
          .filter(Boolean),
      );
  const current = STEPS[step]!;

  return (
    <ActionForm
      action={action}
      noValidate
      className="overflow-hidden rounded-3xl border bg-surface"
      beforeSubmit={() => {
        if (step === STEPS.length - 1) return true;
        next();
        return false;
      }}
    >
      {/* Progress */}
      <div className="border-b px-5 pt-4 pb-3 md:px-7">
        <div className="flex items-center justify-between text-xs text-text-3">
          <span>
            Step <span className="font-semibold text-text">{step + 1}</span> of {STEPS.length}
          </span>
          <span className="eyebrow">{current.label}</span>
        </div>
        <ol className="mt-2 grid grid-cols-5 gap-1.5" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s.key} className={cn("h-1.5 rounded-full transition-colors", i <= step ? "bg-brand" : "bg-surface-3")}>
              <span className="sr-only">
                {s.label}
                {i < step ? " (done)" : i === step ? " (current)" : ""}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="px-5 py-6 md:px-7">
        <h2 ref={headingRef} tabIndex={-1} className="text-[24px] leading-tight font-semibold tracking-tight outline-none md:text-[28px]">
          {current.title}
        </h2>
        <p className="mt-1.5 text-base text-text-2">{current.lead}</p>
        {state?.message ? (
          <div className="mt-4">
            <FormMessage state={state} />
          </div>
        ) : null}

        <div className="mt-5">
          {/* Every step stays mounted (hidden when inactive) so the final submit carries all answers. */}
          <fieldset hidden={step !== 0}>
            <legend className="sr-only">Certification</legend>
            <div className="grid gap-2.5" role="radiogroup" aria-label="Certification">
              {packGroups.map((g) => (
                <div key={g.slug} className="grid gap-2.5">
                  {packGroups.length > 1 ? (
                    <p className="eyebrow mt-2 flex items-center gap-1.5 first:mt-0">
                      <VendorBadge vendor={g.vendor} />
                      {g.vendor}
                    </p>
                  ) : null}
                  {g.certifications.flatMap((c) => c.exams).map((p) => (
                <label key={p.id} className={cn("flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border px-4 py-4 transition-colors", pack === p.id ? "border-brand bg-brand text-white [&_.opt-sub]:text-white" : "border-border bg-surface-2 hover:border-border-strong")}>
                  <input type="radio" name="packRowId" value={p.id} checked={pack === p.id} onChange={() => setPack(p.id)} className="mt-1 size-4 accent-white" />
                  <CertBadge name={p.name} vendor={p.vendor} code={p.examCode} size="sm" />
                  <span className="min-w-0">
                    <span className="block font-medium">
                      {p.name} <span className="opt-sub ml-1 rounded-full bg-black/20 px-2 py-0.5 text-xs font-medium text-text-2">{p.examCode}</span>
                    </span>
                    <span className="opt-sub mt-0.5 block text-sm text-text-2">
                      {p.vendor}
                      {p.maxQuestions ? ` · up to ${p.maxQuestions} questions` : ""}
                      {p.durationMinutes ? ` · ${p.durationMinutes} min` : ""}
                      {p.status !== "current" ? ` · ${p.status}` : ""}
                    </span>
                  </span>
                </label>
                  ))}
                </div>
              ))}
            </div>
            {err("packRowId") ? <p className="mt-2 text-xs text-danger">{err("packRowId")}</p> : null}
          </fieldset>

          <fieldset hidden={step !== 1}>
            <legend className="sr-only">Your experience</legend>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {EXPERIENCE.map((e) => (
                <label key={e.value} className={cn("flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border px-4 py-4 transition-colors", experience === e.value ? "border-brand bg-brand text-white [&_.opt-sub]:text-white" : "border-border bg-surface-2 hover:border-border-strong")}>
                  <input type="radio" name="experienceLevel" value={e.value} checked={experience === e.value} onChange={() => setExperience(e.value)} className="mt-1 size-4 accent-white" />
                  <span>
                    <span className="block font-medium">{e.label}</span>
                    <span className="opt-sub mt-0.5 block text-sm text-text-2">{e.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div hidden={step !== 2}>
            <PriorCertifications none={none} setNone={setNone} selected={selected} setSelected={setSelected} other={other} setOther={setOther} error={err("priorCertifications")} />
          </div>

          <fieldset hidden={step !== 3}>
            <legend className="sr-only">Schedule</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Target exam date" htmlFor="examDate" error={err("examDate")} hint="Leave empty to study without a date.">
                <Input id="examDate" name="examDate" type="date" disabled={noDate} value={examDate} onChange={(e) => setExamDate(e.target.value)} />
              </Field>
              <Field label="Study time per day" htmlFor="dailyStudyMinutes">
                <Select id="dailyStudyMinutes" name="dailyStudyMinutes" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
                  {MINUTES.map((m) => (
                    <option key={m} value={m}>
                      {m < 60 ? `${m} minutes` : `${m / 60} hour${m > 60 ? "s" : ""}`}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <label className="mt-2 flex items-center gap-2 text-sm text-text-2">
              <Checkbox checked={noDate} onChange={(e) => setNoDate(e.target.checked)} /> I don&apos;t have an exam date yet
            </label>
            <div className="mt-4">
              <p className="mb-1.5 text-sm font-medium">Study days</p>
              <div className="flex flex-wrap gap-1.5">
                {DAYS.map((d, i) => (
                  <label key={d} className="cursor-pointer">
                    <input
                      type="checkbox"
                      name="studyDays"
                      value={i}
                      checked={days.has(i)}
                      onChange={() =>
                        setDays((cur) => {
                          const n = new Set(cur);
                          if (n.has(i)) n.delete(i);
                          else n.add(i);
                          return n;
                        })
                      }
                      className="peer sr-only"
                    />
                    <span className="inline-flex h-11 w-14 items-center justify-center rounded-full border text-sm text-text-2 transition-colors peer-checked:border-brand peer-checked:bg-brand peer-checked:font-medium peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--focus)]">
                      {d}
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <Field className="mt-4" label="Timezone" htmlFor="timezone" error={err("timezone")} hint="Used for streaks, daily plans and reminder times.">
              <Select id="timezone" name="timezone" value={tz} onChange={(e) => setTz(e.target.value)}>
                {zones.map((z) => (
                  <option key={z} value={z}>
                    {z.replaceAll("_", " ")}
                  </option>
                ))}
              </Select>
            </Field>
          </fieldset>

          <div hidden={step !== 4}>
            <dl className="divide-y rounded-2xl border bg-surface-2 text-sm">
              <SummaryRow label="Studying for" onEdit={() => setStep(0)}>
                {chosenPack ? (
                  <>
                    {chosenPack.name} <span className="text-text-2">{chosenPack.examCode}</span>
                  </>
                ) : (
                  "—"
                )}
              </SummaryRow>
              <SummaryRow label="Experience" onEdit={() => setStep(1)}>
                {EXPERIENCE.find((e) => e.value === experience)?.label}
              </SummaryRow>
              <SummaryRow label="Already hold" onEdit={() => setStep(2)}>
                {priorNames.length ? priorNames.join(", ") : "None yet"}
              </SummaryRow>
              <SummaryRow label="Exam" onEdit={() => setStep(3)}>
                {daysUntil === null ? "No date yet" : `${examDate}${daysUntil > 0 ? ` · ${daysUntil} days away` : ""}`}
              </SummaryRow>
              <SummaryRow label="Pace" onEdit={() => setStep(3)}>
                {minutesLabel(minutes)} a day, {days.size} day{days.size === 1 ? "" : "s"} a week <span className="text-text-3">(about {minutesLabel(minutes * days.size)} a week)</span>
              </SummaryRow>
            </dl>
            <fieldset className="mt-5">
              <legend className="text-sm font-medium">Remind me about</legend>
              <p className="mt-0.5 text-xs text-text-3">Delivery channels (push, email, Discord and others) are set up under Notifications once they&apos;re available on this server.</p>
              <div className="mt-2 flex flex-col gap-1.5 text-sm">
                <label className="flex items-center gap-2">
                  <Checkbox name="notifyDailyReminder" defaultChecked /> Daily study reminder
                </label>
                <label className="flex items-center gap-2">
                  <Checkbox name="notifyWeeklySummary" defaultChecked /> Weekly progress summary
                </label>
                <label className="flex items-center gap-2">
                  <Checkbox name="notifyExamCountdown" defaultChecked /> Exam countdown
                </label>
              </div>
            </fieldset>
          </div>

          {localError ? (
            <p role="alert" className="mt-3 text-sm text-danger">
              {localError}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t px-5 py-4 md:px-7">
        {step > 0 ? (
          <Button type="button" variant="secondary" size="lg" onClick={back}>
            <ArrowLeft aria-hidden /> Back
          </Button>
        ) : (
          <span />
        )}
        {step < STEPS.length - 1 ? (
          <Button type="button" variant="primary" size="lg" className="min-w-32" onClick={next}>
            Next <ArrowRight aria-hidden />
          </Button>
        ) : (
          <SubmitButton variant="primary" size="lg" className="min-w-32" pendingText="Saving…">
            <Check aria-hidden /> Start studying
          </SubmitButton>
        )}
      </div>
    </ActionForm>
  );
}

function SummaryRow({ label, onEdit, children }: { label: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 px-4 py-2.5">
      <dt className="eyebrow w-28 shrink-0 leading-5">{label}</dt>
      <dd className="min-w-0 flex-1">{children}</dd>
      <button type="button" onClick={onEdit} className="shrink-0 text-xs text-accent hover:underline">
        Edit<span className="sr-only"> {label.toLowerCase()}</span>
      </button>
    </div>
  );
}

const chip =
  "inline-flex min-h-11 items-center rounded-full border bg-surface-2 px-4 text-sm text-text-2 transition-colors hover:border-border-strong peer-checked:border-brand peer-checked:bg-brand peer-checked:font-medium peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--focus)]";

/** Tap to select; "None yet" clears the others and vice versa. Typing is only for certifications not listed. */
function PriorCertifications({
  none,
  setNone,
  selected,
  setSelected,
  other,
  setOther,
  error,
}: {
  none: boolean;
  setNone: (v: boolean) => void;
  selected: Set<string>;
  setSelected: (fn: (cur: Set<string>) => Set<string>) => void;
  other: string;
  setOther: (v: string) => void;
  error?: string | undefined;
}) {
  const [showOther, setShowOther] = useState(false);
  const toggle = (id: string) => {
    setNone(false);
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  return (
    <fieldset aria-describedby={error ? "prior-error" : undefined}>
      <legend className="sr-only">Certifications you already hold</legend>
      <label className="cursor-pointer">
        <input
          type="checkbox"
          name="priorNone"
          checked={none}
          onChange={(e) => {
            setNone(e.target.checked);
            if (e.target.checked) {
              setSelected(() => new Set());
              setOther("");
              setShowOther(false);
            }
          }}
          className="peer sr-only"
        />
        <span className={chip}>None yet</span>
      </label>
      {COMMON_CERTIFICATION_GROUPS.map((g) => (
        <div key={g.vendor} className="mt-4">
          <p className="eyebrow mb-1.5 flex items-center gap-1.5">
            <VendorBadge vendor={g.vendor} />
            {g.vendor}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {g.items.map((c) => (
              <label key={c.id} className="cursor-pointer">
                <input type="checkbox" name="priorCertifications" value={c.id} checked={selected.has(c.id)} onChange={() => toggle(c.id)} className="peer sr-only" />
                <span className={chip}>{c.name}</span>
              </label>
            ))}
          </div>
        </div>
      ))}
      <div className="mt-4">
        {showOther ? (
          <Field label="Other certifications" htmlFor="priorOther" hint="Comma separated.">
            <Input
              id="priorOther"
              name="priorOther"
              autoFocus
              value={other}
              onChange={(e) => {
                setOther(e.target.value);
                if (e.target.value) setNone(false);
              }}
            />
          </Field>
        ) : (
          <button
            type="button"
            onClick={() => {
              setShowOther(true);
              setNone(false);
            }}
            className="text-sm text-accent hover:underline"
          >
            Not listed? Add another
          </button>
        )}
      </div>
      {error ? (
        <p id="prior-error" role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
