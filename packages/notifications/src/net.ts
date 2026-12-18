/**
 * Outbound HTTP for notification providers (docs/notification-providers.md, "Outbound request safety").
 *
 * Users type webhook URLs, so every request is checked before it leaves the server:
 * - https only (plain http only if an administrator allows it);
 * - the host's addresses are resolved and private, loopback, link-local, CGNAT, multicast and other
 *   special ranges are refused, unless an administrator listed that host as allowed;
 * - the connection uses the addresses that were checked (the check runs inside the socket's own DNS
 *   lookup, so there is no second lookup an attacker could change);
 * - no proxies, no redirects, a 10 second timeout and at most 64 KiB of response are read.
 */
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP } from "node:net";

export interface OutboundPolicy {
  /** Allow plain http:// URLs (not recommended; for LAN servers without TLS). */
  allowHttp: boolean;
  /** Hostnames or IP addresses that may resolve to private addresses, e.g. a LAN ntfy server. */
  privateHosts: string[];
}

export const DEFAULT_POLICY: OutboundPolicy = { allowHttp: false, privateHosts: [] };

export interface HttpRequest {
  url: string;
  method?: "POST" | "GET";
  headers?: Record<string, string>;
  body?: string | Buffer;
}

export interface HttpResponse {
  status: number;
  body: string;
}

export type Transport = (req: HttpRequest) => Promise<HttpResponse>;

export class OutboundError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
    /** The receiving end says this destination no longer exists (e.g. an expired push subscription). */
    readonly gone = false,
  ) {
    super(message);
    this.name = "OutboundError";
  }
}

const blocked = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  blocked.addSubnet(net, prefix, "ipv4");
}
for (const [net, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b::", 96],
  ["64:ff9b:1::", 48],
  ["100::", 64],
  ["2001::", 32],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["fc00::", 7],
  ["fe80::", 10],
  ["fec0::", 10],
  ["ff00::", 8],
] as const) {
  blocked.addSubnet(net, prefix, "ipv6");
}

/** True for any address a notification must not be sent to by default. Unparseable input counts as private. */
export function isPrivateAddress(address: string): boolean {
  const a = address.replace(/^\[|\]$/g, "").toLowerCase();
  const family = isIP(a);
  if (family === 4) return blocked.check(a, "ipv4");
  if (family !== 6) return true;
  // IPv4-mapped IPv6 (::ffff:10.0.0.1, or the hex form ::ffff:a00:1 that URL parsing produces).
  const dotted = a.match(/^(?:0{0,4}:){0,5}:?ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (dotted) return isPrivateAddress(dotted[1]!);
  const hex = a.match(/^(?:0{0,4}:){0,5}:?ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hex) {
    const hi = parseInt(hex[1]!, 16);
    const lo = parseInt(hex[2]!, 16);
    return isPrivateAddress(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
  }
  return blocked.check(a, "ipv6");
}

/** Validate a URL against the policy without connecting. Returns an error message or null. */
export function checkUrl(raw: string, policy: OutboundPolicy): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return "Not a valid URL.";
  }
  if (url.protocol !== "https:" && !(url.protocol === "http:" && policy.allowHttp)) {
    return policy.allowHttp ? "Use an http:// or https:// URL." : "Use an https:// URL.";
  }
  if (url.username || url.password) return "Put credentials in the token field, not in the URL.";
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (isIP(host) && isPrivateAddress(host) && !allowedPrivate(host, policy)) {
    return "That address is on a private network. An administrator can allow it under Admin → Notifications.";
  }
  return null;
}

function allowedPrivate(host: string, policy: OutboundPolicy): boolean {
  const h = host.replace(/^\[|\]$/g, "").toLowerCase();
  return policy.privateHosts.some((p) => p.trim().toLowerCase().replace(/^\[|\]$/g, "") === h);
}

const PRIVATE_MESSAGE = "The destination resolves to a private network address. An administrator can allow this host under Admin → Notifications.";

/** The real transport. Tests inject a fake one instead. */
export function createSafeTransport(policy: OutboundPolicy, options: { timeoutMs?: number; maxBytes?: number } = {}): Transport {
  const timeoutMs = options.timeoutMs ?? 10_000;
  const maxBytes = options.maxBytes ?? 64 * 1024;
  return (req) =>
    new Promise<HttpResponse>((resolve, reject) => {
      const problem = checkUrl(req.url, policy);
      if (problem) return reject(new OutboundError(problem, false));
      const url = new URL(req.url);
      const host = url.hostname.replace(/^\[|\]$/g, "");
      const mayBePrivate = allowedPrivate(host, policy);

      const lookup = (hostname: string, opts: { all?: boolean }, cb: (...args: unknown[]) => void) => {
        dnsLookup(hostname, { all: true, verbatim: true }, (err, addresses: LookupAddress[]) => {
          if (err) return cb(err);
          if (!mayBePrivate && addresses.some((a) => isPrivateAddress(a.address))) return cb(new OutboundError(PRIVATE_MESSAGE, false));
          if (opts.all) return cb(null, addresses);
          const first = addresses[0];
          if (!first) return cb(new OutboundError("The host has no addresses.", true));
          cb(null, first.address, first.family);
        });
      };

      const lib = url.protocol === "https:" ? https : http;
      const body = req.body === undefined ? undefined : typeof req.body === "string" ? Buffer.from(req.body, "utf8") : req.body;
      const request = lib.request(
        url,
        {
          method: req.method ?? "POST",
          headers: { "user-agent": "CertForge", ...(body ? { "content-length": String(body.length) } : {}), ...req.headers },
          // Not shared: a pooled socket could skip the address check above.
          agent: false,
          lookup: lookup as never,
          timeout: timeoutMs,
        },
        (res) => {
          const chunks: Buffer[] = [];
          let size = 0;
          res.on("data", (chunk: Buffer) => {
            size += chunk.length;
            if (size <= maxBytes) chunks.push(chunk);
            else res.destroy();
          });
          res.on("close", () => resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString("utf8") }));
          res.on("error", () => resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString("utf8") }));
        },
      );
      request.on("timeout", () => request.destroy(new OutboundError("The destination did not answer within 10 seconds.", true)));
      request.on("error", (error) => {
        if (error instanceof OutboundError) return reject(error);
        const code = (error as NodeJS.ErrnoException).code ?? "";
        const permanent = ["ENOTFOUND", "ERR_TLS_CERT_ALTNAME_INVALID", "CERT_HAS_EXPIRED", "DEPTH_ZERO_SELF_SIGNED_CERT", "SELF_SIGNED_CERT_IN_CHAIN", "UNABLE_TO_VERIFY_LEAF_SIGNATURE"].includes(code);
        reject(new OutboundError(code === "ENOTFOUND" ? "That host name does not exist." : `Could not connect (${code || error.message}).`, !permanent));
      });
      request.end(body);
    });
}

/** Turn a non-2xx answer into an OutboundError: 429 and 5xx are worth retrying, other 4xx are not. */
export function expectOk(res: HttpResponse, who: string): void {
  if (res.status >= 200 && res.status < 300) return;
  const detail = res.body.trim().slice(0, 160).replace(/\s+/g, " ");
  throw new OutboundError(`${who} answered HTTP ${res.status}${detail ? `: ${detail}` : ""}`, res.status === 429 || res.status >= 500);
}
