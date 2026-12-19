import { describe, expect, it } from "vitest";
import { checkAnswer } from "./check";
import { generateRound } from "./registry";
import { seededRng } from "./rng";
import { CLI_SCENARIOS, cliProblem, firewallProblem } from "./troubleshoot";

describe("read the output", () => {
  it("every scenario has one right answer, four distinct choices and an exhibit", () => {
    for (const s of CLI_SCENARIOS) {
      for (let seed = 1; seed <= 200; seed++) {
        const p = cliProblem(seededRng(seed), [s], "p1");
        expect(p.kind).toBe("choice");
        if (p.kind !== "choice") continue;
        expect(p.exhibit?.length).toBeGreaterThan(20);
        expect(new Set(p.choices).size).toBe(4);
        expect(p.answerIndex).toBeGreaterThanOrEqual(0);
        expect(checkAnswer(p, { kind: "choice", index: p.answerIndex }).correct).toBe(true);
      }
    }
  });

  it("the exhibit carries the clue for its diagnosis", () => {
    const apipa = cliProblem(seededRng(3), ["apipa"], "p");
    expect(apipa.exhibit).toMatch(/169\.254\.\d+\.\d+/);
    const off = cliProblem(seededRng(4), ["gateway-off-subnet"], "p");
    const ip = /IPv4 Address[ .]*: ([\d.]+)/.exec(off.exhibit!)![1]!;
    const gw = /Default Gateway[ .]*: ([\d.]+)/.exec(off.exhibit!)![1]!;
    expect(ip.split(".").slice(0, 3).join(".")).not.toBe(gw.split(".").slice(0, 3).join("."));
  });

  it("tracert: the answer is the last hop that replied", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const p = cliProblem(seededRng(seed), ["tracert"], "p");
      if (p.kind !== "choice") throw new Error("choice expected");
      const replied = p.exhibit!.split("\n").filter((l) => /^\s+\d+\s+\d+ ms/.test(l));
      const last = replied.at(-1)!.trim().split(/\s+/).at(-1)!;
      expect(p.choices[p.answerIndex]).toBe(`After ${last} (hop ${replied.length})`);
    }
  });
});

describe("firewall rules", () => {
  const inZone = (ip: string, cidr: string) => cidr === "Any" || ip.split(".").slice(0, 3).join(".") === cidr.split(".").slice(0, 3).join(".");
  it("the keyed rule is the first one that matches, checked independently from the printed table", () => {
    for (let seed = 1; seed <= 500; seed++) {
      const p = firewallProblem(seededRng(seed), "p");
      if (p.kind !== "choice") throw new Error("choice expected");
      const [table, packet] = p.exhibit!.split("\n\n");
      const m = /: ([\d.]+) → ([\d.]+), (\w+) (\d+)/.exec(packet!)!;
      const [, src, dst, proto, port] = m;
      const rows = table!.split("\n").slice(1).map((l) => {
        const cols = l.split(/\s{2,}|\s(?=Allow|Deny)/).map((c) => c.trim()).filter(Boolean);
        const parts = l.trim().split(/\s+/);
        const action = parts[1]!;
        const cells = l.match(/(\d+\.\d+\.\d+\.\d+\/\d+ \(\w+\)|Any)/g)!;
        const svc = l.slice(l.lastIndexOf(")") + 1).trim() || cells[2];
        return { action, srcCell: cells[0]!.split(" ")[0]!, dstCell: cells[1]!.split(" ")[0]!, svc: l.trim().endsWith("Any") && cells.length === 3 ? "Any" : l.trim().split(/\s+/).slice(-2).join(" "), cols };
      });
      const hit = rows.findIndex((r) => inZone(src!, r.srcCell) && inZone(dst!, r.dstCell) && (r.svc === "Any" || r.svc === `${proto} ${port}`));
      expect(hit).toBeGreaterThanOrEqual(0);
      const expected = `Rule ${hit + 1} — ${rows[hit]!.action === "Allow" ? "allowed" : "denied"}`;
      expect(p.choices[p.answerIndex]).toBe(expected);
      expect(new Set(p.choices).size).toBe(p.choices.length);
      expect(p.choices.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("registers both types and generates rounds", () => {
    expect(generateRound("cli-output", {}, 10, seededRng(9))).toHaveLength(10);
    expect(generateRound("firewall-rules", {}, 10, seededRng(9))).toHaveLength(10);
  });
});
