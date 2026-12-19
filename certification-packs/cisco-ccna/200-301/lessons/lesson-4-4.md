When users say "the network is down," the real problem is very often that a name no longer resolves, resolves to the wrong address, or resolves to an address family the path cannot carry. A network engineer needs to know what each common DNS record type does, how to query it, and how a bad or missing record shows up as a symptom for web access, mail delivery or device management.

## How a name gets resolved

1. The client checks its own cache (and hosts file).
2. If there is no answer, it asks its configured **recursive resolver** (from DHCP or static configuration).
3. The resolver, if it has no cached answer, walks the hierarchy: root servers, then the top-level domain servers (for example `.com`), then the **authoritative** name servers for the zone.
4. The authoritative server returns the record, and the resolver caches it for the record's **TTL** (time to live) before returning it to the client.

Caching is why DNS changes are not instant. If a record had a TTL of 86400 seconds (one day), resolvers may keep handing out the old answer for up to a day after you change it.

## The record types you must know

| Record | Maps | Example |
|---|---|---|
| A | Hostname to IPv4 address | `www.corp.example. 300 IN A 203.0.113.80` |
| AAAA | Hostname to IPv6 address | `www.corp.example. 300 IN AAAA 2001:db8:80::80` |
| CNAME | Alias to a canonical name | `portal.corp.example. IN CNAME web01.corp.example.` |
| MX | Domain to its mail servers, with a preference | `corp.example. IN MX 10 mail1.corp.example.` |
| NS | Zone to its authoritative name servers | `corp.example. IN NS ns1.corp.example.` |
| PTR | IP address to hostname (reverse lookup) | `80.113.0.203.in-addr.arpa. IN PTR www.corp.example.` |

Key rules that cause real-world faults:

- **CNAME** must be the only record at that name. You cannot have a CNAME and an MX (or A) at the same name, which is why a CNAME is not allowed at the zone apex (`corp.example.` itself, which must have NS and SOA records). The CNAME's target must itself resolve, otherwise clients get no address.
- **MX** points to a hostname, never directly to an IP address, and that hostname should have an A and/or AAAA record (not a CNAME). The **lower preference value is preferred**: MX 10 is tried before MX 20.
- **NS** records in the parent zone delegate authority. If the parent lists a server that does not actually host the zone (a "lame delegation"), some lookups fail or time out.
- **PTR** records live in special reverse zones. For IPv4 the octets are reversed under `in-addr.arpa`; for IPv6 each hex digit (nibble) is reversed under `ip6.arpa`. Reverse zones are usually controlled by whoever owns the address block, often the ISP for public addresses.

## Query tools

From a workstation:

```
C:\> nslookup -type=mx corp.example
Server:  resolver1.corp.example
Address:  10.10.0.53

corp.example    MX preference = 10, mail exchanger = mail1.corp.example
corp.example    MX preference = 20, mail exchanger = mail2.corp.example
```

```
$ dig www.corp.example AAAA +short
2001:db8:80::80
$ dig -x 203.0.113.25 +short
mail1.corp.example.
$ dig @ns1.corp.example corp.example NS +norecurse
```

Querying the authoritative server directly (`dig @server` or `nslookup name server`) bypasses caches and tells you whether the zone data itself is correct. On Windows, `Resolve-DnsName` does the same job in PowerShell, and `ipconfig /flushdns` clears the client cache.

On IOS XE, the device itself can resolve names for `ping`, `ssh` and `copy` commands:

```
R1(config)# ip domain lookup
R1(config)# ip domain name corp.example
R1(config)# ip name-server 10.10.0.53 10.10.0.54
R1# ping web01
Translating "web01"...domain server (10.10.0.53) [OK]
Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 10.10.20.15, timeout is 2 seconds:
!!!!!
```

If you see `% Unrecognized host or address, or protocol not running`, the router either has `no ip domain lookup`, no `ip name-server`, cannot reach the server, or the record does not exist. The domain name is appended to short names, so `web01` becomes `web01.corp.example`.

## Diagnosing common problems

### Host or web application not reachable by name

- **Ping by IP works, by name fails**: a DNS problem, not a routing problem. Check the client's resolver settings, then query the record.
- **Name resolves to an old address**: record was changed but caches still hold the old value for the TTL. Lower TTLs before planned changes; flush the client cache.
- **Some users fine, others fail**: different resolvers (internal split DNS versus a public resolver), or one of two authoritative servers has stale data (check zone serial numbers on both NS servers).
- **Dual-stack clients slow or failing, IPv4-only clients fine**: an AAAA record exists but IPv6 to that address is broken. Clients typically prefer IPv6 and must fall back. Fix the IPv6 path or remove the AAAA record.
- **Alias does not resolve**: the CNAME points to a name that has no A/AAAA record, or there is a typo with or without the trailing dot (in zone files a name without the final dot gets the zone name appended, producing `web01.corp.example.corp.example`).

### Mail not arriving

- No MX record means sending servers fall back to the domain's A/AAAA record, which is usually not a mail server.
- The MX target has no A/AAAA record, or points to a CNAME.
- Preference values reversed, so mail goes to the backup server first.
- The sending mail server's public IP has no PTR record, or the PTR name does not resolve forward to the same IP. Many receiving servers reject or spam-flag mail from such senders.

### Management and logging

Missing PTR records make tools such as `traceroute`, syslog servers and SSH servers slow or show bare IPs, because they attempt reverse lookups and wait for a timeout. On IOS, `no ip domain lookup` stops a mistyped command from being treated as a hostname and hanging while the router tries to resolve it.

### Delegation problems

If `dig corp.example NS` at a public resolver returns servers that do not answer for the zone, or the registrar still lists retired name servers, the whole domain can fail intermittently. Compare the NS records at the parent (the TLD) with those inside the zone.

## Exam tips

- Ping by IP works but by name does not: suspect DNS before routing.
- MX targets are hostnames with A/AAAA records; lower preference wins.
- A CNAME cannot coexist with other records at the same name, and cannot sit at the zone apex.
- PTR records are reverse lookups in `in-addr.arpa` (IPv4 octets reversed) or `ip6.arpa` (IPv6 nibbles reversed); mail servers often require matching forward and reverse records.
- A stale answer after a change is usually TTL-based caching, not a broken server.
- A published AAAA record with a broken IPv6 path hurts dual-stack clients while IPv4-only clients work fine.
