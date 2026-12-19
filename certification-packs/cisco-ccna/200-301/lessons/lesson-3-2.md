Static routes are simple to type and easy to get subtly wrong. A single wrong mask, a next hop on the wrong subnet, or a missing return route can break reachability while every interface looks healthy. This lesson covers the four kinds of static route the CCNA expects you to know (default, network, host, and floating) for both IPv4 and IPv6, and a repeatable way to troubleshoot them.

## Static route syntax

### IPv4

```text
ip route <destination> <mask> {next-hop-ip | exit-interface [next-hop-ip]} [admin-distance]
```

| Style | Example | Notes |
|---|---|---|
| Next hop only (recursive) | `ip route 10.20.0.0 255.255.0.0 10.0.12.2` | Router must look up 10.0.12.2 in its table to find the exit interface |
| Exit interface only | `ip route 10.20.0.0 255.255.0.0 Serial0/1/0` | Fine on point-to-point links; on Ethernet it relies on proxy ARP and is discouraged |
| Fully specified | `ip route 10.20.0.0 255.255.0.0 GigabitEthernet0/0/1 10.0.12.2` | Interface plus next hop; no recursion and no proxy ARP reliance |

### IPv6

IPv6 routing is off by default on IOS XE routers, so `ipv6 unicast-routing` must be configured first. Without it the router will accept IPv6 addresses on interfaces but will not forward IPv6 packets between them.

```text
ipv6 unicast-routing
ipv6 route <prefix>/<length> {next-hop | exit-interface [next-hop]} [admin-distance]
```

If the next hop is a **link-local** address, you must also give the exit interface, because the same `FE80::` address could exist on every link:

```text
ipv6 route 2001:DB8:20::/64 GigabitEthernet0/0/1 FE80::2
```

## The four route types

### Default route (3.2.a)

Matches any destination that has no more specific entry. Common on stub branches and edge routers facing an ISP.

```text
ip route 0.0.0.0 0.0.0.0 203.0.113.1
ipv6 route ::/0 2001:DB8:FFFF::1
```

Look for `S*` and "Gateway of last resort is 203.0.113.1" in `show ip route`.

### Network route (3.2.b)

Points to a specific subnet or summary, such as `ip route 192.168.40.0 255.255.255.0 10.0.12.2` or `ipv6 route 2001:DB8:40::/64 2001:DB8:12::2`. The destination and mask must describe a valid network: if you type `ip route 192.168.40.1 255.255.255.0 ...`, IOS rejects it with `%Inconsistent address and mask`. The more dangerous typo is a valid but wrong mask, such as /16 instead of /24, which IOS accepts and which can capture traffic meant for other subnets.

### Host route (3.2.c)

A route to one address, using a /32 mask in IPv4 or /128 in IPv6:

```text
ip route 10.99.1.10 255.255.255.255 10.0.13.2
ipv6 route 2001:DB8:99::10/128 2001:DB8:13::2
```

Host routes are used to steer traffic to a single server along a particular path, for example sending a monitoring server's traffic over a dedicated link. Because /32 is the longest possible match, a host route beats any network or default route that also covers that address.

### Floating static route (3.2.d)

A backup static route configured with an administrative distance **higher** than the primary route's AD. It "floats" out of the routing table until the primary disappears.

```text
! Primary path learned by OSPF (AD 110)
! Backup through a second ISP link, only used if OSPF loses the route
ip route 0.0.0.0 0.0.0.0 198.51.100.1 130
ipv6 route ::/0 2001:DB8:BBBB::1 130
```

Rules to remember:

- The floating route's AD must be greater than the primary's. To back up OSPF (110), choose something like 111 to 254. To back up another static route (AD 1), any value from 2 to 254 works.
- A floating route with AD equal to or lower than the primary is not floating at all: it will be installed and used (or shared, if equal and the same source).
- A static route stays in the table only while its next hop is resolvable or its exit interface is up. If the primary is a static route out an Ethernet interface whose link stays up while the far end fails, the primary will not be removed and the floating route never takes over. IP SLA tracking (outside the CCNA scope) is the usual fix.

## Troubleshooting method

When a static route "does not work", check these in order.

1. **Is the route in the table?** `show ip route static` or `show ipv6 route static`. A route that is configured but missing usually means the next hop is unreachable or the exit interface is down.
2. **Is it the route actually chosen?** Use `show ip route <destination>`. A more specific route, perhaps learned dynamically, may be winning by longest match.
3. **Is the destination and mask correct?** Compare the configured prefix with the real subnet.
4. **Is the next hop correct?** It must be an address on a directly connected subnet (or resolvable recursively) and belong to the neighbor, not to the local router.
5. **Is there a return route?** Traffic is two-way. The far router needs a route back to the source subnet.
6. **Is something else filtering?** ACLs or a down interface on the far side can look like a routing problem.

### Worked example

```text
R1# show running-config | include ip route
ip route 172.16.8.0 255.255.252.0 10.0.12.2
ip route 172.16.20.0 255.255.255.0 10.0.21.2

R1# show ip interface brief | exclude unassigned
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0/0   10.0.12.1       YES manual up                    up
GigabitEthernet0/0/1   10.0.13.1       YES manual up                    up

R1# show ip route static
      172.16.0.0/22 is subnetted, 1 subnets
S        172.16.8.0 [1/0] via 10.0.12.2
```

The second route to 172.16.20.0/24 is missing from the table. R1 has no interface in 10.0.21.0, so the next hop 10.0.21.2 cannot be resolved and IOS keeps the route out of the routing table. The administrator likely meant 10.0.12.2 or 10.0.13.2.

### IPv6-specific traps

| Symptom | Likely cause |
|---|---|
| `% Interface has to be specified for a link-local nexthop` | Link-local next hop typed without the exit interface |
| Static routes shown, but no IPv6 transit traffic | `ipv6 unicast-routing` missing |
| Route present but pings fail one way | Far router has no IPv6 route back to the source prefix |
| Wrong next hop | Typing the local router's own global address instead of the neighbor's |

### Checking a floating route

```text
R1# show running-config | include ip route 0.0.0.0
ip route 0.0.0.0 0.0.0.0 198.51.100.1 100

R1# show ip route | include 0.0.0.0
Gateway of last resort is 198.51.100.1 to network 0.0.0.0
S*    0.0.0.0/0 [100/0] via 198.51.100.1
```

The intent was for the static default to back up an OSPF-learned default (`O*E2`, AD 110). Because 100 is lower than 110, the "backup" is preferred and all internet traffic uses the backup link. Raising the AD above 110 fixes it.

## Verification commands

| Command | Purpose |
|---|---|
| `show ip route static` / `show ipv6 route static` | Static routes actually installed |
| `show running-config \| include ip route` | Static routes as configured, including any not installed |
| `show ip route 10.1.1.1` | Which entry a specific destination uses |
| `ping` / `traceroute` with `source` | Test the path from a particular interface so the return route is also tested |

## Exam tips

- A floating static route needs an AD higher than the route it backs up. Compare with the primary's AD, not with 1.
- If a configured static route is missing from `show ip route`, suspect an unreachable next hop or a down exit interface.
- Host routes use /32 (IPv4) or /128 (IPv6) and win by longest match over any covering route.
- IPv6 static routes to a link-local next hop must include the exit interface.
- When a ping fails, always ask whether the remote router has a route back to the source.
- On multi-access Ethernet, prefer a next-hop or fully specified route over an exit-interface-only route.
