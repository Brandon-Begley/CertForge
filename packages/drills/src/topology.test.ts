import { describe, expect, it } from "vitest";
import { checkAnswer, wrongSlots } from "./check";
import { toInt } from "./ipv4";
import { seededRng } from "./rng";
import { topologyProblem } from "./topology";
import type { Problem } from "./types";

type Assign = Extract<Problem, { kind: "assign" }>;
const asAssign = (p: Problem): Assign => {
  if (p.kind !== "assign") throw new Error("assign expected");
  return p;
};

/** Subnets read back from R1's printed subinterfaces, independent of the generator. */
function routerSubnets(p: Assign) {
  const r1 = p.diagram.nodes.find((n) => n.id === "r1")!;
  return r1.lines.map((l) => {
    const m = /^G0\/0\.(\d+)\s+([\d.]+)\/(\d+)$/.exec(l)!;
    const prefix = Number(m[3]);
    const gw = toInt(m[2]!)!;
    const size = 2 ** (32 - prefix);
    const network = gw - (gw % size);
    return { vlan: Number(m[1]), gw, network, broadcast: network + size - 1, prefix };
  });
}

describe("network diagram: addresses", () => {
  it("every accepted address is a free host address in that PC's VLAN; no trap is accepted anywhere", () => {
    for (let seed = 1; seed <= 400; seed++) {
      const p = asAssign(topologyProblem(seededRng(seed), ["addresses"], "p"));
      const subnets = routerSubnets(p);
      const usable = (ip: number, vlan: number) => {
        const s = subnets.find((x) => x.vlan === vlan)!;
        return ip > s.network && ip < s.broadcast && ip !== s.gw;
      };
      const label = new Map(p.items.map((i) => [i.id, i.label]));
      for (const slot of p.slots) {
        const pc = p.diagram.nodes.find((n) => n.id === slot.nodeId)!;
        const vlan = Number(/^VLAN (\d+)/.exec(pc.lines[1]!)![1]);
        // Independently: the accepted set is exactly the tray items usable in this VLAN.
        const expected = p.items.filter((i) => usable(toInt(i.label)!, vlan)).map((i) => i.id).sort();
        expect([...p.accepted[slot.id]!].sort()).toEqual(expected);
        expect(expected.length).toBeGreaterThan(0);
        for (const id of p.accepted[slot.id]!) expect(usable(toInt(label.get(id)!)!, vlan)).toBe(true);
      }
      expect(new Set(p.items.map((i) => i.label)).size).toBe(p.items.length);
      expect(checkAnswer(p, { kind: "assign", placements: {} }).correct).toBe(false);
    }
  });

  it("the same address twice is wrong when addresses can't repeat", () => {
    const p = asAssign(topologyProblem(seededRng(5), ["addresses"], "p"));
    const first = p.accepted[p.slots[0]!.id]![0]!;
    const placements = Object.fromEntries(p.slots.map((s) => [s.id, first]));
    expect(wrongSlots(p, placements).length).toBeGreaterThan(0);
    expect(checkAnswer(p, { kind: "assign", placements }).note).toMatch(/of 4 placed correctly/);
  });
});

describe("network diagram: VLANs", () => {
  it("each PC's accepted VLAN is the one whose subnet holds its address", () => {
    for (let seed = 1; seed <= 400; seed++) {
      const p = asAssign(topologyProblem(seededRng(seed), ["vlans"], "p"));
      const subnets = routerSubnets(p);
      const vlanOf = new Map(p.items.map((i) => [i.id, Number(i.label.replace("VLAN ", ""))]));
      for (const slot of p.slots) {
        const pc = p.diagram.nodes.find((n) => n.id === slot.nodeId)!;
        const ip = toInt(pc.lines[1]!.split("/")[0]!)!;
        const owner = subnets.filter((s) => ip >= s.network && ip <= s.broadcast);
        expect(owner).toHaveLength(1);
        expect(p.accepted[slot.id]!.map((id) => vlanOf.get(id))).toEqual([owner[0]!.vlan]);
      }
      expect(p.reusable).toBe(true);
    }
  });
});
