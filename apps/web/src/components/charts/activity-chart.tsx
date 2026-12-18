"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface Point {
  date: string;
  minutes: number;
}

const weekday = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString(undefined, { weekday: "short", timeZone: "UTC" });
const longDate = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });

function TooltipBody({ active, payload }: { active?: boolean; payload?: Array<{ payload: Point }> }) {
  if (!active || !payload?.length) return null;
  const p = payload[0]!.payload;
  return (
    <div className="rounded-md border bg-surface px-2.5 py-1.5 text-xs shadow-sm">
      <p className="text-text-3">{longDate(p.date)}</p>
      <p className="tabular font-medium text-text">{p.minutes} min</p>
    </div>
  );
}

/**
 * Single-series bar chart of study minutes per day: one hue (accent), no legend, recessive grid,
 * hover tooltip per bar, plus a table view for screen readers and keyboard users.
 */
export function ActivityChart({ data, goal }: { data: Point[]; goal: number | null }) {
  const max = Math.max(goal ?? 0, ...data.map((d) => d.minutes), 30);
  return (
    <div>
      <div className="h-40 w-full" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -18 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
            <XAxis dataKey="date" tickFormatter={weekday} tickLine={false} axisLine={false} interval="preserveEnd" minTickGap={8} tick={{ fill: "var(--text-3)", fontSize: 11 }} />
            <YAxis domain={[0, Math.ceil(max / 30) * 30]} tickCount={4} allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--text-3)", fontSize: 11 }} />
            <Tooltip content={<TooltipBody />} cursor={{ fill: "var(--surface-2)" }} isAnimationActive={false} />
            <Bar dataKey="minutes" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-1 text-xs text-text-3">
        <summary className="cursor-pointer select-none hover:text-text">View as table</summary>
        <table className="mt-1 w-full text-left">
          <thead>
            <tr>
              <th className="py-0.5 font-medium">Day</th>
              <th className="py-0.5 text-right font-medium">Minutes</th>
            </tr>
          </thead>
          <tbody className="tabular">
            {data.map((d) => (
              <tr key={d.date}>
                <td className="py-0.5">{longDate(d.date)}</td>
                <td className="py-0.5 text-right">{d.minutes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
