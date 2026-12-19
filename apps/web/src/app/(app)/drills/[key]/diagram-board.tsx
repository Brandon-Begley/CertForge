"use client";
import type { Problem } from "@certforge/drills";
import { Check, Monitor, Network, Router, Server, Shield, Cloud, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

type Assign = Extract<Problem, { kind: "assign" }>;

const ICON = { router: Router, switch: Network, pc: Monitor, server: Server, firewall: Shield, cloud: Cloud } as const;
/** Vertical centre of each tier, in % of the board height. */
const TIER_Y = [13, 40, 76];

/**
 * A network diagram with places to fill. Drag a tray item onto a place, or tap an item and then a place
 * (works with touch, mouse and keyboard). Tapping a filled place empties it.
 */
export function DiagramBoard({
  problem,
  placements,
  onChange,
  locked,
  wrong,
}: {
  problem: Assign;
  placements: Record<string, string | null>;
  onChange: (next: Record<string, string | null>) => void;
  locked: boolean;
  wrong: string[];
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const label = new Map(problem.items.map((i) => [i.id, i.label]));
  const placed = new Set(Object.values(placements).filter(Boolean) as string[]);
  const tray = problem.items.filter((i) => problem.reusable || !placed.has(i.id));

  const place = (slotId: string, itemId: string | null) => {
    if (locked) return;
    const next = { ...placements, [slotId]: itemId };
    // An item that can't repeat leaves any other place it was in.
    if (itemId && !problem.reusable) for (const [k, v] of Object.entries(next)) if (k !== slotId && v === itemId) next[k] = null;
    onChange(next);
    setSelected(null);
  };

  // Lay out each tier's nodes evenly across the board.
  const byTier = new Map<number, string[]>();
  for (const n of problem.diagram.nodes) byTier.set(n.tier, [...(byTier.get(n.tier) ?? []), n.id]);
  const pos = new Map<string, { x: number; y: number }>();
  for (const [tier, ids] of byTier) ids.forEach((id, i) => pos.set(id, { x: ((i + 0.5) / ids.length) * 100, y: TIER_Y[tier] ?? 80 }));
  const slotsByNode = new Map<string, Assign["slots"]>();
  for (const s of problem.slots) slotsByNode.set(s.nodeId, [...(slotsByNode.get(s.nodeId) ?? []), s]);

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-xl border border-border bg-[#0b0d12]">
        <div className="relative h-[440px] min-w-[620px]" role="group" aria-label="Network diagram">
          <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {problem.diagram.links.map(([a, b]) => {
              const p = pos.get(a)!;
              const q = pos.get(b)!;
              return <line key={`${a}-${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#3a4456" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />;
            })}
          </svg>
          {problem.diagram.nodes.map((n) => {
            const p = pos.get(n.id)!;
            const Icon = ICON[n.kind];
            const slots = slotsByNode.get(n.id) ?? [];
            return (
              <div key={n.id} className="absolute flex w-[140px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 text-center" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
                <div className="flex w-full flex-col items-center gap-0.5 rounded-xl border border-[#2a3242] bg-[#141924] px-2 py-2">
                  <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[#e7ecf5]">
                    <Icon className="size-4 text-accent" aria-hidden="true" /> {n.label}
                  </span>
                  {n.lines.map((l) => (
                    <span key={l} className="font-mono text-[10.5px] leading-tight whitespace-nowrap text-[#aab4c5]">
                      {l}
                    </span>
                  ))}
                </div>
                {slots.map((s) => {
                  const v = placements[s.id] ?? null;
                  const isWrong = locked && wrong.includes(s.id);
                  const isRight = locked && !wrong.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={locked}
                      onClick={() => (selected ? place(s.id, selected) : v ? place(s.id, null) : undefined)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const id = e.dataTransfer.getData("text/plain");
                        if (id) place(s.id, id);
                      }}
                      aria-label={`${n.label} ${s.label}: ${v ? label.get(v) : "empty"}${selected ? `. Place ${label.get(selected)} here` : v ? ". Tap to clear" : ""}`}
                      className={cn(
                        "flex min-h-9 w-full items-center justify-center gap-1 rounded-lg border border-dashed px-2 font-mono text-[12px] transition-colors",
                        v ? "border-solid border-accent bg-accent-soft text-text" : "border-[#4a5568] text-[#8c96a8]",
                        selected && !locked && "border-brand ring-2 ring-brand/40",
                        isWrong && "border-solid border-danger bg-danger-soft",
                        isRight && "border-solid border-success bg-success-soft",
                      )}
                    >
                      {isRight ? <Check className="size-3.5 text-success" aria-hidden="true" /> : null}
                      {isWrong ? <X className="size-3.5 text-danger" aria-hidden="true" /> : null}
                      {v ? label.get(v) : s.label}
                    </button>
                  );
                })}
                {locked && wrong.some((w) => slots.some((s) => s.id === w)) ? (
                  <span className="font-mono text-[10.5px] text-success">{slots.map((s) => problem.accepted[s.id]!.map((id) => label.get(id)).join(" or ")).join(", ")}</span>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {!locked ? (
        <div className="flex flex-col gap-2">
          <p className="text-[13px] text-text-2">{selected ? `Now tap where ${label.get(selected)} goes.` : "Drag an item onto the diagram, or tap an item and then a place."}</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Items to place">
            {tray.map((i) => (
              <button
                key={i.id}
                type="button"
                draggable
                onDragStart={(e) => e.dataTransfer.setData("text/plain", i.id)}
                onClick={() => setSelected(selected === i.id ? null : i.id)}
                aria-pressed={selected === i.id}
                className={cn(
                  "min-h-10 cursor-grab rounded-full border px-4 font-mono text-[13px] transition-colors active:cursor-grabbing",
                  selected === i.id ? "border-brand bg-brand text-white" : "border-border bg-surface-2 hover:border-accent",
                )}
              >
                {i.label}
              </button>
            ))}
            {tray.length === 0 ? <span className="text-[13px] text-text-3">Everything is placed. Tap a place to take its item back.</span> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
