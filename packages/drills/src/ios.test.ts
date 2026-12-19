import { describe, expect, it } from "vitest";
import { checkAnswer } from "./check";
import { IOS_TASKS, iosProblem } from "./ios";
import { generateRound } from "./registry";
import { seededRng } from "./rng";

const ipToInt = (s: string) => s.split(".").reduce((n, o) => n * 256 + Number(o), 0);
const inPrefix = (ip: string, net: string, len: number) => len === 0 || Math.floor(ipToInt(ip) / 2 ** (32 - len)) === Math.floor(ipToInt(net) / 2 ** (32 - len));

function choice(task: (typeof IOS_TASKS)[number], seed: number) {
  const p = iosProblem(seededRng(seed), [task], "p");
  if (p.kind !== "choice") throw new Error("choice expected");
  return p;
}

describe("Cisco command output", () => {
  it("every task gives four distinct choices with one right answer", () => {
    for (const t of IOS_TASKS) {
      for (let seed = 1; seed <= 300; seed++) {
        const p = choice(t, seed);
        expect(new Set(p.choices).size, `${t} ${seed}`).toBe(4);
        expect(p.answerIndex).toBeGreaterThanOrEqual(0);
        expect(checkAnswer(p, { kind: "choice", index: p.answerIndex }).correct).toBe(true);
      }
    }
  });

  it("route lookup: the answer is the longest matching prefix read from the printed table", () => {
    let drops = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const p = choice("route-lookup", seed);
      const dest = /packet for (\d+\.\d+\.\d+\.\d+)/.exec(p.prompt)![1]!;
      const routes = p.exhibit!
        .split("\n")
        .map((l) => /^(\S+)\s+([\d.]+)\/(\d+) (?:\[\d+\/\d+\] via ([\d.]+)|is directly connected, (\S+))/.exec(l))
        .filter((m): m is RegExpExecArray => !!m)
        .map((m) => ({ net: m[2]!, len: Number(m[3]), via: m[4], iface: m[5] }));
      const best = routes.filter((r) => inPrefix(dest, r.net, r.len)).sort((a, b) => b.len - a.len)[0];
      const answer = p.choices[p.answerIndex]!;
      if (!best) {
        drops++;
        expect(answer).toMatch(/dropped/);
        expect(p.exhibit).toContain("Gateway of last resort is not set");
      } else expect(answer.startsWith(`${best.net}/${best.len}`)).toBe(true);
    }
    expect(drops).toBeGreaterThan(5);
  });

  it("route table headings count their subnets and masks correctly", () => {
    for (let seed = 1; seed <= 100; seed++) {
      const lines = choice("route-lookup", seed).exhibit!.split("\n");
      lines.forEach((l, i) => {
        const h = /^\s+([\d.]+)\/(\d+) is (variably )?subnetted, (\d+) subnets(?:, (\d+) masks)?/.exec(l);
        if (!h) return;
        const below: string[] = [];
        for (let j = i + 1; j < lines.length && /^\S+\s{7,}\d/.test(lines[j]!); j++) below.push(lines[j]!);
        expect(below.length).toBe(Number(h[4]));
        const masks = new Set(below.map((b) => /\/(\d+)/.exec(b)![1]));
        if (h[3]) expect(masks.size).toBe(Number(h[5]));
        else expect(masks.size).toBe(1);
      });
    }
  });

  it("administrative distance: the lowest distance wins", () => {
    const AD: Record<string, number> = { eBGP: 20, EIGRP: 90, OSPF: 110, "IS-IS": 115, RIP: 120, "external EIGRP": 170, iBGP: 200 };
    for (let seed = 1; seed <= 300; seed++) {
      const p = choice("admin-distance", seed);
      const offers = p.exhibit!
        .split("\n")
        .slice(1)
        .map((l) => {
          const st = /static\s+: ip route .* (\d+)$/.exec(l);
          if (st) return { label: `the static route configured with AD ${st[1]}`, ad: Number(st[1]) };
          const name = l.split(":")[0]!.trim();
          return { label: name, ad: AD[name]! };
        });
      const best = offers.sort((a, b) => a.ad - b.ad)[0]!;
      expect(p.choices[p.answerIndex]).toBe(best.label);
    }
  });

  it("interface status: the answer's row has the asked status", () => {
    const want: Array<[RegExp, string, string]> = [
      [/shut down by an administrator/, "administratively down", "down"],
      [/physical-layer/, "down", "down"],
      [/Layer 2 problem/, "up", "down"],
    ];
    for (let seed = 1; seed <= 300; seed++) {
      const p = choice("interface-status", seed);
      const [, status, protocol] = want.find(([re]) => re.test(p.prompt))!;
      const rows = p.exhibit!.split("\n").slice(2).map((l) => ({ name: l.slice(0, 23).trim(), status: l.slice(50, 72).trim(), protocol: l.slice(72).trim() }));
      const matching = rows.filter((r) => r.status === status && r.protocol === protocol);
      expect(matching.length).toBe(1);
      expect(p.choices[p.answerIndex]).toBe(matching[0]!.name);
    }
  });

  it("VLAN membership: read from show vlan brief, trunks are not listed", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const p = choice("vlan-port", seed);
      const port = /port (\S+) on SW1/.exec(p.prompt)![1]!;
      let current = "";
      let found: string | null = null;
      for (const l of p.exhibit!.split("\n")) {
        const head = /^(\d+)\s+\S+\s+active/.exec(l);
        if (head) current = head[1]!;
        if (/^\d+ |^ {48}/.test(l) && l.slice(48).split(", ").map((x) => x.trim()).includes(port)) found = current;
      }
      const answer = p.choices[p.answerIndex]!;
      if (found) expect(answer.startsWith(`VLAN ${found} `)).toBe(true);
      else {
        expect(answer).toMatch(/trunk/);
        expect(p.exhibit).toMatch(new RegExp(`^${port}\\s+on\\s+802\\.1q\\s+trunking`, "m"));
      }
    }
  });

  it("is registered as a computed lab type", () => {
    const round = generateRound("ios-output", {}, 10, seededRng(5));
    expect(round).toHaveLength(10);
  });
});
