"use client";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const AXIS = { stroke: "transparent", tick: { fill: "#a4a5b0", fontSize: 12 } };
const GRID = "#2b2c35";

function short(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function Tip({ active, payload, render }: { active?: boolean; payload?: Array<{ payload: Record<string, number | string> }>; render: (p: Record<string, number | string>) => string[] }) {
  if (!active || !payload?.[0]) return null;
  const lines = render(payload[0].payload);
  return (
    <div className="rounded-xl border border-border bg-surface-2 px-3 py-2 text-[13px] shadow-lg">
      <p className="font-medium text-text">{lines[0]}</p>
      {lines.slice(1).map((l) => (
        <p key={l} className="text-text-2">
          {l}
        </p>
      ))}
    </div>
  );
}

/** Share of practice answers right on each day that had answers. One series: no legend. */
export function AccuracyChart({ days }: { days: Array<{ date: string; answered: number; correct: number }> }) {
  const data = days.filter((d) => d.answered > 0).map((d) => ({ date: d.date, label: short(d.date), accuracy: Math.round((d.correct / d.answered) * 100), answered: d.answered }));
  if (data.length < 2) return <p className="py-10 text-center text-[14px] text-text-2">Practise on at least two different days to see a trend.</p>;
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" {...AXIS} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
          <YAxis domain={[0, 100]} ticks={[0, 50, 100]} unit="%" {...AXIS} tickLine={false} />
          <Tooltip cursor={{ stroke: "#4a4b57" }} content={<Tip render={(p) => [String(p.label), `${p.accuracy}% right`, `${p.answered} answered`]} />} />
          <Line type="monotone" dataKey="accuracy" stroke="#3478ff" strokeWidth={2} dot={{ r: 4, fill: "#3478ff", stroke: "#19191f", strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Logged study minutes per week (Monday start). */
export function WeeklyMinutesChart({ weeks }: { weeks: Array<{ start: string; minutes: number }> }) {
  if (weeks.every((w) => w.minutes === 0)) return <p className="py-10 text-center text-[14px] text-text-2">No study time logged in the last 12 weeks.</p>;
  const data = weeks.map((w) => ({ ...w, label: short(w.start) }));
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }} barCategoryGap={6}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" {...AXIS} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
          <YAxis {...AXIS} tickLine={false} allowDecimals={false} />
          <Tooltip cursor={{ fill: "#ffffff08" }} content={<Tip render={(p) => [`Week of ${p.label}`, `${p.minutes} min logged`]} />} />
          <Bar dataKey="minutes" fill="#713ae8" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Readiness over time, replayed from the evidence that existed each day. Two series on one 0–100% scale:
 * the readiness estimate (only once there is enough evidence) and practice mastery (earlier). Legend above.
 */
export function ReadinessTrendChart({ points }: { points: Array<{ date: string; score: number | null; mastery: number | null; questions: number }> }) {
  const data = points.map((p) => ({ ...p, label: short(p.date), masteryPct: p.mastery === null ? null : Math.round(p.mastery * 100) }));
  if (data.filter((d) => d.masteryPct !== null).length < 2)
    return (
      <p className="py-10 text-center text-[14px] text-text-2">
        {data.some((d) => d.questions > 0)
          ? "The trend starts once an objective has enough answers to be assessed, on at least two different days. Practise a few objectives in depth."
          : "Answer practice questions on at least two days to see a trend."}
      </p>
    );
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-wrap gap-4 text-[13px] text-text-2" aria-label="Legend">
        <li className="flex items-center gap-2">
          <span className="h-0.5 w-5 rounded bg-[#3478ff]" aria-hidden="true" /> Readiness estimate
          {data.every((d) => d.score === null) ? <span className="text-text-3">(appears once there&apos;s enough evidence)</span> : null}
        </li>
        <li className="flex items-center gap-2">
          <span className="w-5 border-t-2 border-dashed border-[#c88a1e]" aria-hidden="true" /> Practice mastery
        </li>
      </ul>
      <div className="h-56 w-full">
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="label" {...AXIS} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
            <YAxis domain={[0, 100]} ticks={[0, 50, 100]} unit="%" {...AXIS} tickLine={false} />
            <Tooltip
              cursor={{ stroke: "#4a4b57" }}
              content={
                <Tip
                  render={(p) => [
                    String(p.label),
                    p.score === null ? "Readiness: not enough evidence yet" : `Readiness ${p.score}%`,
                    p.masteryPct === null ? "Mastery: not assessed yet" : `Mastery ${p.masteryPct}%`,
                    `${p.questions} different questions answered`,
                  ]}
                />
              }
            />
            <Line type="monotone" dataKey="masteryPct" name="Practice mastery" stroke="#c88a1e" strokeWidth={2} strokeDasharray="6 4" dot={false} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="score" name="Readiness estimate" stroke="#3478ff" strokeWidth={2} dot={false} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
