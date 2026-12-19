import { broadcastOf, toDotted } from "./ipv4";
import { int, pick, shuffle } from "./rng";
import type { Diagram, Problem, Rng } from "./types";

/**
 * Network diagram drills (performance-based style). A router-on-a-stick with two or three VLANs, a switch
 * and up to four PCs. Everything is generated, so the right answers are calculated from the addressing.
 *  - addresses: drag a valid IP address onto each PC (traps: network, broadcast, the gateway's own address,
 *    an address just outside the subnet).
 *  - vlans: each PC shows its static address; set its switch port to the right VLAN.
 */
export const TOPOLOGY_TASKS = ["addresses", "vlans"] as const;
export type TopologyTask = (typeof TOPOLOGY_TASKS)[number];

interface Vlan {
  id: number;
  name: string;
  network: number;
  prefix: number;
  gateway: number;
  broadcast: number;
}

const NAMES = ["Sales", "HR", "Finance", "Guest", "Engineering", "Support", "Voice", "Printers"];

function randomVlans(rng: Rng, count: number): Vlan[] {
  const names = shuffle(rng, NAMES).slice(0, count);
  const ids = shuffle(rng, [10, 20, 30, 40, 50, 60]).slice(0, count).sort((a, b) => a - b);
  const style = pick(rng, ["ten", "oneSeventwo", "oneNineTwo"] as const);
  const out: Vlan[] = [];
  const usedBlocks = new Set<number>();
  for (let i = 0; i < count; i++) {
    const prefix = int(rng, 24, 28);
    const size = 2 ** (32 - prefix);
    let network = 0;
    for (;;) {
      const third = style === "ten" ? ids[i]! : int(rng, 0, 40);
      const base = style === "ten" ? (10 << 24) | (int(rng, 0, 9) << 16) | (third << 8) : style === "oneSeventwo" ? (172 << 24) | (16 << 16) | (third << 8) : (192 << 24) | (168 << 16) | (third << 8);
      network = (base | (int(rng, 0, 256 / size - 1) * size)) >>> 0;
      const key = network >>> 8;
      if (!usedBlocks.has(key)) {
        usedBlocks.add(key);
        break;
      }
    }
    out.push({ id: ids[i]!, name: names[i]!, network, prefix, gateway: (network + 1) >>> 0, broadcast: broadcastOf(network, prefix) });
  }
  return out;
}

const cidr = (v: Vlan) => `${toDotted(v.network)}/${v.prefix}`;
const range = (v: Vlan) => `${toDotted(v.network + 1)}–${toDotted(v.broadcast - 1)}`;

function baseDiagram(vlans: Vlan[], hostVlans: Vlan[], hostLines: (i: number) => string[]): Diagram {
  const nodes: Diagram["nodes"] = [
    { id: "r1", kind: "router", label: "R1", tier: 0, lines: vlans.map((v) => `G0/0.${v.id}  ${toDotted(v.gateway)}/${v.prefix}`) },
    { id: "sw1", kind: "switch", label: "SW1", tier: 1, lines: ["Gi0/24: trunk to R1"] },
    ...hostVlans.map((_, i) => ({ id: `pc${i + 1}`, kind: "pc" as const, label: `PC${i + 1}`, tier: 2, lines: hostLines(i) })),
  ];
  return { nodes, links: [["r1", "sw1"], ...hostVlans.map((_, i): [string, string] => ["sw1", `pc${i + 1}`])] };
}

function hostsFor(rng: Rng, vlans: Vlan[]): Vlan[] {
  // Four PCs over two VLANs, or 2 + 1 + 1 over three, then shuffled across ports.
  const hosts = vlans.length === 2 ? [vlans[0]!, vlans[0]!, vlans[1]!, vlans[1]!] : [vlans[0]!, vlans[0]!, vlans[1]!, vlans[2]!];
  return shuffle(rng, hosts);
}

function freeAddress(rng: Rng, v: Vlan, taken: Set<number>): number {
  for (;;) {
    const a = (v.network + int(rng, 2, v.broadcast - v.network - 1)) >>> 0;
    if (!taken.has(a)) {
      taken.add(a);
      return a;
    }
  }
}

export function topologyProblem(rng: Rng, tasks: readonly TopologyTask[], id: string): Problem {
  const task = pick(rng, tasks);
  const vlans = randomVlans(rng, rng() < 0.5 ? 2 : 3);
  const hosts = hostsFor(rng, vlans);
  const gwNote = vlans.map((v) => `VLAN ${v.id} (${v.name}) is ${cidr(v)}: usable ${range(v)}, gateway ${toDotted(v.gateway)}.`).join(" ");

  if (task === "addresses") {
    const taken = new Set<number>(vlans.map((v) => v.gateway));
    const good = hosts.map((v) => freeAddress(rng, v, taken));
    const items: Array<{ id: string; label: string; vlan: Vlan | null; why: string }> = good.map((a, i) => ({ id: `ip${i}`, label: toDotted(a), vlan: hosts[i]!, why: "" }));
    const traps: Array<{ label: string; why: string }> = [];
    for (const v of vlans) {
      traps.push({ label: toDotted(v.network), why: `${toDotted(v.network)} is the network address of VLAN ${v.id}; hosts can't use it.` });
      traps.push({ label: toDotted(v.broadcast), why: `${toDotted(v.broadcast)} is the broadcast address of VLAN ${v.id}.` });
      traps.push({ label: toDotted(v.gateway), why: `${toDotted(v.gateway)} is R1's own address (the gateway) on VLAN ${v.id}.` });
      const next = (v.broadcast + 1 + int(rng, 1, 5)) >>> 0;
      if (!vlans.some((o) => next >= o.network && next <= o.broadcast)) traps.push({ label: toDotted(next), why: `${toDotted(next)} is outside every subnet on this switch (just past VLAN ${v.id}'s range).` });
    }
    const chosenTraps = shuffle(rng, traps.filter((t) => !items.some((i) => i.label === t.label))).slice(0, 3);
    chosenTraps.forEach((t, k) => items.push({ id: `trap${k}`, label: t.label, vlan: null, why: t.why }));

    const slots = hosts.map((_, i) => ({ id: `s${i + 1}`, nodeId: `pc${i + 1}`, label: "IP address" }));
    const accepted: Record<string, string[]> = {};
    const slotExplanations: Record<string, string> = {};
    hosts.forEach((v, i) => {
      accepted[`s${i + 1}`] = items.filter((it) => it.vlan === v).map((it) => it.id);
      const ok = items.filter((it) => it.vlan === v).map((it) => it.label);
      slotExplanations[`s${i + 1}`] = `PC${i + 1} is in VLAN ${v.id} (${cidr(v)}), so it needs a free address in ${range(v)}: ${ok.join(" or ")}.`;
    });
    return {
      id,
      kind: "assign",
      prompt: "Give each PC a valid IP address for its VLAN. Drag an address onto each PC (or tap an address, then a PC). Not every address is usable.",
      diagram: baseDiagram(vlans, hosts, (i) => [`Port Gi0/${i + 1}`, `VLAN ${hosts[i]!.id} (${hosts[i]!.name})`]),
      slots,
      items: shuffle(rng, items.map(({ id: itemId, label }) => ({ id: itemId, label }))),
      reusable: false,
      accepted,
      slotExplanations,
      explanation: `${gwNote} ${chosenTraps.map((t) => t.why).join(" ")}`,
    };
  }

  // vlans: PCs have static addresses; set each switch port's access VLAN.
  const taken = new Set<number>(vlans.map((v) => v.gateway));
  const addrs = hosts.map((v) => freeAddress(rng, v, taken));
  const decoy = [1, 99, 100, 200].find((n) => !vlans.some((v) => v.id === n))!;
  const items = shuffle(rng, [...vlans.map((v) => ({ id: `v${v.id}`, label: `VLAN ${v.id}` })), { id: `v${decoy}`, label: `VLAN ${decoy}` }]);
  const slots = hosts.map((_, i) => ({ id: `s${i + 1}`, nodeId: `pc${i + 1}`, label: `Gi0/${i + 1} VLAN` }));
  const accepted: Record<string, string[]> = {};
  const slotExplanations: Record<string, string> = {};
  hosts.forEach((v, i) => {
    accepted[`s${i + 1}`] = [`v${v.id}`];
    slotExplanations[`s${i + 1}`] = `PC${i + 1} has ${toDotted(addrs[i]!)}/${v.prefix}, inside ${cidr(v)}, which R1 serves on G0/0.${v.id}: VLAN ${v.id}.`;
  });
  return {
    id,
    kind: "assign",
    prompt: "Each PC has a static address. Put each PC's switch port in the right VLAN so it can reach its gateway. Drag a VLAN onto each PC (or tap a VLAN, then a PC). VLANs can be used more than once.",
    diagram: baseDiagram(vlans, hosts, (i) => [`Port Gi0/${i + 1}`, `${toDotted(addrs[i]!)}/${hosts[i]!.prefix}`]),
    slots,
    items,
    reusable: true,
    accepted,
    slotExplanations,
    explanation: `Match each PC's address to the subnet on R1's subinterfaces. ${gwNote} VLAN ${decoy} has no subinterface on R1, so a port in it could not reach any gateway.`,
  };
}
