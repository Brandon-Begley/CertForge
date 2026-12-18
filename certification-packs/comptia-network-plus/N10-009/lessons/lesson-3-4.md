Almost every connection starts with three quiet services: something hands the host an address, something translates names into addresses, and something keeps clocks in agreement. When DHCP, DNS, or time sync breaks, users see "the network is down" even though every cable is fine.

## Dynamic addressing

### DHCP for IPv4

The Dynamic Host Configuration Protocol assigns IPv4 addresses and settings automatically. Servers listen on **UDP 67** and clients on **UDP 68**. The basic exchange is often remembered as **DORA**:

1. **Discover**: the client broadcasts looking for a server.
2. **Offer**: a server offers an address and settings.
3. **Request**: the client requests the offered address.
4. **Acknowledge**: the server confirms the lease.

Key configuration concepts:

| Concept | Meaning |
|---|---|
| Scope | The range of addresses a server can hand out for a subnet, plus its settings |
| Exclusions | Addresses inside the scope that the server must never assign (for example, ones set statically on printers) |
| Reservation | A specific address always given to a specific client, usually matched by MAC address |
| Lease time | How long a client may use the address before it must renew |
| Options | Extra settings delivered with the address |

Common DHCP options:

| Option | Provides |
|---|---|
| 3 | Default gateway (router) |
| 6 | DNS server addresses |
| 15 | Domain name |
| 42 | NTP server addresses |
| 51 | Lease time |

Clients normally try to renew at half of the lease time. Short leases suit busy guest networks where devices come and go; longer leases reduce DHCP traffic on stable networks.

### DHCP relay (IP helper)

DHCP Discover messages are broadcasts, and routers do not forward broadcasts. When the DHCP server lives on a different subnet, the router interface facing the clients is configured as a **DHCP relay agent**, often with a command such as `ip helper-address`. The relay receives the broadcast and forwards it as unicast to the server, including information about which subnet the request came from so the server picks the right scope.

A classic symptom of a missing relay: clients on a new VLAN receive APIPA addresses in `169.254.0.0/16`.

### IPv6: SLAAC and DHCPv6

IPv6 hosts can configure themselves without a DHCP server using **stateless address autoconfiguration (SLAAC)**:

- Routers send **Router Advertisements (RAs)** containing the network prefix (normally a `/64`).
- The host builds its own interface ID, either from its MAC address using **EUI-64** or randomly for privacy.
- The host checks the address is unique using **duplicate address detection**.

Flags in the RA tell hosts whether to also use **DHCPv6**: stateful DHCPv6 assigns addresses (like IPv4 DHCP), while stateless DHCPv6 supplies only extra information such as DNS servers. DHCPv6 uses UDP 546 (client) and 547 (server).

## Name resolution

### DNS basics

The Domain Name System translates names to addresses and back. DNS uses **port 53**, over UDP for most queries and TCP for zone transfers and large responses.

Common record types:

| Record | Purpose | Example use |
|---|---|---|
| A | Maps a name to an IPv4 address | `www` to `203.0.113.10` |
| AAAA | Maps a name to an IPv6 address | `www` to `2001:db8::10` |
| CNAME | Alias pointing one name at another name | `shop` is an alias for `www` |
| MX | Mail server for a domain, with a preference value | Lower preference number is tried first |
| TXT | Arbitrary text; used for SPF, domain verification, and similar | Email sender policy |
| NS | Name servers authoritative for a zone | Delegation to a child zone |
| PTR | Maps an address back to a name | Reverse lookups |
| SOA | Start of authority; zone serial number and timers | One per zone |

A CNAME cannot coexist with other records at the same name, which is why the bare domain (zone apex) usually cannot be a CNAME.

### Zones and server roles

- **Forward zone**: name-to-address lookups (A, AAAA, and so on).
- **Reverse zone**: address-to-name lookups using PTR records. IPv4 reverse zones live under `in-addr.arpa`; IPv6 reverse zones live under `ip6.arpa`.
- **Authoritative answer**: comes from a server that holds the zone.
- **Non-authoritative answer**: comes from a server that obtained it elsewhere, usually from cache.
- **Primary server**: holds the writable copy of the zone.
- **Secondary server**: holds a read-only copy received through **zone transfers** from the primary.
- **Recursive resolver**: accepts a client's query and does all the work of asking root, top-level domain, and authoritative servers on the client's behalf, then caches the result.

Each cached record keeps its **TTL** (time to live), which controls how long resolvers may cache it. Lowering a TTL before a planned change helps the change take effect quickly.

### Securing DNS

| Technology | What it protects | How |
|---|---|---|
| DNSSEC | Integrity and authenticity of answers | Digital signatures on records, verified by resolvers; it does **not** encrypt |
| DNS over TLS (DoT) | Privacy of queries in transit | Wraps DNS in TLS on TCP port 853 |
| DNS over HTTPS (DoH) | Privacy of queries in transit | Sends DNS inside HTTPS on port 443, blending with web traffic |

DNSSEC stops forged answers; DoT and DoH stop eavesdropping. They solve different problems and can be used together.

### Hosts file

Before (or instead of) querying DNS, operating systems check a local **hosts file** that maps names to addresses. It is handy for testing but does not scale, and a tampered hosts file is a classic way to redirect a user to a malicious site.

## Time protocols

Accurate time matters for logs, certificates, authentication protocols such as Kerberos, and correlating events across devices.

| Protocol | Key points |
|---|---|
| NTP | Network Time Protocol, **UDP 123**. Organizes sources in **strata**: stratum 0 is the reference clock (such as GPS), stratum 1 servers attach directly to it, and each hop adds one. Typical accuracy is milliseconds. |
| PTP | Precision Time Protocol (IEEE 1588). Aims for sub-microsecond accuracy, often using hardware timestamping in NICs and switches. Used in finance, industrial control, broadcast, and telecom. |
| NTS | Network Time Security. Adds cryptographic authentication to NTP so clients can verify time came from a legitimate server, using a TLS-based key exchange. |

## Exam tips

- Clients on a remote subnet that get `169.254.x.x` addresses usually mean a missing DHCP relay or unreachable server.
- A reservation ties an address to a client; an exclusion keeps an address out of the pool entirely.
- AAAA is IPv6, A is IPv4, PTR is reverse lookup, MX is mail, CNAME is an alias, NS delegates.
- DNSSEC provides integrity, not confidentiality; DoT (853) and DoH (443) provide confidentiality.
- SLAAC uses router advertisements and needs no DHCP server.
- NTP uses UDP 123; PTP is for much higher precision; NTS authenticates NTP.

## Check yourself

1. Which DNS record would you create so `mail.example.com` resolves to an IPv6 address?
**Answer:** An AAAA record.

2. A printer must always receive `10.1.1.50` from DHCP. What do you configure?
**Answer:** A DHCP reservation matching the printer's MAC address.

3. What does DNSSEC protect against, and what does it not provide?
**Answer:** It protects against forged or tampered DNS answers; it does not encrypt queries.

4. What do IPv6 hosts receive in a router advertisement that lets them use SLAAC?
**Answer:** The network prefix (and related flags), from which they build their own address.
