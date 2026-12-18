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
