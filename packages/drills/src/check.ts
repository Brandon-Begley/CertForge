import { toInt } from "./ipv4";
import { canonicalIpv6, parseIpv6 } from "./ipv6";
import type { Problem, Response, TextMatch } from "./types";

export interface CheckResult {
  correct: boolean;
  /** Extra feedback, e.g. "same address, but not the shortest form". */
  note?: string;
}

const clean = (s: string) => s.trim().replace(/\s+/g, " ");

function checkText(m: TextMatch, raw: string): CheckResult {
  const v = clean(raw);
  if (!v) return { correct: false };
  switch (m.type) {
    case "ipv4":
      return { correct: toInt(v) !== null && toInt(v) === toInt(m.value) };
    case "int": {
      const n = v.replace(/[,\s]/g, "");
      return { correct: /^\d+$/.test(n) && Number(n) === m.value };
    }
    case "prefix": {
      const n = v.replace(/^\//, "").trim();
      return { correct: /^\d{1,2}$/.test(n) && Number(n) === m.value };
    }
    case "binary": {
      const n = v.replace(/\s/g, "").replace(/^0b/i, "");
      return { correct: /^[01]{1,8}$/.test(n) && parseInt(n, 2) === m.value };
    }
    case "hex": {
      const n = v.replace(/\s/g, "").replace(/^0x/i, "").replace(/h$/i, "");
      return { correct: /^[0-9a-f]{1,4}$/i.test(n) && parseInt(n, 16) === m.value };
    }
    case "ipv6-canonical": {
      const g = parseIpv6(v);
      if (!g) return { correct: false };
      if (v.toLowerCase() === m.value) return { correct: true };
      return canonicalIpv6(g) === m.value
        ? { correct: false, note: "That is the same address, but not the shortest form." }
        : { correct: false };
    }
    case "ipv6-full": {
      const lower = v.toLowerCase();
      if (lower === m.value) return { correct: true };
      const g = parseIpv6(lower);
      return g && canonicalIpv6(g) === canonicalIpv6(parseIpv6(m.value)!)
        ? { correct: false, note: "Same address, but write all eight groups with four digits each and no ::." }
        : { correct: false };
    }
    case "text":
      return { correct: m.accepted.some((a) => clean(a).toLowerCase() === v.toLowerCase()) };
  }
}

export function checkAnswer(problem: Problem, response: Response): CheckResult {
  switch (problem.kind) {
    case "text":
      return response.kind === "text" ? checkText(problem.match, response.value) : { correct: false };
    case "choice":
      return { correct: response.kind === "choice" && response.index === problem.answerIndex };
    case "order":
      return {
        correct: response.kind === "order" && response.items.length === problem.answer.length && response.items.every((x, i) => x === problem.answer[i]),
      };
    case "assign": {
      if (response.kind !== "assign") return { correct: false };
      const wrong = wrongSlots(problem, response.placements);
      const right = problem.slots.length - wrong.length;
      return wrong.length === 0 ? { correct: true } : { correct: false, note: `${right} of ${problem.slots.length} placed correctly.` };
    }
  }
}

/** Slot ids whose placement is missing, not accepted, or (when items can't repeat) used twice. */
export function wrongSlots(problem: Extract<Problem, { kind: "assign" }>, placements: Record<string, string | null>): string[] {
  const used = new Map<string, number>();
  for (const s of problem.slots) {
    const v = placements[s.id];
    if (v) used.set(v, (used.get(v) ?? 0) + 1);
  }
  return problem.slots
    .filter((s) => {
      const v = placements[s.id];
      if (!v || !(problem.accepted[s.id] ?? []).includes(v)) return true;
      return !problem.reusable && (used.get(v) ?? 0) > 1;
    })
    .map((s) => s.id);
}
