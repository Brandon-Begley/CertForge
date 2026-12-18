"use client";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export interface HeatDay {
  date: string;
  minutes: number;
  answered: number;
  correct: number;
}

const LEVEL_BG = ["var(--heat-0)", "var(--heat-1)", "var(--heat-2)", "var(--heat-3)", "var(--heat-4)"];
const DOW = ["M", "T", "W", "T", "F", "S", "S"];

/** Shade by effort: logged minutes plus answered questions (about a minute each). Only the shade uses this. */
function level(d: HeatDay) {
  const effort = d.minutes + d.answered;
  if (effort === 0) return 0;
  if (effort < 15) return 1;
  if (effort < 30) return 2;
  if (effort < 60) return 3;
  return 4;
}

function describe(d: HeatDay) {
  const date = new Date(`${d.date}T12:00:00Z`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  const parts = [date];
  parts.push(d.minutes > 0 ? `${d.minutes} min studied (logged)` : "No study time logged");
  if (d.answered > 0) parts.push(`${d.answered} question${d.answered === 1 ? "" : "s"} answered, ${Math.round((d.correct / d.answered) * 100)}% right`);
  else parts.push("No questions answered");
  return parts;
}

/** Monday-first weeks; leading days before the first Monday are blank. */
function toWeeks(days: HeatDay[]) {
  if (days.length === 0) return [];
  const first = new Date(`${days[0]!.date}T12:00:00Z`).getUTCDay();
  const pad = (first + 6) % 7;
  const cells: Array<HeatDay | null> = [...Array.from({ length: pad }, () => null), ...days];
  const weeks: Array<Array<HeatDay | null>> = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function ActivityHeatmap({ days, views = ["week", "month"], initial = "month" }: { days: HeatDay[]; views?: Array<"week" | "month" | "half"> ; initial?: "week" | "month" | "half" }) {
  const [view, setView] = useState(initial);
  const [tip, setTip] = useState<HeatDay | null>(null);
  const shown = useMemo(() => days.slice(-(view === "week" ? 7 : view === "month" ? 35 : 182)), [days, view]);
  const weeks = useMemo(() => toWeeks(shown), [shown]);
  const totals = shown.reduce((s, d) => ({ minutes: s.minutes + d.minutes, answered: s.answered + d.answered, active: s.active + (level(d) > 0 ? 1 : 0) }), { minutes: 0, answered: 0, active: 0 });
  const label = { week: "Week", month: "Month", half: "6 months" } as const;

  return (
    <div className="flex flex-col gap-3">
      {views.length > 1 ? (
        <div role="group" aria-label="Time range" className="flex gap-1 self-start rounded-full bg-surface-2 p-1">
          {views.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => {
                setView(v);
                setTip(null);
              }}
              className={cn("min-h-8 rounded-full px-3 text-[13px] transition-colors", view === v ? "bg-brand text-white" : "text-text-2 hover:text-text")}
            >
              {label[v]}
            </button>
          ))}
        </div>
      ) : null}

      {view === "week" ? (
        <div className="grid grid-cols-7 gap-2">
          {shown.map((d) => (
            <Cell key={d.date} day={d} big onTip={setTip} />
          ))}
        </div>
      ) : view === "month" ? (
        <div className="grid grid-cols-7 gap-1.5">
          {DOW.map((d, i) => (
            <span key={i} className="text-center text-[11px] text-text-3" aria-hidden="true">
              {d}
            </span>
          ))}
          {weeks.flatMap((w, wi) => w.map((d, di) => (d ? <Cell key={d.date} day={d} fill onTip={setTip} /> : <span key={`p${wi}-${di}`} />)))}
        </div>
      ) : (
        <div className="flex gap-2">
          <div className="grid grid-rows-7 gap-[3px] pt-px text-[11px] leading-none text-text-3" aria-hidden="true">
            {DOW.map((d, i) => (
              <span key={i} className={cn("flex items-center", view === "half" ? "h-3" : "h-[18px]")}>
                {i % 2 === 0 ? d : ""}
              </span>
            ))}
          </div>
          <div className={cn("grid grid-flow-col grid-rows-7", view === "half" ? "gap-[3px]" : "gap-[3px]")}>
            {weeks.flatMap((w, wi) =>
              w.map((d, di) => (d ? <Cell key={d.date} day={d} small={view === "half"} onTip={setTip} /> : <span key={`p${wi}-${di}`} className={view === "half" ? "size-3" : "size-[18px]"} />)),
            )}
          </div>
        </div>
      )}

      <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 text-[13px] text-text-2" aria-live="polite">
        {tip ? (
          <span className="text-text">{describe(tip).join(" · ")}</span>
        ) : (
          <span>
            {totals.active} active day{totals.active === 1 ? "" : "s"} · {totals.minutes} min logged · {totals.answered} questions
          </span>
        )}
        <span className="flex items-center gap-1 text-[12px] text-text-3" aria-hidden="true">
          Less
          {LEVEL_BG.map((bg) => (
            <span key={bg} className="size-2.5 rounded-[3px]" style={{ background: bg }} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}

function Cell({ day, big, small, fill, onTip }: { day: HeatDay; big?: boolean; small?: boolean; fill?: boolean; onTip: (d: HeatDay | null) => void }) {
  const lv = level(day);
  const text = describe(day).join(". ");
  return (
    <button
      type="button"
      aria-label={text}
      title={text}
      onMouseEnter={() => onTip(day)}
      onMouseLeave={() => onTip(null)}
      onFocus={() => onTip(day)}
      onBlur={() => onTip(null)}
      className={cn(
        "rounded-[4px] outline-offset-1 transition-transform hover:scale-110",
        big ? "flex aspect-square max-h-12 w-full items-end justify-center pb-1 text-[11px] font-medium" : fill ? "aspect-square w-full rounded-[6px]" : small ? "size-3 rounded-[3px]" : "size-[18px]",
      )}
      style={{ background: LEVEL_BG[lv], color: lv >= 3 ? "#fff" : "var(--text-2)" }}
    >
      {big ? new Date(`${day.date}T12:00:00Z`).toLocaleDateString(undefined, { weekday: "narrow", timeZone: "UTC" }) : null}
    </button>
  );
}
