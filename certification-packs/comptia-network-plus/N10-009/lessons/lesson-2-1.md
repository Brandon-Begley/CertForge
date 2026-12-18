Routers decide where every packet goes next, so when traffic takes a strange path or never arrives, the cause is usually a routing decision. Knowing how routers learn routes and pick between them lets you predict their behavior instead of guessing.

## What a router actually does

A router connects separate IP networks. When a packet arrives, the router looks at the destination IP address, searches its **routing table** for the best matching entry, and forwards the packet out the interface (and toward the next-hop address) listed in that entry. If no entry matches and there is no default route, the packet is dropped.

Each routing table entry typically holds:

- The destination network and prefix length, such as `10.20.0.0/16`
- The next-hop address or the exit interface
- How the route was learned (connected, static, OSPF, and so on)
- The administrative distance and metric used to rank it

## Static routing

A **static route** is typed in by an administrator. It never changes unless someone edits it.

- **Pros:** predictable, no protocol overhead, nothing advertised to neighbors, easy to read.
- **Cons:** does not adapt when a link fails, and becomes a chore to maintain as the network grows.

A special static route is the **default route**, written `0.0.0.0/0` in IPv4 (`::/0` in IPv6). It matches every destination and is used only when nothing more specific exists. Branch offices often use a single default route pointing at the headquarters or ISP router.

```text
ip route 192.168.50.0 255.255.255.0 10.0.0.2
ip route 0.0.0.0 0.0.0.0 203.0.113.1
```

The first line sends traffic for one remote LAN to `10.0.0.2`. The second is a default route toward an ISP.

## Dynamic routing

With dynamic routing, routers run a protocol that shares reachability information with neighbors and recalculates paths automatically when something changes. The time it takes all routers to agree on the new topology is called **convergence**.

### The three you need to know

| Protocol | Type | Metric basis | Scope | Notes |
|---|---|---|---|---|
| OSPF | Link state | Cost (derived from interface bandwidth) | Interior (within one organization) | Open standard; uses areas, with area 0 as the backbone |
| EIGRP | Advanced distance vector (often called hybrid) | Composite, mainly bandwidth and delay by default | Interior | Developed by Cisco; fast convergence thanks to precomputed backup routes |
| BGP | Path vector | Path attributes (such as AS path length) and policy | Exterior (between autonomous systems) | The routing protocol of the internet; runs over TCP port 179 |

### OSPF in a little more depth

Open Shortest Path First routers flood **link-state advertisements** so each router builds an identical map of the area. Every router then runs the shortest path first (Dijkstra) algorithm on that map. Large OSPF networks are divided into **areas** to limit how far updates travel; every other area must connect to **area 0**. OSPF is a good choice in a multivendor environment because it is an open standard.

### EIGRP in a little more depth

Enhanced Interior Gateway Routing Protocol routers share routes with neighbors rather than full maps. EIGRP keeps a **successor** (best route) and, when possible, a **feasible successor** (a loop-free backup), so it can switch to the backup almost instantly when the primary fails.

### BGP in a little more depth

Border Gateway Protocol connects **autonomous systems** (AS), each identified by an AS number. ISPs and large enterprises with multiple internet providers use it. BGP is less about finding the fastest path and more about **policy**: which routes you accept, which you advertise, and which provider you prefer. Sessions between different AS numbers are external BGP (eBGP); sessions inside one AS are internal BGP (iBGP).

## How a router chooses a route

A router may learn several routes to the same place. It ranks them in a fixed order:

1. **Longest prefix match first.** The most specific route wins, regardless of how it was learned. A `/24` beats a `/16`, which beats `/0`.
2. **Administrative distance (AD) second.** If two sources offer the *same* prefix, the router trusts the source with the lower AD.
3. **Metric last.** If the same protocol offers several paths to the same prefix, the lowest metric wins. Equal metrics may be load-balanced.

### Common default administrative distances (Cisco)

| Route source | AD |
|---|---|
| Directly connected | 0 |
| Static | 1 |
| External BGP | 20 |
| Internal EIGRP | 90 |
| OSPF | 110 |
| RIP | 120 |
| External EIGRP | 170 |
| Internal BGP | 200 |

A useful trick: a **floating static route** is a static route configured with an AD higher than the dynamic protocol (for example, 115 when OSPF is in use). It stays hidden while OSPF works and appears only if the OSPF route disappears, which makes it a cheap backup path.

## Address translation

### NAT

**Network Address Translation** rewrites IP addresses as packets cross a router or firewall. It lets privately addressed hosts (such as `10.x.x.x` or `192.168.x.x`) reach the internet.

- **Static NAT:** one private address always maps to one public address. Useful for a server that must be reachable from outside.
- **Dynamic NAT:** private addresses borrow from a pool of public addresses.

### PAT

**Port Address Translation**, also called NAT overload, lets many inside hosts share a single public address. The device tracks each session by changing the source port number and remembering the mapping. Nearly every home router and most small business firewalls use PAT.

## First Hop Redundancy Protocols

Hosts are usually configured with a single default gateway. If that router fails, hosts lose access to everything off their subnet. A **First Hop Redundancy Protocol (FHRP)** fixes this by letting two or more routers share a **virtual IP address (VIP)** and a virtual MAC address.

- Hosts point their default gateway at the VIP.
- One router is active and answers for the VIP; another stands by.
- If the active router fails, the standby takes over the VIP, and hosts never notice.

| FHRP | Notes |
|---|---|
| HSRP | Cisco proprietary; uses active and standby roles |
| VRRP | Open standard; uses master (also called active) and backup roles |

## Subinterfaces

A **subinterface** is a logical interface carved out of one physical router interface, such as `GigabitEthernet0/1.10`. Each subinterface is tied to a VLAN with 802.1Q tagging and given its own IP address, which becomes the default gateway for that VLAN. This design, nicknamed **router on a stick**, lets one physical link to a switch trunk route traffic between many VLANs.

```text
interface GigabitEthernet0/1.10
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
```

## Exam tips

- Remember the order: longest prefix match, then administrative distance, then metric. Many questions hinge on a more specific route beating a "more trusted" one.
- Memorize the key AD values: 0, 1, 20, 90, 110, 120, 170, 200.
- OSPF is link state and open; EIGRP is advanced distance vector and Cisco-originated; BGP is path vector and used between autonomous systems.
- PAT lets many hosts share one public IP by tracking port numbers; static NAT is one-to-one.
- If a scenario mentions hosts losing their gateway when one router fails, the answer is an FHRP with a virtual IP.
- Subinterfaces plus 802.1Q equal router on a stick for inter-VLAN routing.

## Check yourself

1. A router has an OSPF route to `172.16.0.0/16` and a static route to `172.16.5.0/24`. Which route does it use for a packet to `172.16.5.9`?
**Answer:** The static `/24`, because longest prefix match is checked before administrative distance.

2. What is the default administrative distance of OSPF?
**Answer:** 110.

3. Which protocol exchanges routes between autonomous systems on the internet?
**Answer:** BGP.

4. What do hosts use as their default gateway when an FHRP is deployed?
**Answer:** The virtual IP address shared by the routers in the group.
