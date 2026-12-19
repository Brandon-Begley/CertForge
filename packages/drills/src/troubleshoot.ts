import { maskOf, networkOf, toDotted } from "./ipv4";
import { int, pick, shuffle } from "./rng";
import type { Problem, Rng } from "./types";

/* ------------------------------------------------------------------------------------------------
 * Read the output: generated command output with one fault (or none) to diagnose. Every exhibit is
 * built from the same random network, so the clue in it and the answer always agree.
 * ---------------------------------------------------------------------------------------------- */

export const CLI_SCENARIOS = ["apipa", "gateway-off-subnet", "no-dns", "upstream", "gateway-down", "tracert", "nslookup-timeout", "nxdomain"] as const;
export type CliScenario = (typeof CLI_SCENARIOS)[number];

/** Every diagnosis a question can offer. Distractors are drawn from the other entries. */
const DIAGNOSIS = {
  apipa: "The PC could not get an address from a DHCP server",
  gatewayOff: "The default gateway is not on the PC's subnet",
  noDns: "No DNS server is configured, so names cannot be resolved",
  upstream: "The local network works; the fault is beyond the router (ISP or upstream)",
  gatewayDown: "The PC cannot reach its default gateway (local link or gateway fault)",
  dnsDown: "The configured DNS server is not answering",
  nxdomain: "DNS works; that name does not exist (check the spelling)",
  duplicate: "Another device is using the same IP address",
  cable: "The network cable is unplugged",
  mask: "The subnet mask is wrong",
} as const;
type DiagnosisKey = keyof typeof DIAGNOSIS;

interface Net {
  ip: string;
  gateway: string;
  dns: string;
  mac: string;
  prefix: number;
  mask: string;
  netAddr: string;
  hostOctet3: number;
}

function randomNet(rng: Rng): Net {
  const kind = pick(rng, ["home", "office"] as const);
  const prefix = 24;
  const base = kind === "home" ? (192 << 24) | (168 << 16) | (int(rng, 0, 20) << 8) : (10 << 24) | (int(rng, 1, 40) << 16) | (int(rng, 1, 60) << 8);
  const ip = (base | int(rng, 20, 220)) >>> 0;
  const gw = (base | 1) >>> 0;
  const mac = Array.from({ length: 6 }, () => int(rng, 0, 255).toString(16).toUpperCase().padStart(2, "0")).join("-");
  return {
    ip: toDotted(ip),
    gateway: toDotted(gw),
    dns: kind === "home" ? toDotted(gw) : toDotted((base | int(rng, 2, 9)) >>> 0),
    mac,
    prefix,
    mask: toDotted(maskOf(prefix)),
    netAddr: toDotted(networkOf(ip, prefix)),
    hostOctet3: (base >>> 8) & 255,
  };
}

function ipconfig(o: { dhcp: boolean; ip: string; mask: string; gateway: string; dns: string[]; mac: string; dhcpServer?: string; autoconf?: boolean }): string {
  const lines = [
    "C:\\> ipconfig /all",
    "",
    "Ethernet adapter Ethernet:",
    "",
    "   Connection-specific DNS Suffix  . :",
    "   Description . . . . . . . . . . . : Intel(R) Ethernet Connection I219-LM",
    `   Physical Address. . . . . . . . . : ${o.mac}`,
    `   DHCP Enabled. . . . . . . . . . . : ${o.dhcp ? "Yes" : "No"}`,
    "   Autoconfiguration Enabled . . . . : Yes",
    `   ${o.autoconf ? "Autoconfiguration IPv4 Address. ." : "IPv4 Address. . . . . . . . . . ."} : ${o.ip}(Preferred)`,
    `   Subnet Mask . . . . . . . . . . . : ${o.mask}`,
    `   Default Gateway . . . . . . . . . : ${o.gateway}`,
  ];
  if (o.dhcpServer) lines.push(`   DHCP Server . . . . . . . . . . . : ${o.dhcpServer}`);
  lines.push(`   DNS Servers . . . . . . . . . . . : ${o.dns[0] ?? ""}`);
  for (const d of o.dns.slice(1)) lines.push(`                                       ${d}`);
  return lines.join("\n");
}

function pingOk(target: string, ms: number): string {
  return [
    `C:\\> ping ${target}`,
    "",
    `Pinging ${target} with 32 bytes of data:`,
    ...Array.from({ length: 4 }, () => `Reply from ${target}: bytes=32 time=${ms}ms TTL=${target.startsWith("8.") || target.startsWith("1.") ? 117 : 64}`),
    "",
    `Ping statistics for ${target}:`,
    "    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),",
  ].join("\n");
}

function pingTimeout(target: string): string {
  return [
    `C:\\> ping ${target}`,
    "",
    `Pinging ${target} with 32 bytes of data:`,
    "Request timed out.",
    "Request timed out.",
    "Request timed out.",
    "Request timed out.",
    "",
    `Ping statistics for ${target}:`,
    "    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),",
  ].join("\n");
}

function pingUnreachable(target: string, from: string): string {
  return [
    `C:\\> ping ${target}`,
    "",
    `Pinging ${target} with 32 bytes of data:`,
    ...Array.from({ length: 4 }, () => `Reply from ${from}: Destination host unreachable.`),
    "",
    `Ping statistics for ${target}:`,
    "    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),",
  ].join("\n");
}

const NAMES = ["intranet.example.com", "mail.example.org", "files.example.net", "portal.example.com", "wiki.example.org"];

function choiceProblem(rng: Rng, id: string, prompt: string, exhibit: string, correct: DiagnosisKey, avoid: DiagnosisKey[], explanation: string): Problem {
  const pool = (Object.keys(DIAGNOSIS) as DiagnosisKey[]).filter((k) => k !== correct && !avoid.includes(k));
  const choices = shuffle(rng, [DIAGNOSIS[correct], ...shuffle(rng, pool).slice(0, 3).map((k) => DIAGNOSIS[k])]);
  return { id, kind: "choice", prompt, exhibit, choices, answerIndex: choices.indexOf(DIAGNOSIS[correct]), explanation };
}

export function cliProblem(rng: Rng, scenarios: readonly CliScenario[], id: string): Problem {
  const s = pick(rng, scenarios);
  const n = randomNet(rng);
  const ask = "A user reports they cannot reach websites. Based on this output, what is the most likely problem?";
  switch (s) {
    case "apipa": {
      const ip = `169.254.${int(rng, 1, 254)}.${int(rng, 1, 254)}`;
      return choiceProblem(
        rng,
        id,
        ask,
        ipconfig({ dhcp: true, autoconf: true, ip, mask: "255.255.0.0", gateway: "", dns: [], mac: n.mac }),
        "apipa",
        ["noDns"],
        `${ip} is an APIPA (link-local) address: Windows gives itself a 169.254.x.x address with a 255.255.0.0 mask when DHCP is enabled but no DHCP server answers. There is no gateway and no DNS server either. Check the cable/Wi-Fi link, the switch port or VLAN, and the DHCP server, then run ipconfig /renew.`,
      );
    }
    case "gateway-off-subnet": {
      const wrong = `${n.ip.split(".").slice(0, 2).join(".")}.${(n.hostOctet3 + int(rng, 1, 5)) % 256}.1`;
      return choiceProblem(
        rng,
        id,
        ask,
        ipconfig({ dhcp: false, ip: n.ip, mask: n.mask, gateway: wrong, dns: [n.dns], mac: n.mac }),
        "gatewayOff",
        ["mask"],
        `The address is set by hand (DHCP Enabled: No). ${n.ip} with mask ${n.mask} is on network ${n.netAddr}/${n.prefix}, but the gateway ${wrong} is on a different network, so the PC can never send traffic to it. Set the gateway to the router's address on ${n.netAddr}/${n.prefix} (for example ${n.gateway}), or switch back to DHCP.`,
      );
    }
    case "no-dns": {
      const exhibit = `${ipconfig({ dhcp: false, ip: n.ip, mask: n.mask, gateway: n.gateway, dns: [], mac: n.mac })}\n\n${pingOk("8.8.8.8", int(rng, 9, 30))}`;
      return choiceProblem(
        rng,
        id,
        ask,
        exhibit,
        "noDns",
        ["dnsDown", "nxdomain"],
        `Pinging 8.8.8.8 by IP address works, so addressing, the gateway and the internet link are fine. The DNS Servers line is empty (the address was set by hand), so names like websites cannot be turned into addresses. Add a DNS server or switch to DHCP.`,
      );
    }
    case "upstream": {
      const exhibit = `${pingOk(n.gateway, 1)}\n\n${pingTimeout("8.8.8.8")}`;
      return choiceProblem(
        rng,
        id,
        ask,
        exhibit,
        "upstream",
        ["gatewayDown", "cable"],
        `The default gateway (${n.gateway}) answers, so the PC, its cable and the local network work. Nothing beyond the router answers, so the fault is the router's internet side or the ISP. Check the modem/WAN link and the ISP's status.`,
      );
    }
    case "gateway-down": {
      const exhibit = `${ipconfig({ dhcp: true, ip: n.ip, mask: n.mask, gateway: n.gateway, dns: [n.dns], mac: n.mac, dhcpServer: n.gateway })}\n\n${pingUnreachable(n.gateway, n.ip)}`;
      return choiceProblem(
        rng,
        id,
        ask,
        exhibit,
        "gatewayDown",
        ["upstream", "apipa"],
        `The configuration is valid (it came from DHCP), but "Destination host unreachable" with the reply coming from the PC's own address (${n.ip}) means the PC could not even find the gateway on the local network (no ARP reply). Look at the local link: the gateway/router itself, the switch, the VLAN or the cable between them.`,
      );
    }
    case "tracert": {
      const hops = int(rng, 4, 7);
      const failAt = int(rng, 3, hops);
      const addrs = [n.gateway, ...Array.from({ length: hops }, (_, i) => (i === 0 ? `100.${int(rng, 64, 127)}.${int(rng, 0, 255)}.1` : `${pick(rng, [62, 80, 154, 195, 209])}.${int(rng, 1, 254)}.${int(rng, 1, 254)}.${int(rng, 1, 254)}`))];
      const lines = ["C:\\> tracert 203.0.113.50", "", "Tracing route to 203.0.113.50 over a maximum of 30 hops", ""];
      for (let h = 1; h <= hops + 2; h++) {
        if (h < failAt) {
          const ms = Array.from({ length: 3 }, () => `${int(rng, h * 3, h * 3 + 8)} ms`.padStart(7));
          lines.push(`  ${String(h).padStart(2)} ${ms.join(" ")}  ${addrs[h - 1]}`);
        } else lines.push(`  ${String(h).padStart(2)}       *        *        *     Request timed out.`);
      }
      const lastGood = addrs[failAt - 2]!;
      const correct = `After ${lastGood} (hop ${failAt - 1})`;
      const others = addrs.slice(0, failAt - 2).map((a, i) => `After ${a} (hop ${i + 1})`);
      const generic = ["On the PC itself, before the default gateway", "At the destination server; every router on the path works"];
      const choices = shuffle(rng, [correct, ...shuffle(rng, others).slice(0, 2), ...generic].slice(0, 4));
      return {
        id,
        kind: "choice",
        prompt: "The site 203.0.113.50 cannot be reached. Based on this tracert, where does the path break?",
        exhibit: lines.join("\n"),
        choices,
        answerIndex: choices.indexOf(correct),
        explanation: `Hops 1 to ${failAt - 1} answer; from hop ${failAt} on every probe times out. The last router that answers is ${lastGood}, so the break is at or just after it. (A single silent hop with later hops answering would only mean that router doesn't reply to tracert; here nothing answers again.)`,
      };
    }
    case "nslookup-timeout": {
      const name = pick(rng, NAMES);
      const exhibit = [`C:\\> nslookup ${name}`, "DNS request timed out.", "    timeout was 2 seconds.", `Server:  UnKnown`, `Address:  ${n.dns}`, "", "DNS request timed out.", "    timeout was 2 seconds.", `*** Request to UnKnown timed-out`, "", pingOk("8.8.8.8", int(rng, 9, 30))].join("\n");
      return choiceProblem(
        rng,
        id,
        `Users cannot open ${name}. Based on this output, what is the most likely problem?`,
        exhibit,
        "dnsDown",
        ["noDns", "nxdomain", "upstream"],
        `The internet works by IP address (8.8.8.8 replies), and a DNS server is configured (${n.dns}), but it never answers. The DNS server is down or blocked. Check the DNS service, or point clients at a working DNS server.`,
      );
    }
    case "nxdomain": {
      const name = pick(rng, NAMES).replace("example", pick(rng, ["exmaple", "examlpe", "exampel"]));
      const exhibit = [`C:\\> nslookup ${name}`, `Server:  dns.local`, `Address:  ${n.dns}`, "", `*** dns.local can't find ${name}: Non-existent domain`].join("\n");
      return choiceProblem(
        rng,
        id,
        `A user cannot open ${name}. Based on this output, what is the most likely problem?`,
        exhibit,
        "nxdomain",
        ["dnsDown", "noDns"],
        `The DNS server (${n.dns}) answered quickly. Its answer is "Non-existent domain": the name is not registered. Look at the spelling (${name}).`,
      );
    }
  }
}

/* ------------------------------------------------------------------------------------------------
 * Firewall rules: an ACL read top to bottom, first match wins, with an implicit or explicit deny at
 * the end. The question is which rule handles a given packet and whether it is allowed.
 * ---------------------------------------------------------------------------------------------- */

interface Zone {
  name: string;
  cidr: string;
  base: number;
}
const ZONES: Zone[] = [
  { name: "Users", cidr: "10.10.20.0/24", base: (10 << 24) | (10 << 16) | (20 << 8) },
  { name: "Servers", cidr: "10.10.50.0/24", base: (10 << 24) | (10 << 16) | (50 << 8) },
  { name: "Guests", cidr: "10.10.90.0/24", base: (10 << 24) | (10 << 16) | (90 << 8) },
  { name: "Admins", cidr: "10.10.5.0/24", base: (10 << 24) | (10 << 16) | (5 << 8) },
];
const SERVICES = [
  { name: "HTTPS", proto: "TCP", port: 443 },
  { name: "HTTP", proto: "TCP", port: 80 },
  { name: "SSH", proto: "TCP", port: 22 },
  { name: "RDP", proto: "TCP", port: 3389 },
  { name: "DNS", proto: "UDP", port: 53 },
  { name: "SMB", proto: "TCP", port: 445 },
  { name: "SMTP", proto: "TCP", port: 25 },
] as const;

interface Rule {
  action: "Allow" | "Deny";
  src: Zone | null;
  dst: Zone | null;
  service: (typeof SERVICES)[number] | null;
}

const zoneText = (z: Zone | null) => (z ? `${z.cidr} (${z.name})` : "Any");
const svcText = (s: Rule["service"]) => (s ? `${s.proto} ${s.port}` : "Any");

export function firewallProblem(rng: Rng, id: string): Problem {
  for (;;) {
    const count = int(rng, 4, 6);
    const rules: Rule[] = [];
    for (let i = 0; i < count; i++) {
      rules.push({
        action: rng() < 0.55 ? "Allow" : "Deny",
        src: rng() < 0.75 ? pick(rng, ZONES) : null,
        dst: rng() < 0.85 ? pick(rng, ZONES) : null,
        service: rng() < 0.85 ? pick(rng, SERVICES) : null,
      });
    }
    rules.push({ action: "Deny", src: null, dst: null, service: null });
    const src = pick(rng, ZONES);
    let dst = pick(rng, ZONES);
    if (dst === src) dst = ZONES[(ZONES.indexOf(src) + 1) % ZONES.length]!;
    // Bias the packet toward something a rule mentions, so the answer is not always the final deny.
    const mentioned = rules.slice(0, -1).filter((r) => r.service);
    const svc = mentioned.length && rng() < 0.8 ? pick(rng, mentioned).service! : pick(rng, SERVICES);
    const srcIp = toDotted((src.base | int(rng, 10, 250)) >>> 0);
    const dstIp = toDotted((dst.base | int(rng, 10, 250)) >>> 0);
    const matches = (r: Rule) => (!r.src || r.src === src) && (!r.dst || r.dst === dst) && (!r.service || r.service === svc);
    const hit = rules.findIndex(matches);
    // Skip rule sets where the answer would be trivially the first rule most of the time.
    if (hit === 0 && rng() < 0.6) continue;

    const table = [
      "#   Action  Source                  Destination             Service",
      ...rules.map((r, i) => `${String(i + 1).padEnd(3)} ${r.action.padEnd(7)} ${zoneText(r.src).padEnd(23)} ${zoneText(r.dst).padEnd(23)} ${svcText(r.service)}`),
    ].join("\n");
    const packet = `Packet: ${srcIp} → ${dstIp}, ${svc.proto} ${svc.port} (${svc.name})`;
    const label = (i: number) => `Rule ${i + 1} — ${rules[i]!.action === "Allow" ? "allowed" : "denied"}`;
    const options = new Set<string>([label(hit)]);
    // Distractors: other rules, labelled with their own action; plus the opposite action on the right rule.
    options.add(`Rule ${hit + 1} — ${rules[hit]!.action === "Allow" ? "denied" : "allowed"}`);
    for (const i of shuffle(rng, rules.map((_, i) => i).filter((i) => i !== hit))) {
      if (options.size >= 4) break;
      options.add(label(i));
    }
    const choices = shuffle(rng, [...options]);
    const walk = rules
      .slice(0, hit + 1)
      .map((r, i) => {
        if (i === hit) return `Rule ${i + 1} matches (${[r.src ? "source" : null, r.dst ? "destination" : null, r.service ? "service" : null].filter(Boolean).join(", ") || "it matches anything"}), so the packet is ${r.action === "Allow" ? "allowed" : "denied"} and no later rule is read.`;
        const why = r.src && r.src !== src ? `source is not ${r.src.name}` : r.dst && r.dst !== dst ? `destination is not ${r.dst.name}` : `service is not ${svcText(r.service)}`;
        return `Rule ${i + 1}: no (${why}).`;
      })
      .join(" ");
    return {
      id,
      kind: "choice",
      prompt: "Rules are read from the top; the first match wins. Which rule handles this packet, and what happens to it?",
      exhibit: `${table}\n\n${packet}`,
      choices,
      answerIndex: choices.indexOf(label(hit)),
      explanation: `${packet.replace("Packet: ", "The packet goes from ")}. ${walk}`,
    };
  }
}
