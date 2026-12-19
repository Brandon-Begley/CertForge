import { int, pick } from "./rng";
import type { Problem, Rng } from "./types";

export const toInt = (dotted: string): number | null => {
  const parts = dotted.trim().split(".");
  if (parts.length !== 4) return null;
  let n = 0;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p.trim())) return null;
    const v = Number(p.trim());
    if (v > 255) return null;
    n = n * 256 + v;
  }
  return n >>> 0;
};
export const toDotted = (n: number): string => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");
export const maskOf = (prefix: number): number => (prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0);
export const networkOf = (ip: number, prefix: number): number => (ip & maskOf(prefix)) >>> 0;
export const broadcastOf = (ip: number, prefix: number): number => (networkOf(ip, prefix) | (~maskOf(prefix) >>> 0)) >>> 0;
export const usableHosts = (prefix: number): number => (prefix >= 31 ? 0 : 2 ** (32 - prefix) - 2);

/** Whole mask value as a prefix length, or null when the bits are not contiguous. */
export function prefixOfMask(mask: number): number | null {
  for (let p = 0; p <= 32; p++) if (maskOf(p) === mask >>> 0) return p;
  return null;
}

export const SUBNET_TASKS = [
  "network",
  "broadcast",
  "first-host",
  "last-host",
  "usable-hosts",
  "mask",
  "prefix-from-mask",
  "same-subnet",
  "subnets-for-hosts",
  "subnet-count",
] as const;
export type SubnetTask = (typeof SUBNET_TASKS)[number];

/** A plausible unicast address: private ranges most of the time, otherwise public class A–C space. */
function randomAddress(rng: Rng): number {
  const r = rng();
  let o: [number, number, number, number];
  if (r < 0.3) o = [10, int(rng, 0, 255), int(rng, 0, 255), int(rng, 0, 255)];
  else if (r < 0.5) o = [172, int(rng, 16, 31), int(rng, 0, 255), int(rng, 0, 255)];
  else if (r < 0.8) o = [192, 168, int(rng, 0, 255), int(rng, 0, 255)];
  else {
    let first = int(rng, 1, 223);
    if (first === 127 || first === 10) first = 45;
    o = [first, int(rng, 0, 255), int(rng, 0, 255), int(rng, 0, 255)];
  }
  return ((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]) >>> 0;
}

/** An address that is neither the network nor the broadcast address of its subnet. */
function hostAddress(rng: Rng, prefix: number): number {
  for (;;) {
    const ip = randomAddress(rng);
    if (prefix >= 31) return ip;
    if (ip !== networkOf(ip, prefix) && ip !== broadcastOf(ip, prefix)) return ip;
  }
}

const ORD = ["first", "second", "third", "fourth"];

/** The block-size reasoning for one address and prefix, in plain words. */
export function subnetReasoning(ip: number, prefix: number): string {
  const mask = maskOf(prefix);
  const net = networkOf(ip, prefix);
  const bc = broadcastOf(ip, prefix);
  const lines: string[] = [];
  if (prefix % 8 === 0) {
    lines.push(`/${prefix} is ${toDotted(mask)}: it ends on an octet boundary, so the first ${prefix / 8} octet${prefix === 8 ? "" : "s"} are the network and the rest is the host part.`);
  } else {
    const io = Math.floor(prefix / 8);
    const m = (mask >>> (24 - io * 8)) & 255;
    const block = 256 - m;
    const value = (ip >>> (24 - io * 8)) & 255;
    const start = value - (value % block);
    const starts = [];
    for (let s = 0; s < 256 && starts.length < 6; s += block) starts.push(s);
    lines.push(
      `/${prefix} is ${toDotted(mask)}. The ${ORD[io]} octet of the mask is ${m}, so the block size is 256 − ${m} = ${block}: subnets start at ${starts.join(", ")}${256 / block > 6 ? ", …" : ""}.`,
      `The ${ORD[io]} octet of the address is ${value}, which falls in the block ${start}–${start + block - 1}.`,
    );
  }
  lines.push(`Network ${toDotted(net)}, broadcast ${toDotted(bc)}${prefix <= 30 ? `, usable hosts ${toDotted(net + 1)} to ${toDotted(bc - 1)}` : ""}.`);
  return lines.join(" ");
}

export interface SubnetParams {
  minPrefix: number;
  maxPrefix: number;
  tasks: SubnetTask[];
}

export function subnetProblem(rng: Rng, p: SubnetParams, id: string): Problem {
  const task = pick(rng, p.tasks);
  const prefix = int(rng, p.minPrefix, p.maxPrefix);
  const ip = hostAddress(rng, prefix);
  const cidr = `${toDotted(ip)}/${prefix}`;
  const why = subnetReasoning(ip, prefix);
  const net = networkOf(ip, prefix);
  const bc = broadcastOf(ip, prefix);
  const ipText = (prompt: string, value: number, explanation = why): Problem => ({
    id,
    kind: "text",
    prompt,
    match: { type: "ipv4", value: toDotted(value) },
    answer: toDotted(value),
    placeholder: "e.g. 192.168.1.0",
    explanation,
  });

  switch (task) {
    case "network":
      return ipText(`What is the network address of ${cidr}?`, net);
    case "broadcast":
      return ipText(`What is the broadcast address of ${cidr}?`, bc);
    case "first-host":
      return ipText(`What is the first usable host address in the subnet of ${cidr}?`, net + 1, `${why} The first usable host is the network address plus one.`);
    case "last-host":
      return ipText(`What is the last usable host address in the subnet of ${cidr}?`, bc - 1, `${why} The last usable host is the broadcast address minus one.`);
    case "usable-hosts": {
      const n = usableHosts(prefix);
      return {
        id,
        kind: "text",
        prompt: `How many usable host addresses does a /${prefix} subnet have?`,
        match: { type: "int", value: n },
        answer: String(n),
        placeholder: "a number",
        explanation: `A /${prefix} leaves ${32 - prefix} host bits. 2^${32 - prefix} = ${2 ** (32 - prefix)} addresses, minus 2 (the network and broadcast addresses) = ${n} usable hosts.`,
      };
    }
    case "mask":
      return {
        id,
        kind: "text",
        prompt: `Write /${prefix} as a dotted-decimal subnet mask.`,
        match: { type: "ipv4", value: toDotted(maskOf(prefix)) },
        answer: toDotted(maskOf(prefix)),
        placeholder: "e.g. 255.255.255.0",
        explanation: maskExplanation(prefix),
      };
    case "prefix-from-mask":
      return {
        id,
        kind: "text",
        prompt: `What prefix length (CIDR) is the mask ${toDotted(maskOf(prefix))}?`,
        match: { type: "prefix", value: prefix },
        answer: `/${prefix}`,
        placeholder: "e.g. /24",
        explanation: maskExplanation(prefix),
      };
    case "same-subnet": {
      const size = 2 ** (32 - prefix);
      const other = rng() < 0.5 ? sameSubnetHost(rng, net, prefix) : neighbourHost(rng, net, size, prefix);
      const same = networkOf(other, prefix) === net;
      return {
        id,
        kind: "choice",
        prompt: `Are ${toDotted(ip)}/${prefix} and ${toDotted(other)}/${prefix} on the same subnet?`,
        choices: ["Yes, same subnet", "No, different subnets"],
        answerIndex: same ? 0 : 1,
        explanation: `${why} ${toDotted(other)} is in the subnet ${toDotted(networkOf(other, prefix))}/${prefix}, so they are ${same ? "on the same subnet" : "on different subnets and need a router to talk"}.`,
      };
    }
    case "subnets-for-hosts": {
      const target = Math.max(prefix, 16);
      const capacity = usableHosts(target);
      const lower = target === 30 ? 2 : usableHosts(target + 1) + 1;
      const need = int(rng, Math.max(lower, 2), capacity);
      const hostBits = 32 - target;
      return {
        id,
        kind: "text",
        prompt: `Each subnet must hold at least ${need} hosts. What is the longest prefix (smallest subnet) that works?`,
        match: { type: "prefix", value: target },
        answer: `/${target}`,
        placeholder: "e.g. /26",
        explanation: `Find the fewest host bits h with 2^h − 2 ≥ ${need}. h = ${hostBits} gives ${capacity} usable hosts${hostBits > 2 ? `, while h = ${hostBits - 1} gives only ${2 ** (hostBits - 1) - 2}` : ""}. Prefix = 32 − ${hostBits} = /${target}.`,
      };
    }
    case "subnet-count": {
      const big = Math.max(p.minPrefix - (p.minPrefix > 8 ? 4 : 0), 8);
      const from = int(rng, big, Math.min(prefix - 1, 28));
      const to = Math.max(prefix, from + 1);
      const n = 2 ** (to - from);
      return {
        id,
        kind: "text",
        prompt: `How many /${to} subnets fit in one /${from} network?`,
        match: { type: "int", value: n },
        answer: String(n),
        placeholder: "a number",
        explanation: `Going from /${from} to /${to} borrows ${to - from} bit${to - from === 1 ? "" : "s"}, and 2^${to - from} = ${n} subnets.`,
      };
    }
  }
}

function maskExplanation(prefix: number): string {
  const octets = [0, 1, 2, 3].map((i) => Math.min(8, Math.max(0, prefix - i * 8)));
  const parts = octets.map((bits) => `${bits} bit${bits === 1 ? "" : "s"} → ${bits === 0 ? 0 : 256 - 2 ** (8 - bits)}`);
  return `/${prefix} means ${prefix} one-bits from the left. Per octet: ${parts.join("; ")}. So /${prefix} = ${toDotted(maskOf(prefix))}. Useful values: 128, 192, 224, 240, 248, 252, 254, 255 for 1–8 bits.`;
}

function sameSubnetHost(rng: Rng, net: number, prefix: number): number {
  const size = 2 ** (32 - prefix);
  return (net + (size > 2 ? int(rng, 1, size - 2) : 0)) >>> 0;
}

function neighbourHost(rng: Rng, net: number, size: number, prefix: number): number {
  const up = net + size <= 0xffffffff - size && (rng() < 0.5 || net < size);
  const otherNet = up ? net + size : net - size;
  return sameSubnetHost(rng, otherNet >>> 0, prefix);
}

// ---------------------------------------------------------------------------
// Number conversion

export const CONVERSION_KINDS = ["dec-to-bin", "bin-to-dec", "dec-to-hex", "hex-to-dec", "bin-to-hex"] as const;
export type ConversionKind = (typeof CONVERSION_KINDS)[number];

const bin8 = (n: number) => n.toString(2).padStart(8, "0");
const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, "0");

function placeValues(n: number): string {
  const used = [128, 64, 32, 16, 8, 4, 2, 1].filter((v) => n & v);
  return used.length ? `${n} = ${used.join(" + ")}` : "0 has no bits set";
}

export function conversionProblem(rng: Rng, kinds: ConversionKind[], id: string): Problem {
  const kind = pick(rng, kinds);
  const n = int(rng, 1, 255);
  const nibbles = `${bin8(n).slice(0, 4)} ${bin8(n).slice(4)} → ${hex2(n)[0]} ${hex2(n)[1]}`;
  switch (kind) {
    case "dec-to-bin":
      return { id, kind: "text", prompt: `Convert ${n} to 8-bit binary.`, match: { type: "binary", value: n }, answer: bin8(n), placeholder: "e.g. 01001101", explanation: `Place values are 128 64 32 16 8 4 2 1. ${placeValues(n)}, so the bits are ${bin8(n)}.` };
    case "bin-to-dec":
      return { id, kind: "text", prompt: `Convert binary ${bin8(n)} to decimal.`, match: { type: "int", value: n }, answer: String(n), placeholder: "a number", explanation: `Add the place values of the 1 bits: ${placeValues(n)}.` };
    case "dec-to-hex":
      return { id, kind: "text", prompt: `Convert ${n} to hexadecimal.`, match: { type: "hex", value: n }, answer: hex2(n), placeholder: "e.g. 4D", explanation: `Divide by 16: ${n} = ${Math.floor(n / 16)} × 16 + ${n % 16}. Write each part as a hex digit${/[A-F]/.test(hex2(n)) ? " (10=A, 11=B, 12=C, 13=D, 14=E, 15=F)" : ""}: ${hex2(n)}.` };
    case "hex-to-dec":
      return { id, kind: "text", prompt: `Convert hexadecimal ${hex2(n)} to decimal.`, match: { type: "int", value: n }, answer: String(n), placeholder: "a number", explanation: `The first hex digit counts sixteens, the second counts ones${/[A-F]/.test(hex2(n)) ? " (A=10, B=11, C=12, D=13, E=14, F=15)" : ""}: ${Math.floor(n / 16)} × 16 + ${n % 16} = ${n}.` };
    case "bin-to-hex":
      return { id, kind: "text", prompt: `Convert binary ${bin8(n)} to hexadecimal.`, match: { type: "hex", value: n }, answer: hex2(n), placeholder: "e.g. 4D", explanation: `Split into groups of four bits and convert each: ${nibbles}.` };
  }
}
