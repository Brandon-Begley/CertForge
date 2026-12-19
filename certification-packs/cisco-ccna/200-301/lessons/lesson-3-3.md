Open Shortest Path First (OSPF) is the link-state routing protocol you are most likely to meet in enterprise networks. For the CCNA you configure it in a single area (area 0) for IPv4 with OSPFv2 and for IPv6 with OSPFv3, and you need to understand how routers become neighbors, how the router ID is chosen, and how network type changes DR/BDR behavior.

## How OSPF works in one paragraph

Each router discovers neighbors with Hello packets, forms adjacencies, and exchanges link-state advertisements (LSAs) describing its links. Every router in the area builds the same link-state database (LSDB) and runs the shortest path first (Dijkstra) algorithm to compute the lowest-cost path to each prefix. The metric is **cost**, calculated as reference bandwidth divided by interface bandwidth. The default reference bandwidth is 100 Mbps, so FastEthernet, GigabitEthernet, and faster links all get cost 1 unless you raise it with `auto-cost reference-bandwidth` (in Mbps) on every router. OSPF Hellos go to multicast `224.0.0.5` (all OSPF routers) and DR/BDR traffic to `224.0.0.6`; the IPv6 equivalents are `FF02::5` and `FF02::6`.

## Configuring OSPFv2

There are two ways to enable OSPFv2 on interfaces. Both are valid and you may see either in an exhibit.

```text
R1(config)# router ospf 1
R1(config-router)# router-id 1.1.1.1
R1(config-router)# network 10.0.12.0 0.0.0.3 area 0
R1(config-router)# network 192.168.10.0 0.0.0.255 area 0
R1(config-router)# passive-interface GigabitEthernet0/0/2
```

```text
R1(config)# interface GigabitEthernet0/0/1
R1(config-if)# ip ospf 1 area 0
```

The `network` command uses a **wildcard mask** and matches interfaces whose primary address falls inside the range; it does not define which prefix is advertised. The interface's real subnet is advertised. The process ID (1 here) is locally significant, so neighbors do not need the same number.

`passive-interface` stops Hellos on an interface (typically a user LAN) while still advertising its subnet. Making a link toward another router passive prevents the adjacency entirely.

## Configuring OSPFv3

The classic IOS XE syntax enables OSPFv3 per interface:

```text
R1(config)# ipv6 unicast-routing
R1(config)# ipv6 router ospf 1
R1(config-rtr)# router-id 1.1.1.1
R1(config-rtr)# exit
R1(config)# interface GigabitEthernet0/0/1
R1(config-if)# ipv6 ospf 1 area 0
```

Newer releases also support the address-family form (`router ospfv3 1`, then `ospfv3 1 ipv6 area 0` on interfaces); the behavior is the same. Key differences from OSPFv2:

- There is no `network` command; interfaces are enabled directly.
- Neighbors talk using **link-local** addresses, so OSPFv3 routes show `FE80::` next hops.
- The router ID is still a 32-bit dotted-decimal value. If the router has no IPv4 address on any interface, OSPFv3 cannot pick one automatically and you must configure `router-id`.
- `ipv6 unicast-routing` must be on.

## Router ID (3.3.d)

Every OSPF router needs a unique router ID (RID). It is chosen once, when the process starts, in this order:

1. The value configured with `router-id`.
2. The highest IPv4 address on an **up** loopback interface.
3. The highest IPv4 address on any other up interface.

Changing the router ID or adding a loopback later does not take effect until the process restarts with `clear ip ospf process` (or a reload). Duplicate router IDs prevent correct operation and produce log messages such as `%OSPF-4-DUP_RTRID_NBR`.

## Neighbor adjacencies (3.3.a)

Two routers on the same link become neighbors only if these items match in their Hellos:

| Must match | Notes |
|---|---|
| Area ID | Both interfaces in area 0 |
| Subnet and mask | Interfaces must be in the same subnet; the mask itself is compared only on broadcast and other multi-access network types, not on point-to-point |
| Hello and dead timers | Defaults 10 s and 40 s on broadcast and point-to-point |
| Stub area flag | Both or neither |
| Authentication | Outside this objective's scope |
| Unique router IDs | Duplicate RIDs break the adjacency |

Two other conditions cause problems after Hellos succeed:

- **MTU mismatch**: neighbors stall in `EXSTART` or `EXCHANGE` because database description packets are rejected.
- **Mismatched network types** (one side broadcast, the other point-to-point): neighbors can reach `FULL` but routes fail to install correctly because the LSAs disagree about the link.

### Neighbor states

| State | Meaning |
|---|---|
| Down | No Hellos received recently |
| Init | A Hello was received, but it did not list this router's RID |
| 2-Way | Each router sees itself in the other's Hello; DR/BDR election happens here |
| ExStart | Master/slave chosen for database exchange |
| Exchange | Database description (DBD) packets exchanged |
| Loading | Missing LSAs requested and received |
| Full | Databases synchronized; adjacency complete |

Being stuck in `INIT` often means Hellos arrive in one direction only (for example an ACL blocking multicast on one side).

## Network types: point-to-point vs broadcast

### Broadcast and DR/BDR selection (3.3.c)

Ethernet interfaces default to the **broadcast** network type. On a shared segment, OSPF elects a designated router (DR) and backup designated router (BDR) to reduce the number of full adjacencies. Every router becomes `FULL` with the DR and BDR; routers that are neither (DROTHERs) stay in `2WAY` with each other, which is normal.

Election rules:

1. Highest interface OSPF priority wins (default 1, range 0 to 255). Priority 0 means the router can never be DR or BDR.
2. Tie: highest router ID wins.
3. The election is **not preemptive**. A new router with a higher priority does not take over until the current DR and BDR fail or OSPF is restarted on the segment.

```text
R1(config)# interface GigabitEthernet0/0/0
R1(config-if)# ip ospf priority 200
```

### Point-to-point (3.3.b)

On a link with exactly two routers, a DR adds nothing. Setting the network type to point-to-point skips the election and the wait timer, so adjacencies form faster:

```text
R1(config-if)# ip ospf network point-to-point
```

Both ends should use the same network type. Serial links running HDLC or PPP are point-to-point by default.

## Verification

```text
R1# show ip ospf neighbor

Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           1   FULL/DR         00:00:36    10.0.123.2      GigabitEthernet0/0/0
3.3.3.3           1   2WAY/DROTHER    00:00:31    10.0.123.3      GigabitEthernet0/0/0
5.5.5.5           1   FULL/BDR        00:00:34    10.0.123.5      GigabitEthernet0/0/0
4.4.4.4           0   FULL/  -        00:00:38    10.0.14.2       GigabitEthernet0/0/1
```

Reading it: on Gi0/0/0, a broadcast segment, 2.2.2.2 is the DR, 5.5.5.5 is the BDR, and 3.3.3.3 is a DROTHER. Because R1 is only 2WAY with 3.3.3.3 (if R1 were DR or BDR it would be FULL with everyone), R1 is also a DROTHER. On Gi0/0/1 the `FULL/  -` state with priority 0 shows a point-to-point network type, with no DR or BDR.

```text
R1# show ip ospf interface brief
Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C
Gi0/0/1      1     0               10.0.14.1/30       1     P2P   1/1
Gi0/0/0      1     0               10.0.123.1/24      1     DROTH 2/3
```

`F/C` is full adjacencies over total neighbors. Other useful commands: `show ip ospf interface Gi0/0/0` (timers, priority, network type, DR and BDR), `show ip protocols` (router ID, networks, passive interfaces), `show ip route ospf`, and for IPv6 `show ipv6 ospf neighbor` and `show ipv6 route ospf`.

## Exam tips

- Process IDs do not need to match between neighbors; area, subnet, timers, and stub flag do.
- DROTHER to DROTHER in `2WAY` is normal on a broadcast segment, not a fault.
- DR/BDR election is non-preemptive; priority 0 means never DR or BDR.
- A new `router-id` or loopback only takes effect after `clear ip ospf process`.
- Neighbors stuck in EXSTART/EXCHANGE point to an MTU mismatch.
- OSPFv3 needs a manual router ID on a router with no IPv4 addresses, and its routes use link-local next hops.
