Every forwarding decision a router makes comes from its routing table. If you can read `show ip route` and `show ipv6 route` quickly and correctly, you can predict where any packet will go, spot why traffic is taking the wrong path, and answer a large share of CCNA routing questions without touching a configuration.

## Anatomy of a routing table entry

Here is a trimmed IPv4 routing table from an IOS XE router:

```text
R1# show ip route
Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP
       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area
       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2
       E1 - OSPF external type 1, E2 - OSPF external type 2
       * - candidate default, U - per-user static route
       ...
Gateway of last resort is 203.0.113.1 to network 0.0.0.0

S*    0.0.0.0/0 [1/0] via 203.0.113.1
      10.0.0.0/8 is variably subnetted, 7 subnets, 5 masks
O        10.1.0.0/16 [110/3] via 10.0.12.2, 00:21:14, GigabitEthernet0/0/1
O        10.1.5.0/24 [110/2] via 10.0.13.2, 00:21:14, GigabitEthernet0/0/2
D        10.1.5.64/26 [90/3072] via 10.0.13.2, 00:05:02, GigabitEthernet0/0/2
C        10.0.12.0/30 is directly connected, GigabitEthernet0/0/1
L        10.0.12.1/32 is directly connected, GigabitEthernet0/0/1
C        10.0.13.0/30 is directly connected, GigabitEthernet0/0/2
L        10.0.13.1/32 is directly connected, GigabitEthernet0/0/2
      203.0.113.0/24 is variably subnetted, 2 subnets, 2 masks
C        203.0.113.0/29 is directly connected, GigabitEthernet0/0/0
L        203.0.113.2/32 is directly connected, GigabitEthernet0/0/0
```

Take the OSPF line apart field by field:

| Field | Example | Meaning |
|---|---|---|
| Route source code | `O` | How the route was learned (OSPF intra-area here) |
| Prefix / length | `10.1.0.0/16` | The destination network and how many bits must match |
| `[AD/metric]` | `[110/3]` | Administrative distance 110, OSPF cost 3 |
| Next hop | `via 10.0.12.2` | The neighbor the packet is handed to |
| Age | `00:21:14` | How long the route has been in the table |
| Exit interface | `GigabitEthernet0/0/1` | Where the packet leaves this router |

The parent line `10.0.0.0/8 is variably subnetted, 7 subnets, 5 masks` is only a heading. It is not a route and you never forward using it.

### Connected and local routes

When an interface comes up with an address, the router adds two entries: a `C` route for the whole subnet and an `L` route for the interface's own address as a /32 (or /128 in IPv6). The local route tells the router "packets to this exact address are for me". Both have administrative distance 0, so nothing overrides them.

## Step 1: longest prefix match

The router always chooses the **most specific matching prefix** first. Administrative distance and metric are only used to choose between entries for the *same* prefix and length.

Work through destination `10.1.5.70` using the table above:

| Entry | Matches 10.1.5.70? | Prefix length |
|---|---|---|
| 0.0.0.0/0 | Yes (matches everything) | 0 |
| 10.1.0.0/16 | Yes | 16 |
| 10.1.5.0/24 | Yes | 24 |
| 10.1.5.64/26 (covers .64 to .127) | Yes | 26 |

The /26 wins, so the packet goes to 10.0.13.2 out Gi0/0/2, even though it is an EIGRP route with a different AD from the OSPF entries. The AD values are never compared here because the prefixes are different.

For `10.1.5.200`, the /26 does not match (.200 is outside .64 to .127), so the /24 wins. For `10.1.9.9`, only the /16 and the default match, so the /16 wins. For `8.8.8.8`, only the default route matches.

A quick method for checking a match: find the block size of the mask in the interesting octet, list the subnet ranges, and see whether the destination falls inside.

## Step 2: administrative distance between sources

If two routing sources offer the **same prefix and length**, the router installs the one with the lowest administrative distance (AD). AD is a trustworthiness rating that is local to the router and is never advertised.

| Source | Default AD |
|---|---|
| Connected | 0 |
| Static | 1 |
| eBGP | 20 |
| EIGRP (internal) | 90 |
| OSPF | 110 |
| IS-IS | 115 |
| RIP | 120 |
| EIGRP external | 170 |
| iBGP | 200 |
| Unknown / unusable | 255 (never installed) |

So if both OSPF and EIGRP learn `172.16.40.0/24`, only the EIGRP route (90) appears in the table. The OSPF route stays in the OSPF database and becomes a candidate again only if the EIGRP route disappears. This behavior is the basis of the floating static route covered in the static routing lesson.

## Step 3: metric within one protocol

If one protocol has several paths to the same prefix, it compares its own metric and offers the lowest one. OSPF uses cost, EIGRP uses a composite metric based mainly on bandwidth and delay, and RIP uses hop count. Metrics from different protocols are not comparable, which is exactly why AD exists.

When two paths have the same prefix, the same source, and the same metric, the router can install both and load-share across them (equal-cost multipath). You will see two `via` lines under one prefix:

```text
O        10.50.0.0/24 [110/3] via 10.0.12.2, 00:02:11, GigabitEthernet0/0/1
                      [110/3] via 10.0.13.2, 00:02:11, GigabitEthernet0/0/2
```

## The default route and gateway of last resort

A default route (`0.0.0.0/0` or `::/0`) matches every destination with zero bits, so it is the least specific route possible and is used only when nothing else matches. The asterisk in `S*` marks it as the candidate default, and the header line `Gateway of last resort is 203.0.113.1 to network 0.0.0.0` confirms it has been selected. If the header says `Gateway of last resort is not set`, packets that match nothing are dropped and the router may send an ICMP unreachable back to the source.

A default route can come from a static route, from DHCP on an interface, or from a routing protocol. OSPF advertises one when a router is configured with `default-information originate`; on other routers it appears as `O*E2 0.0.0.0/0 [110/1]`.

## Reading the IPv6 table

The logic is identical for IPv6. The output is laid out with each route on two lines:

```text
R1# show ipv6 route
IPv6 Routing Table - default - 5 entries
Codes: C - Connected, L - Local, S - Static, O - OSPF Intra, OI - OSPF Inter ...
S   ::/0 [1/0]
     via 2001:DB8:FFFF::1
C   2001:DB8:12::/64 [0/0]
     via GigabitEthernet0/0/1, directly connected
L   2001:DB8:12::1/128 [0/0]
     via GigabitEthernet0/0/1, receive
O   2001:DB8:A::/64 [110/2]
     via FE80::2, GigabitEthernet0/0/1
L   FF00::/8 [0/0]
     via Null0, receive
```

Notice that OSPFv3 next hops are **link-local** addresses (`FE80::2`), always shown with an exit interface, because a link-local address is only meaningful on one link. The `FF00::/8` entry for multicast is created automatically.

## Checking a single destination

Rather than scanning the whole table, ask the router directly:

```text
R1# show ip route 10.1.5.70
Routing entry for 10.1.5.64/26
  Known via "eigrp 100", distance 90, metric 3072, type internal
  Last update from 10.0.13.2 on GigabitEthernet0/0/2, 00:05:40 ago
  Routing Descriptor Blocks:
  * 10.0.13.2, from 10.0.13.2, 00:05:40 ago, via GigabitEthernet0/0/2
```

`show ip route 10.1.5.70` performs the longest-match lookup for you and reports which entry would be used. Adding `longer-prefixes` after a prefix (for example `show ip route 10.1.0.0 255.255.0.0 longer-prefixes`) lists every more-specific route inside a block, which helps when you suspect an overlapping route is stealing traffic.

## Exam tips

- Always apply longest prefix match first. AD and metric only break ties between entries with exactly the same prefix and length.
- Lower AD wins between sources; lower metric wins within one source. Never compare an OSPF cost with an EIGRP metric.
- The first number in brackets is AD and the second is metric. Connected and static routes show `[0/0]` and `[1/0]` by default.
- A `/32` `L` entry is the router's own interface address, not a host route to another device.
- If the exhibit says "Gateway of last resort is not set", unmatched traffic is dropped.
- In IPv6 tables, dynamic routes point at link-local next hops; that is normal, not a misconfiguration.
