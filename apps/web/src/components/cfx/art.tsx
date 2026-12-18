/* Original artwork for the prototype, drawn here as SVG (AGPL with the rest of the code). Decorative only. */

/** A small network: a router feeding two switches and their hosts, with a cloud uplink. */
export function NetworkArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 200" className={className} aria-hidden="true" fill="none">
      {/* links */}
      <g stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round">
        <path d="M130 52 V78" strokeDasharray="3 5" />
        <path d="M130 104 L70 132 M130 104 L190 132" />
        <path d="M70 150 L34 178 M70 150 L70 180 M70 150 L106 178" />
        <path d="M190 150 L154 178 M190 150 L190 180 M190 150 L226 178" />
      </g>
      {/* cloud uplink */}
      <path d="M108 44 a14 14 0 0 1 8-26 a18 18 0 0 1 32 2 a12 12 0 0 1 6 24 z" fill="#ffffff" fillOpacity="0.18" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.5" />
      {/* router */}
      <rect x="100" y="78" width="60" height="28" rx="8" fill="#eef3ff" />
      <circle cx="114" cy="92" r="3" fill="#2166f5" />
      <circle cx="124" cy="92" r="3" fill="#713ae8" />
      <path d="M136 88 h16 M136 96 h12" stroke="#103b97" strokeWidth="2" strokeLinecap="round" />
      {/* switches */}
      {[70, 190].map((x) => (
        <g key={x}>
          <rect x={x - 26} y="130" width="52" height="20" rx="6" fill="#eef3ff" />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={x - 19 + i * 8} y="137" width="5" height="6" rx="1" fill="#2166f5" fillOpacity={i < 3 ? 1 : 0.35} />
          ))}
        </g>
      ))}
      {/* hosts */}
      {[34, 70, 106, 154, 190, 226].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy="182" r="9" fill="#ffffff" fillOpacity={i % 2 ? 0.75 : 0.95} />
          <circle cx={x} cy="182" r="3.5" fill={i % 3 === 0 ? "#713ae8" : "#2166f5"} />
        </g>
      ))}
    </svg>
  );
}

/** A ribbon badge for finished practice sets. */
export function BadgeArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" fill="none">
      <path d="M42 70 L30 112 L48 102 L58 116 L64 78 Z" fill="#9db8ff" />
      <path d="M78 70 L90 112 L72 102 L62 116 L56 78 Z" fill="#b9a2ff" />
      <circle cx="60" cy="50" r="38" fill="#ffffff" />
      <circle cx="60" cy="50" r="30" fill="#2166f5" />
      <path d="M46 51 L56 61 L76 40" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A compass for "here is where to focus" results. */
export function CompassArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" fill="none">
      <circle cx="60" cy="60" r="46" fill="#202129" stroke="#4a4b57" strokeWidth="3" />
      <circle cx="60" cy="60" r="36" stroke="#2b2c35" strokeWidth="2" strokeDasharray="2 6" />
      <path d="M60 24 L70 60 L60 96 L50 60 Z" fill="#2b2c35" />
      <path d="M60 24 L70 60 L50 60 Z" fill="#f5b942" />
      <circle cx="60" cy="60" r="6" fill="#f5f5f7" />
    </svg>
  );
}

/** The CertForge mark: a rounded badge with a forged check. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={className} style={{ display: "inline-flex", borderRadius: "28%", background: "linear-gradient(135deg, #3478ff, #713ae8)" }} aria-hidden="true">
      <svg viewBox="0 0 32 32" width="100%" height="100%">
        <path d="M9 16.5 L14 21.5 L23.5 11" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    </span>
  );
}

/** Each domain gets its own gradient so cards are not identical rectangles. */
export const DOMAIN_TONES = [
  ["#2166f5", "#103b97"],
  ["#713ae8", "#3b1d8f"],
  ["#0e8fa8", "#0b4a63"],
  ["#4f46e5", "#24206e"],
  ["#9d2bb5", "#4a1257"],
] as const;

export function DomainThumb({ index, code, className }: { index: number; code: string; className?: string }) {
  const [a, b] = DOMAIN_TONES[index % DOMAIN_TONES.length]!;
  return (
    <div className={className} style={{ background: `linear-gradient(135deg, ${a}, ${b})` }} aria-hidden="true">
      <svg viewBox="0 0 120 72" className="size-full" fill="none">
        <circle cx="96" cy="16" r="30" fill="#fff" fillOpacity="0.08" />
        <circle cx="104" cy="60" r="18" fill="#fff" fillOpacity="0.06" />
        <path d="M14 52 L34 36 L52 44 L74 22" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {[
          [14, 52],
          [34, 36],
          [52, 44],
          [74, 22],
        ].map(([x, y]) => (
          <circle key={`${x}`} cx={x} cy={y} r="3.5" fill="#fff" />
        ))}
        <text x="12" y="22" fill="#fff" fontSize="15" fontWeight="700" fontFamily="inherit">
          {code}
        </text>
      </svg>
    </div>
  );
}
