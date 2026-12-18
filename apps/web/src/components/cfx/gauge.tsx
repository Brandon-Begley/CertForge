/**
 * Semicircular gauge made of small bars around an arc. Filled bars blend from royal blue to violet;
 * the rest stay charcoal. `value` is 0–1, or null when there is nothing to show yet.
 */
const FROM = [0x21, 0x66, 0xf5];
const TO = [0x8b, 0x5c, 0xf6];
const EMPTY = "#33343f";

function blend(t: number) {
  const c = FROM.map((f, i) => Math.round(f + (TO[i]! - f) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

export function SegmentedGauge({
  value,
  label,
  caption,
  emptyText = "—",
  size = 220,
  segments = 26,
}: {
  value: number | null;
  /** What the number means, shown under it (e.g. "Exam readiness"). */
  label: string;
  /** Optional second line, e.g. how the number was worked out. */
  caption?: string;
  emptyText?: string;
  size?: number;
  segments?: number;
}) {
  const w = 220;
  const h = 128;
  const cx = w / 2;
  const cy = 112;
  const r = 92;
  const filled = value === null ? 0 : Math.round(Math.min(1, Math.max(0, value)) * segments);
  const pct = value === null ? null : Math.round(value * 100);
  const aria = pct === null ? `${label}: ${emptyText}` : `${label}: ${pct} percent`;
  return (
    <figure className="m-0 flex flex-col items-center" style={{ width: "100%", maxWidth: size }}>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label={aria}>
        {Array.from({ length: segments }, (_, i) => {
          const theta = Math.PI - ((i + 0.5) / segments) * Math.PI;
          const x = cx + r * Math.cos(theta);
          const y = cy - r * Math.sin(theta);
          const rot = 90 - (theta * 180) / Math.PI;
          const on = i < filled;
          return (
            <rect
              key={i}
              className="cfx-seg"
              style={{ animationDelay: `${i * 18}ms` }}
              x={x - 3.5}
              y={y - 11}
              width={7}
              height={22}
              rx={3.5}
              transform={`rotate(${rot} ${x} ${y})`}
              fill={on ? blend(filled > 1 ? i / (filled - 1) : 0) : EMPTY}
            />
          );
        })}
        <text x={cx} y={cy - 18} textAnchor="middle" fill="var(--text)" fontSize="38" fontWeight="600" style={{ fontVariantNumeric: "tabular-nums" }}>
          {pct === null ? emptyText : `${pct}%`}
        </text>
      </svg>
      <figcaption className="-mt-1 flex flex-col items-center text-center">
        <span className="text-[14px] font-medium text-text">{label}</span>
        {caption ? <span className="mt-0.5 text-[13px] text-text-2">{caption}</span> : null}
      </figcaption>
    </figure>
  );
}

/** Thin horizontal bar used for completion. */
export function ProgressLine({ value, label, tone = "brand" }: { value: number; label: string; tone?: "brand" | "light" }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={tone === "light" ? "h-1.5 w-full overflow-hidden rounded-full bg-white/25" : "h-1.5 w-full overflow-hidden rounded-full bg-surface-3"}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{ width: `${pct}%`, background: tone === "light" ? "#fff" : "linear-gradient(90deg, var(--brand), #8b5cf6)" }}
      />
    </div>
  );
}
