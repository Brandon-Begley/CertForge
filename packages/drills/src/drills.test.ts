import { describe, expect, it } from "vitest";
import { checkAnswer } from "./check";
import { broadcastOf, maskOf, networkOf, prefixOfMask, toDotted, toInt, usableHosts } from "./ipv4";
import { canonicalIpv6, fullIpv6, parseIpv6 } from "./ipv6";
import { generateRound, LAB_TYPES, parseLabParams, type LabTypeName } from "./registry";
import { seededRng } from "./rng";
import type { Problem, Response } from "./types";

const ip = (s: string) => toInt(s)!;

/** The response that should be marked correct for a problem. */
function rightAnswer(p: Problem): Response {
  if (p.kind === "choice") return { kind: "choice", index: p.answerIndex };
  if (p.kind === "order") return { kind: "order", items: p.answer };
  if (p.kind === "assign") {
    const used = new Set<string>();
    const placements: Record<string, string | null> = {};
    for (const s of p.slots) {
      const pickId = p.accepted[s.id]!.find((x) => p.reusable || !used.has(x))!;
      used.add(pickId);
      placements[s.id] = pickId;
    }
    return { kind: "assign", placements };
  }
  return { kind: "text", value: p.answer };
}

describe("IPv4 arithmetic", () => {
  it("computes network, broadcast, masks and host counts", () => {
    expect(toDotted(networkOf(ip("192.168.10.77"), 26))).toBe("192.168.10.64");
    expect(toDotted(broadcastOf(ip("192.168.10.77"), 26))).toBe("192.168.10.127");
    expect(toDotted(networkOf(ip("172.20.135.9"), 20))).toBe("172.20.128.0");
    expect(toDotted(broadcastOf(ip("172.20.135.9"), 20))).toBe("172.20.143.255");
    expect(toDotted(maskOf(20))).toBe("255.255.240.0");
    expect(toDotted(maskOf(30))).toBe("255.255.255.252");
    expect(prefixOfMask(ip("255.255.255.224"))).toBe(27);
    expect(prefixOfMask(ip("255.0.255.0"))).toBeNull();
    expect(usableHosts(24)).toBe(254);
    expect(usableHosts(30)).toBe(2);
  });

  it("parses only valid dotted quads", () => {
    expect(toInt("10.0.0.1")).toBe(167772161);
    expect(toInt("256.1.1.1")).toBeNull();
    expect(toInt("1.2.3")).toBeNull();
  });
});

describe("IPv6 text forms", () => {
  it("writes the canonical short form (RFC 5952)", () => {
    expect(canonicalIpv6(parseIpv6("2001:0db8:0000:0000:0000:ff00:0042:8329")!)).toBe("2001:db8::ff00:42:8329");
    expect(canonicalIpv6(parseIpv6("2001:db8:0:0:1:0:0:1")!)).toBe("2001:db8::1:0:0:1");
    expect(canonicalIpv6(parseIpv6("2001:db8:0:1:1:1:1:1")!)).toBe("2001:db8:0:1:1:1:1:1");
    expect(canonicalIpv6(parseIpv6("0:0:0:0:0:0:0:1")!)).toBe("::1");
    expect(canonicalIpv6(parseIpv6("fe80::")!)).toBe("fe80::");
  });
  it("expands and rejects malformed input", () => {
    expect(fullIpv6(parseIpv6("2001:db8::1")!)).toBe("2001:0db8:0000:0000:0000:0000:0000:0001");
    expect(parseIpv6("1::2::3")).toBeNull();
    expect(parseIpv6("1:2:3:4:5:6:7")).toBeNull();
    expect(parseIpv6("1:2:3:4:5:6:7:8:9")).toBeNull();
    expect(parseIpv6("12345::")).toBeNull();
  });
});

describe("generated drills", () => {
  const computed = (Object.keys(LAB_TYPES) as LabTypeName[]).filter((t) => LAB_TYPES[t].computed);

  it.each(computed)("%s: every problem accepts its own answer and rejects a wrong one", (type) => {
    const rng = seededRng(42);
    const problems = generateRound(type, {}, 1000, rng);
    expect(problems.length).toBeGreaterThan(200);
    for (const p of problems) {
      expect(checkAnswer(p, rightAnswer(p)).correct, p.prompt).toBe(true);
      if (p.kind === "choice") expect(checkAnswer(p, { kind: "choice", index: (p.answerIndex + 1) % p.choices.length }).correct).toBe(false);
      if (p.kind === "text") expect(checkAnswer(p, { kind: "text", value: "999.1.1.1" }).correct).toBe(false);
      expect(p.explanation.length).toBeGreaterThan(20);
    }
  });

  it("subnetting answers agree with independent arithmetic", () => {
    const rng = seededRng(7);
    for (const p of generateRound("subnetting", { minPrefix: 16, maxPrefix: 30 }, 600, rng)) {
      const m = /^Are (\S+)\/(\d+) and (\S+)\/\d+ on the same subnet\?$/.exec(p.prompt);
      if (m && p.kind === "choice") {
        const same = networkOf(ip(m[1]!), Number(m[2])) === networkOf(ip(m[3]!), Number(m[2]));
        expect(p.answerIndex).toBe(same ? 0 : 1);
      }
      const h = /at least (\d+) hosts/.exec(p.prompt);
      if (h && p.kind === "text" && p.match.type === "prefix") {
        const need = Number(h[1]);
        expect(usableHosts(p.match.value)).toBeGreaterThanOrEqual(need);
        if (p.match.value < 30) expect(usableHosts(p.match.value + 1)).toBeLessThan(need);
      }
    }
  });

  it("accepts reasonable spellings and explains a near miss", () => {
    const [p] = generateRound("ipv6", { tasks: ["compress"] }, 1, seededRng(3));
    if (p!.kind !== "text") throw new Error("expected text");
    const expanded = fullIpv6(parseIpv6(p!.answer)!);
    const r = checkAnswer(p!, { kind: "text", value: expanded });
    expect(r.correct).toBe(false);
    expect(r.note).toMatch(/not the shortest/);
    expect(checkAnswer(p!, { kind: "text", value: ` ${p!.answer.toUpperCase()} ` }).correct).toBe(true);
    const [b] = generateRound("number-conversion", { kinds: ["dec-to-bin"] }, 1, seededRng(5));
    if (b!.kind !== "text") throw new Error("expected text");
    expect(checkAnswer(b!, { kind: "text", value: b!.answer.replace(/^0+/, "") }).correct).toBe(true);
  });
});

describe("data drills", () => {
  const ports = {
    question: "Which port does {prompt} use?",
    reverseQuestion: "Which protocol uses {answer}?",
    items: [
      { prompt: "SSH", answer: "TCP 22" },
      { prompt: "SFTP", answer: "TCP 22" },
      { prompt: "Telnet", answer: "TCP 23" },
      { prompt: "SMTP", answer: "TCP 25" },
      { prompt: "DNS", answer: "UDP/TCP 53" },
      { prompt: "HTTPS", answer: "TCP 443" },
    ],
  };

  it("never offers a second correct answer", () => {
    expect(parseLabParams("recall", ports).ok).toBe(true);
    for (let s = 0; s < 200; s++) {
      for (const p of generateRound("recall", ports, 6, seededRng(s))) {
        if (p.kind !== "choice") throw new Error("expected choice");
        expect(new Set(p.choices).size).toBe(p.choices.length);
        const right = p.choices[p.answerIndex]!;
        if (p.prompt.startsWith("Which protocol uses")) {
          const port = p.prompt.slice("Which protocol uses ".length, -1);
          const valid = ports.items.filter((i) => i.answer === port).map((i) => i.prompt);
          expect(valid).toContain(right);
          expect(p.choices.filter((c) => valid.includes(c))).toHaveLength(1);
        } else {
          const proto = p.prompt.slice("Which port does ".length, -" use?".length);
          expect(ports.items.find((i) => i.prompt === proto)!.answer).toBe(right);
        }
      }
    }
  });

  it("checks sequences in order", () => {
    const params = { sequences: [{ question: "Order these", steps: ["one", "two", "three", "four"] }] };
    const [p] = generateRound("sequence", params, 5, seededRng(1));
    if (p!.kind !== "order") throw new Error("expected order");
    expect(p!.items).not.toEqual(p!.answer);
    expect(checkAnswer(p!, { kind: "order", items: ["one", "two", "three", "four"] }).correct).toBe(true);
    expect(checkAnswer(p!, { kind: "order", items: ["two", "one", "three", "four"] }).correct).toBe(false);
  });

  it("rejects bad params with a readable error", () => {
    expect(parseLabParams("teleport", {})).toEqual({ ok: false, error: expect.stringContaining("Unknown lab type") });
    const r = parseLabParams("recall", { question: "no placeholder", items: ports.items });
    expect(r.ok).toBe(false);
    expect(parseLabParams("subnetting", { minPrefix: 30, maxPrefix: 20 }).ok).toBe(false);
    expect(parseLabParams("subnetting", {}).ok).toBe(true);
  });
});
