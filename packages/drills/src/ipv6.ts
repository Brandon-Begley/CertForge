import { int, pick } from "./rng";
import type { Problem, Rng } from "./types";

/** Parse an IPv6 address (no zone, no embedded IPv4) into eight 16-bit groups, or null. */
export function parseIpv6(input: string): number[] | null {
  const s = input.trim().toLowerCase();
  if (!/^[0-9a-f:]+$/.test(s) || s.includes(":::")) return null;
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const part = (x: string) => (x === "" ? [] : x.split(":"));
  const head = part(halves[0]!);
  const tail = halves.length === 2 ? part(halves[1]!) : [];
  if ([...head, ...tail].some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
  const missing = 8 - head.length - tail.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;
  return [...head, ...Array(halves.length === 2 ? missing : 0).fill("0"), ...tail].map((g) => parseInt(g, 16));
}

/** RFC 5952 canonical text: lowercase, no leading zeros, the longest run (2+) of zero groups as "::", first if tied. */
export function canonicalIpv6(groups: number[]): string {
  let best = -1;
  let bestLen = 1;
  for (let i = 0; i < 8; ) {
    if (groups[i] !== 0) {
      i++;
      continue;
    }
    let j = i;
    while (j < 8 && groups[j] === 0) j++;
    if (j - i > bestLen) {
      best = i;
      bestLen = j - i;
    }
    i = j;
  }
  const hex = groups.map((g) => g.toString(16));
  if (best < 0) return hex.join(":");
  return `${hex.slice(0, best).join(":")}::${hex.slice(best + bestLen).join(":")}`;
}

export const fullIpv6 = (groups: number[]) => groups.map((g) => g.toString(16).padStart(4, "0")).join(":");

export const IPV6_TASKS = ["compress", "expand", "type"] as const;
export type Ipv6Task = (typeof IPV6_TASKS)[number];

const TYPES = ["Global unicast", "Link-local", "Unique local", "Multicast", "Loopback"] as const;
const TYPE_RULES =
  "Global unicast starts with 2 or 3 (2000::/3); link-local starts with fe80 (fe80::/10); unique local starts with fc or fd (fc00::/7); multicast starts with ff (ff00::/8); loopback is ::1.";

/** Groups with a realistic mix of zeros, small values and full values. */
function groupsFor(rng: Rng, kind: (typeof TYPES)[number]): number[] {
  const g = (): number => {
    const r = rng();
    return r < 0.35 ? 0 : r < 0.6 ? int(rng, 1, 0xff) : int(rng, 0x100, 0xffff);
  };
  const withZeroRun = (fixed: number[]) => {
    const rest = Array.from({ length: 8 - fixed.length }, g);
    const runStart = int(rng, 0, rest.length - 2);
    const runLen = int(rng, 2, Math.min(4, rest.length - runStart));
    for (let k = runStart; k < runStart + runLen; k++) rest[k] = 0;
    return [...fixed, ...rest];
  };
  switch (kind) {
    case "Global unicast":
      return withZeroRun([int(rng, 0x2001, 0x2a0f), int(rng, 0x10, 0xffff)]);
    case "Link-local":
      return [0xfe80, 0, 0, 0, int(rng, 0x100, 0xffff), int(rng, 0x100, 0xffff), int(rng, 0, 0xffff), int(rng, 0x100, 0xffff)];
    case "Unique local":
      return withZeroRun([int(rng, 0xfd00, 0xfdff), int(rng, 0x100, 0xffff)]);
    case "Multicast":
      return pick(rng, [
        [0xff02, 0, 0, 0, 0, 0, 0, 1],
        [0xff02, 0, 0, 0, 0, 0, 0, 2],
        [0xff02, 0, 0, 0, 0, 0, 1, 2],
        [0xff02, 0, 0, 0, 0, 1, 0xff00 | int(rng, 0, 0xff), int(rng, 0, 0xffff)],
        [0xff05, 0, 0, 0, 0, 0, 1, 3],
      ]);
    case "Loopback":
      return [0, 0, 0, 0, 0, 0, 0, 1];
  }
}

export function ipv6Problem(rng: Rng, tasks: Ipv6Task[], id: string): Problem {
  const task = pick(rng, tasks);
  if (task === "type") {
    const kind = rng() < 0.08 ? "Loopback" : pick(rng, TYPES.filter((t) => t !== "Loopback"));
    const groups = groupsFor(rng, kind);
    return {
      id,
      kind: "choice",
      prompt: `What type of IPv6 address is ${canonicalIpv6(groups)}?`,
      choices: [...TYPES],
      answerIndex: TYPES.indexOf(kind),
      explanation: `It is ${kind.toLowerCase()}. ${TYPE_RULES}`,
    };
  }
  const groups = groupsFor(rng, pick(rng, ["Global unicast", "Global unicast", "Unique local", "Link-local"] as const));
  const full = fullIpv6(groups);
  const short = canonicalIpv6(groups);
  const rules =
    "Drop leading zeros in each group (0db8 → db8), and replace the single longest run of two or more all-zero groups with :: (only once; the first run if two are equally long).";
  if (task === "compress") {
    return {
      id,
      kind: "text",
      prompt: `Write the shortest form of ${full}.`,
      match: { type: "ipv6-canonical", value: short },
      answer: short,
      placeholder: "e.g. 2001:db8::1",
      explanation: `${rules} Result: ${short}.`,
    };
  }
  return {
    id,
    kind: "text",
    prompt: `Write ${short} in full: eight groups of four hex digits.`,
    match: { type: "ipv6-full", value: full },
    answer: full,
    placeholder: "e.g. 2001:0db8:0000:…",
    explanation: `The :: stands for as many all-zero groups as needed to make eight groups, and each group is padded to four digits. Result: ${full}.`,
  };
}
