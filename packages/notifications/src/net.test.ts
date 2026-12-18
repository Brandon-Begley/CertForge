import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { checkUrl, createSafeTransport, DEFAULT_POLICY, isPrivateAddress, OutboundError } from "./net";

describe("isPrivateAddress", () => {
  it.each([
    "127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.100.1.1", "0.0.0.0", "224.0.0.1",
    "::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:7f00:1", "::ffff:a00:1", "[::1]", "not-an-ip",
  ])("blocks %s", (a) => expect(isPrivateAddress(a)).toBe(true));
  it.each(["1.1.1.1", "8.8.8.8", "172.32.0.1", "100.128.0.1", "2606:4700:4700::1111", "::ffff:8.8.8.8"])("allows %s", (a) => expect(isPrivateAddress(a)).toBe(false));
});

describe("checkUrl", () => {
  it("requires https unless http is allowed", () => {
    expect(checkUrl("http://example.com/x", DEFAULT_POLICY)).toMatch(/https/);
    expect(checkUrl("http://example.com/x", { allowHttp: true, privateHosts: [] })).toBeNull();
    expect(checkUrl("ftp://example.com/x", { allowHttp: true, privateHosts: [] })).not.toBeNull();
  });
  it("refuses private IP literals and credentials in the URL", () => {
    expect(checkUrl("https://192.168.1.5/hook", DEFAULT_POLICY)).toMatch(/private network/);
    expect(checkUrl("https://[::ffff:127.0.0.1]/hook", DEFAULT_POLICY)).toMatch(/private network/);
    expect(checkUrl("https://user:pw@example.com/", DEFAULT_POLICY)).toMatch(/credentials/);
  });
  it("lets an administrator allow a private host", () => {
    expect(checkUrl("https://192.168.1.5/hook", { allowHttp: false, privateHosts: ["192.168.1.5"] })).toBeNull();
  });
});

describe("createSafeTransport", () => {
  it("refuses loopback by default and connects when the host is allowed", async () => {
    let received = "";
    const server = createServer((req, res) => {
      req.on("data", (c) => (received += c));
      req.on("end", () => res.writeHead(204).end());
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/hook`;
    try {
      await expect(createSafeTransport({ allowHttp: true, privateHosts: [] })({ url, body: "x" })).rejects.toBeInstanceOf(OutboundError);
      expect(received).toBe("");
      const res = await createSafeTransport({ allowHttp: true, privateHosts: ["127.0.0.1"] })({ url, body: "hello" });
      expect(res.status).toBe(204);
      expect(received).toBe("hello");
    } finally {
      server.close();
    }
  });

  it("refuses host names that resolve to private addresses", async () => {
    await expect(createSafeTransport({ allowHttp: true, privateHosts: [] })({ url: "http://localhost:9/x", body: "x" })).rejects.toThrow(/private network/);
  });

  it("does not follow redirects", async () => {
    const server = createServer((_, res) => res.writeHead(302, { location: "http://169.254.169.254/" }).end());
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
    try {
      const res = await createSafeTransport({ allowHttp: true, privateHosts: ["127.0.0.1"] })({ url, body: "x" });
      expect(res.status).toBe(302);
    } finally {
      server.close();
    }
  });
});
