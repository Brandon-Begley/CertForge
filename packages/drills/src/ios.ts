import { networkOf, toDotted, toInt } from "./ipv4";
import { int, pick, shuffle } from "./rng";
import type { Problem, Rng } from "./types";

/* ------------------------------------------------------------------------------------------------
 * Cisco command output: generated "show" output from a router or switch and a question whose answer
 * is worked out from that same output (longest-prefix match, administrative distance, interface
 * status, VLAN membership). Nothing here is a fact to review: the answers are computed.
 * ---------------------------------------------------------------------------------------------- */

export const IOS_TASKS = ["route-lookup", "admin-distance", "interface-status", "vlan-port"] as const;
export type IosTask = (typeof IOS_TASKS)[number];

const pad = (s: string, n: number) => s.padEnd(n);

/* ------------------------------- show ip route: longest match ---------------------------------- */

export interface Route {
  code: string;
  prefix: string;
  len: number;
  /** "[110/20]" for learned routes. */
  adMetric?: string;
  nextHop?: string;
  iface: string;
}

const PROTOCOLS = [
  { code: "S", ad: 1, metric: () => 0 },
  { code: "D", ad: 90, metric: (rng: Rng) => int(rng, 2, 40) * 256 },
  { code: "O", ad: 110, metric: (rng: Rng) => int(rng, 2, 60) },
  { code: "R", ad: 120, metric: (rng: Rng) => int(rng, 1, 6) },
] as const;

const NEIGHBORS = [
  { iface: "GigabitEthernet0/1", net: "10.0.12.0", self: "10.0.12.1", peer: "10.0.12.2" },
  { iface: "GigabitEthernet0/2", net: "10.0.13.0", self: "10.0.13.1", peer: "10.0.13.2" },
  { iface: "Serial0/1/0", net: "10.0.14.0", self: "10.0.14.1", peer: "10.0.14.2" },
] as const;

/** The route a router uses for a destination: the longest matching prefix, or null when none matches. */
export function longestMatch(routes: Route[], destination: string): Route | null {
  const d = toInt(destination)!;
  let best: Route | null = null;
  for (const r of routes) if (networkOf(d, r.len) === toInt(r.prefix)! && (!best || r.len > best.len)) best = r;
  return best;
}

function routeText(r: Route): string {
  return r.nextHop ? `${r.prefix}/${r.len} via ${r.nextHop}` : `${r.prefix}/${r.len}, directly connected (${r.iface})`;
}

const classful = (n: number) => (n >>> 24 < 128 ? 8 : n >>> 24 < 192 ? 16 : 24);

/** Render routes the way IOS prints them, including the "is subnetted" headings. */
export function showIpRoute(host: string, routes: Route[], gateway: string | null): string {
  const out = [
    `${host}# show ip route`,
    "Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP",
    "       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area",
    "       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2",
    "       E1 - OSPF external type 1, E2 - OSPF external type 2",
    "       * - candidate default, U - per-user static route",
    "",
    gateway ? `Gateway of last resort is ${gateway} to network 0.0.0.0` : "Gateway of last resort is not set",
    "",
  ];
  const line = (r: Route, indent: boolean) => {
    const code = r.len === 0 ? `${r.code}*` : r.code;
    const dest = `${r.prefix}/${r.len}`;
    const age = `00:${String(10 + (r.len % 40)).padStart(2, "0")}:${String((r.len * 7) % 60).padStart(2, "0")}`;
    const body = r.nextHop ? `${dest} ${r.adMetric} via ${r.nextHop}${r.code === "S" ? "" : `, ${age}, ${r.iface}`}` : `${dest} is directly connected, ${r.iface}`;
    return `${pad(code, indent ? 9 : 6)}${body}`;
  };
  const sorted = [...routes].sort((a, b) => toInt(a.prefix)! - toInt(b.prefix)! || a.len - b.len);
  const majors = new Map<number, Route[]>();
  for (const r of sorted.filter((r) => r.len === 0)) out.push(line(r, false));
  for (const r of sorted.filter((r) => r.len > 0)) {
    const n = toInt(r.prefix)!;
    const c = classful(n);
    const key = r.len >= c ? networkOf(n, c) : -1 - n;
    majors.set(key, [...(majors.get(key) ?? []), r]);
  }
  for (const [key, group] of majors) {
    if (key < 0 || group.every((r) => r.len === classful(key))) {
      for (const r of group) out.push(line(r, false));
      continue;
    }
    const masks = new Set(group.map((r) => r.len)).size;
    const c = classful(key);
    out.push(masks > 1 ? `      ${toDotted(key)}/${c} is variably subnetted, ${group.length} subnets, ${masks} masks` : `      ${toDotted(key)}/${c} is subnetted, ${group.length} subnets`);
    for (const r of group) out.push(line(r, true));
  }
  return out.join("\n");
}

function routeLookup(rng: Rng, id: string): Problem {
  const lanThird = int(rng, 1, 200);
  const lan = `192.168.${lanThird}.0`;
  const routes: Route[] = [
    { code: "C", prefix: lan, len: 24, iface: "GigabitEthernet0/0" },
    { code: "L", prefix: `192.168.${lanThird}.1`, len: 32, iface: "GigabitEthernet0/0" },
  ];
  for (const nb of NEIGHBORS) {
    routes.push({ code: "C", prefix: nb.net, len: 30, iface: nb.iface }, { code: "L", prefix: nb.self, len: 32, iface: nb.iface });
  }
  // Nested prefixes inside one block, each learned from a different neighbour, so the lengths decide.
  const second = int(rng, 16, 31);
  const base = (172 << 24) | (second << 16);
  const nested = [16, ...shuffle(rng, [18, 20, 22, 24, 26]).slice(0, int(rng, 2, 3))].sort((a, b) => a - b);
  let inner = base;
  const nbOrder = shuffle(rng, [...NEIGHBORS]);
  nested.forEach((len, k) => {
    if (k > 0) inner = (inner | (int(rng, 0, 2 ** (len - nested[k - 1]!) - 1) << (32 - len))) >>> 0;
    const proto = pick(rng, PROTOCOLS);
    const nb = nbOrder[k % nbOrder.length]!;
    routes.push({ code: proto.code, prefix: toDotted(networkOf(inner, len)), len, adMetric: `[${proto.ad}/${proto.metric(rng)}]`, nextHop: nb.peer, iface: nb.iface });
  });
  const hasDefault = rng() < 0.7;
  const edge = pick(rng, NEIGHBORS);
  if (hasDefault) routes.push({ code: "S", prefix: "0.0.0.0", len: 0, adMetric: "[1/0]", nextHop: edge.peer, iface: edge.iface });

  // Aim the packet at a chosen depth of the nesting (or outside it).
  const learned = routes.filter((r) => r.nextHop && r.len > 0).sort((a, b) => a.len - b.len);
  const depth = int(rng, -1, learned.length - 1);
  let dest: number;
  for (let tries = 0; ; tries++) {
    if (depth === -1) dest = ((int(rng, 1, 9) << 24) | (int(rng, 0, 255) << 16) | (int(rng, 0, 255) << 8) | int(rng, 1, 254)) >>> 0;
    else {
      const target = learned[depth]!;
      dest = (toInt(target.prefix)! | (int(rng, 1, 2 ** (32 - target.len) - 2) >>> 0)) >>> 0;
    }
    const m = longestMatch(routes, toDotted(dest));
    if ((depth === -1 && (!m || m.len === 0)) || (depth >= 0 && m === learned[depth])) break;
    if (tries > 50) break;
  }
  const destination = toDotted(dest!);
  const match = longestMatch(routes, destination);
  const DROP = "No route matches, so the packet is dropped";
  const correct = match ? routeText(match) : DROP;
  const candidates = [...learned, ...routes.filter((r) => r.len === 0)].map(routeText).filter((t) => t !== correct);
  if (match) candidates.push(DROP);
  const choices = shuffle(rng, [correct, ...shuffle(rng, [...new Set(candidates)]).slice(0, 3)]);
  const matching = routes.filter((r) => networkOf(dest!, r.len) === toInt(r.prefix)!).sort((a, b) => b.len - a.len);
  const why = matching.length
    ? `Routes that contain ${destination}: ${matching.map((r) => `${r.prefix}/${r.len}`).join(", ")}. The router always uses the longest (most specific) matching prefix, whatever the protocol or administrative distance, so it uses ${match!.prefix}/${match!.len}${match!.nextHop ? ` and forwards to ${match!.nextHop} out ${match!.iface}` : ""}.`
    : `No route contains ${destination} and there is no default route ("Gateway of last resort is not set"), so the router drops the packet and sends an ICMP destination unreachable back.`;
  return {
    id,
    kind: "choice",
    prompt: `R1 receives a packet for ${destination}. Which route does it use?`,
    exhibit: showIpRoute("R1", routes, hasDefault ? edge.peer : null),
    choices,
    answerIndex: choices.indexOf(correct),
    explanation: why,
  };
}

/* --------------------------------- administrative distance ------------------------------------ */

const SOURCES = [
  { name: "a static route", ad: 1 },
  { name: "eBGP", ad: 20 },
  { name: "EIGRP", ad: 90 },
  { name: "OSPF", ad: 110 },
  { name: "IS-IS", ad: 115 },
  { name: "RIP", ad: 120 },
  { name: "external EIGRP", ad: 170 },
  { name: "iBGP", ad: 200 },
] as const;

function adProblem(rng: Rng, id: string): Problem {
  const prefix = `10.${int(rng, 20, 250)}.0.0`;
  const mask = "255.255.0.0";
  const floating = rng() < 0.6;
  const offers: Array<{ name: string; ad: number; label: string }> = shuffle(rng, SOURCES.filter((s) => s.name !== "a static route"))
    .slice(0, floating ? 2 : 3)
    .map((s) => ({ ...s, label: s.name }));
  if (floating) {
    const ad = pick(rng, [5, 95, 130, 150, 250].filter((a) => !offers.some((o) => o.ad === a)));
    offers.push({ name: "a static route", ad, label: `the static route configured with AD ${ad}` });
  }
  const nbs = shuffle(rng, ["10.0.12.2", "10.0.13.2", "10.0.14.2", "10.0.15.2"]);
  const lines = offers.map((o, k) => {
    const nh = nbs[k]!;
    if (o.name === "a static route") return `  static  : ip route ${prefix} ${mask} ${nh} ${o.ad}`;
    return `  ${pad(o.name, 15)}: ${prefix}/16 via ${nh}`;
  });
  const best = [...offers].sort((a, b) => a.ad - b.ad)[0]!;
  const choices = shuffle(rng, [...offers.map((o) => o.label), "All of them, load-balanced"]);
  return {
    id,
    kind: "choice",
    prompt: `R1 learns ${prefix}/16 from several sources at once (same prefix length). Which one goes into its routing table?`,
    exhibit: [`Routes to ${prefix}/16 offered to R1:`, ...lines].join("\n"),
    choices,
    answerIndex: choices.indexOf(best.label),
    explanation: `With the same prefix length, the router trusts the source with the lowest administrative distance. Here: ${[...offers]
      .sort((a, b) => a.ad - b.ad)
      .map((o) => `${o.name} ${o.ad}`)
      .join(", ")}. So ${best.label} wins${floating && best.name !== "a static route" ? ". The static route with the higher distance is a floating static: it stays out of the table as a backup until the better route disappears" : ""}. Routes from different sources are never load-balanced; only equal routes from one protocol are.`,
  };
}

/* ------------------------------ show ip interface brief -------------------------------------- */

const FAULTS = {
  admin: { status: "administratively down", protocol: "down", ask: "Which interface was shut down by an administrator?", why: "\"administratively down\" means the interface has the shutdown command; fix it with no shutdown." },
  physical: { status: "down", protocol: "down", ask: "Which interface most likely has a physical-layer (Layer 1) problem, such as an unplugged or bad cable?", why: "down/down (without \"administratively\") means no signal at Layer 1: check the cable, the far end and the port." },
  datalink: { status: "up", protocol: "down", ask: "Which interface is up at Layer 1 but has a Layer 2 problem, such as an encapsulation or keepalive mismatch?", why: "up/down means the physical link is fine but the line protocol is not: often an encapsulation mismatch on a serial link, or no clocking." },
} as const;
type Fault = keyof typeof FAULTS;

function interfaceStatus(rng: Rng, id: string): Problem {
  const ask = pick(rng, Object.keys(FAULTS) as Fault[]);
  const others = shuffle(rng, (Object.keys(FAULTS) as Fault[]).filter((f) => f !== ask)).slice(0, int(rng, 0, 2));
  const names = ["GigabitEthernet0/0", "GigabitEthernet0/1", "GigabitEthernet0/2", "GigabitEthernet0/3", "Serial0/1/0", "Serial0/1/1"];
  // Layer 2 faults are typical of serial links, so place that one first, on a serial interface.
  const faults = [ask, ...others].sort((a, b) => Number(b === "datalink") - Number(a === "datalink"));
  const faultyIdx = new Map<number, Fault>();
  const slots = shuffle(rng, names.map((_, i) => i));
  for (const f of faults) {
    const idx = slots.find((i) => !faultyIdx.has(i) && (f !== "datalink" || names[i]!.startsWith("Serial")))!;
    faultyIdx.set(idx, f);
  }
  const rows = names.map((n, i) => {
    const f = faultyIdx.get(i);
    const ip = `10.${i + 1}.${int(rng, 0, 99)}.1`;
    const st = f ? FAULTS[f] : { status: "up", protocol: "up" };
    return `${pad(n, 23)}${pad(ip, 16)}YES ${pad("manual", 7)}${pad(st.status, 22)}${st.protocol}`;
  });
  rows.push(`${pad("Loopback0", 23)}${pad(`${int(rng, 1, 9)}.${int(rng, 1, 9)}.${int(rng, 1, 9)}.${int(rng, 1, 9)}`, 16)}YES ${pad("manual", 7)}${pad("up", 22)}up`);
  const answer = names[[...faultyIdx.entries()].find(([, f]) => f === ask)![0]]!;
  const pool = shuffle(rng, names.filter((n) => n !== answer));
  // Prefer other faulty interfaces as distractors: they are the instructive wrong answers.
  const faultyNames = [...faultyIdx.keys()].map((i) => names[i]!).filter((n) => n !== answer);
  const distractors = [...new Set([...faultyNames, ...pool])].slice(0, 3);
  const choices = shuffle(rng, [answer, ...distractors]);
  const notes = faults.filter((f) => f !== ask).map((f) => `${names[[...faultyIdx.entries()].find(([, x]) => x === f)![0]]} shows ${FAULTS[f].status}/${FAULTS[f].protocol}: ${FAULTS[f].why}`);
  return {
    id,
    kind: "choice",
    prompt: FAULTS[ask].ask,
    exhibit: ["R1# show ip interface brief", `${pad("Interface", 23)}${pad("IP-Address", 16)}OK? Method Status                Protocol`, ...rows].join("\n"),
    choices,
    answerIndex: choices.indexOf(answer),
    explanation: `${answer} shows ${FAULTS[ask].status}/${FAULTS[ask].protocol}. ${FAULTS[ask].why}${notes.length ? ` (${notes.join(" ")})` : ""} The Status column is Layer 1; the Protocol column is Layer 2.`,
  };
}

/* ------------------------------------- show vlan brief ---------------------------------------- */

const VLAN_NAMES = ["SALES", "ENGINEERING", "ACCOUNTING", "VOICE", "GUEST", "PRINTERS", "SERVERS", "HR"];

function vlanPort(rng: Rng, id: string): Problem {
  const ids = shuffle(rng, [10, 20, 30, 40, 50, 99]).slice(0, 3).sort((a, b) => a - b);
  const names = shuffle(rng, VLAN_NAMES);
  const ports = Array.from({ length: 12 }, (_, i) => `Fa0/${i + 1}`);
  const assignment = new Map<string, number>();
  for (const p of ports) assignment.set(p, rng() < 0.2 ? 1 : pick(rng, ids));
  const trunk = "Gi0/1";
  const vlanLine = (vid: number, name: string, members: string[]) => {
    const chunks: string[][] = [];
    for (let i = 0; i < members.length; i += 4) chunks.push(members.slice(i, i + 4));
    const first = `${pad(String(vid), 5)}${pad(name, 33)}${pad("active", 10)}${(chunks[0] ?? []).join(", ")}`;
    return [first.trimEnd(), ...chunks.slice(1).map((c) => `${" ".repeat(48)}${c.join(", ")}`)].join("\n");
  };
  const members = (v: number) => ports.filter((p) => assignment.get(p) === v);
  const out = [
    "SW1# show vlan brief",
    "",
    "VLAN Name                             Status    Ports",
    "---- -------------------------------- --------- -------------------------------",
    vlanLine(1, "default", [...members(1), "Gi0/2"]),
    ...ids.map((v, k) => vlanLine(v, names[k]!, members(v))),
    "1002 fddi-default                     act/unsup",
    "1003 token-ring-default               act/unsup",
    "1004 fddinet-default                  act/unsup",
    "1005 trnet-default                    act/unsup",
    "",
    "SW1# show interfaces trunk",
    "",
    "Port        Mode         Encapsulation  Status        Native vlan",
    `${pad(trunk, 12)}on           802.1q         trunking      1`,
  ];
  const askTrunk = rng() < 0.3;
  const asked = askTrunk ? trunk : pick(rng, ports);
  const label = (v: number) => (v === 1 ? "VLAN 1 (default)" : `VLAN ${v} (${names[ids.indexOf(v)]})`);
  const TRUNK = "None: it is a trunk, so it carries several VLANs and is not listed";
  const correct = askTrunk ? TRUNK : label(assignment.get(asked)!);
  const all = [label(1), ...ids.map(label), TRUNK];
  const choices = shuffle(rng, [correct, ...shuffle(rng, all.filter((c) => c !== correct)).slice(0, 3)]);
  return {
    id,
    kind: "choice",
    prompt: `Which VLAN is port ${asked} on SW1 an access port in?`,
    exhibit: out.join("\n"),
    choices,
    answerIndex: choices.indexOf(correct),
    explanation: askTrunk
      ? `${trunk} does not appear in show vlan brief, and show interfaces trunk lists it as trunking. show vlan brief lists access ports only; a trunk carries every allowed VLAN (tagged with 802.1Q, the native VLAN untagged).`
      : `${asked} is listed on the ${label(assignment.get(asked)!)} line of show vlan brief, so it is an access port in that VLAN. Ports not moved anywhere stay in VLAN 1.`,
  };
}

export function iosProblem(rng: Rng, tasks: readonly IosTask[], id: string): Problem {
  switch (pick(rng, tasks)) {
    case "route-lookup":
      return routeLookup(rng, id);
    case "admin-distance":
      return adProblem(rng, id);
    case "interface-status":
      return interfaceStatus(rng, id);
    case "vlan-port":
      return vlanPort(rng, id);
  }
}
