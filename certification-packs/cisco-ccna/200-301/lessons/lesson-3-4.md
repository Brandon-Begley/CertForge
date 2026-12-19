Hosts usually have a single default gateway address. If the router behind that address fails, every host on the subnet loses off-subnet connectivity, even if a second router sits on the same VLAN. First Hop Redundancy Protocols (FHRPs) solve this by letting two or more routers share a **virtual IP address** and **virtual MAC address** that hosts use as their gateway. For the CCNA you need to read the output of HSRP and VRRP and say which router is forwarding, which is backing it up, and what will happen when something changes.

## The common idea

- Routers in the same FHRP **group** agree on one virtual IP (VIP), for example `10.1.10.1`.
- One router actively answers ARP for the VIP with the group's virtual MAC and forwards traffic sent to it.
- Another router (or several) monitors it through periodic hello or advertisement messages.
- If the forwarding router stops sending messages, a backup takes over the same VIP and virtual MAC. Hosts keep their gateway setting and their ARP cache entry is still valid, so failover is transparent.
- The new forwarder sends a gratuitous ARP so switches update their MAC address tables.

## HSRP and VRRP side by side

| Feature | HSRP | VRRP |
|---|---|---|
| Standard | Cisco proprietary | Open standard (VRRPv3, RFC 5798) |
| Role names | Active / Standby (others Listen) | Master / Backup |
| Default priority | 100 | 100 (255 if the router owns the VIP) |
| Preemption default | **Disabled** | **Enabled** |
| Timers (default) | Hello 3 s, hold 10 s | Advertisement 1 s; master down interval 3 x advertisement plus a skew time (about 3.6 s at priority 100) |
| Transport | UDP 1985; v1 to 224.0.0.2, v2 to 224.0.0.102 | IP protocol 112 to 224.0.0.18 (IPv6: FF02::12) |
| IPv4 virtual MAC | v1: `0000.0C07.ACxx`; v2: `0000.0C9F.Fxxx` | `0000.5E00.01xx` |
| Groups | v1: 0 to 255; v2: 0 to 4095 | 1 to 255 |
| IPv6 | HSRP version 2 only | VRRPv3 |
| VIP can equal a real interface IP | No | Yes (that router becomes owner, priority 255) |

The `xx` or `xxx` in each MAC is the group number in hexadecimal. HSRPv1 group 10 uses `0000.0C07.AC0A`; VRRP group 10 uses `0000.5E00.010A`. Recognising these prefixes lets you identify the protocol and group from an ARP table alone.

## Election rules

Both protocols elect the forwarding router the same way:

1. Highest priority wins.
2. On a tie, the highest IP address on the interface wins.

The important difference is **preemption**. If preemption is disabled, a router that comes online with a higher priority does not take over; it waits as standby until the current active router fails. HSRP needs `standby <group> preempt` for the higher-priority router to reclaim the role. VRRP preempts by default.

## Reading HSRP output

```text
R1# show standby brief
                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Gi0/0/0     10   110 P Active  local           10.1.10.3       10.1.10.1
Gi0/0/0.20  20   90    Standby 10.1.20.3       local           10.1.20.1
```

What this tells you:

- In group 10, R1 has priority 110, preemption enabled, and is **Active**. The standby router is 10.1.10.3. Hosts in VLAN 10 using gateway 10.1.10.1 are sending traffic through R1.
- In group 20, R1 has priority 90 with no preemption and is **Standby**. 10.1.20.3 is active. This is a typical design that splits VLANs between two routers to share load.

The detailed view adds timers, MAC addresses, and tracking:

```text
R1# show standby GigabitEthernet0/0/0 10
GigabitEthernet0/0/0 - Group 10
  State is Active
    4 state changes, last state change 00:18:02
  Virtual IP address is 10.1.10.1
  Active virtual MAC address is 0000.0c07.ac0a (MAC In Use)
    Local virtual MAC address is 0000.0c07.ac0a (v1 default)
  Hello time 3 sec, hold time 10 sec
    Next hello sent in 0.896 secs
  Preemption enabled
  Active router is local
  Standby router is 10.1.10.3, priority 100 (expires in 8.704 sec)
  Priority 110 (configured 110)
    Track object 1 state Up decrement 20
  Group name is "hsrp-Gi0/0/0-10" (default)
```

The tracking line matters for scenario questions. If object 1 (perhaps the WAN interface line protocol) goes down, R1's priority drops from 110 to 90. The standby router at 100 is now higher, and if it has preemption enabled it becomes active. If the standby router does **not** have preemption, nothing changes until R1 fails completely, even though R1 can no longer reach the WAN.

### HSRP states

`Initial` → `Learn` (no VIP known yet) → `Listen` (knows the VIP, is neither active nor standby) → `Speak` (taking part in the election) → `Standby` or `Active`. In a group of three routers, the third normally sits in `Listen`.

## Reading VRRP output

On IOS XE, VRRPv3 is configured after `fhrp version vrrp v3`:

```text
interface GigabitEthernet0/0/0
 ip address 10.1.10.2 255.255.255.0
 vrrp 10 address-family ipv4
  priority 120
  address 10.1.10.1 primary
```

```text
R1# show vrrp brief
  Interface          Grp  A-F Pri  Time Own Pre State   Master addr/Group addr
  Gi0/0/0             10 IPv4 120     0  N   Y  MASTER  10.1.10.2(local) 10.1.10.1
```

R1 is **Master** for group 10 with priority 120, preemption on (`Pre Y`), and it does not own the VIP (`Own N`). On the peer, the same line would show `BACKUP` and list 10.1.10.2 as the master address.

## Interpreting problem states

| What you see | Likely meaning |
|---|---|
| Both routers show **Active** (HSRP) or **Master** (VRRP) for the same group | They cannot hear each other: VLAN mismatch, trunk not carrying the VLAN, ACL blocking the multicast, or different group numbers or versions |
| Standby router field shows `unknown` | No peer heard; this router is alone in the group |
| Higher-priority router stays Standby after recovering | HSRP preemption not configured on it |
| Different VIPs configured in the same group | Misconfiguration; routers log a VIP conflict and hosts may use the wrong gateway |
| Frequent state changes | Unstable link or hello/hold timers set too aggressively |
| Host gateway is the physical address of one router instead of the VIP | Hosts get no redundancy, even though the FHRP looks healthy |

Remember that the FHRP only protects the gateway. If the active router stays up but its uplink fails, traffic is still sent to it unless object tracking lowers its priority and the peer preempts.

## Exam tips

- HSRP preemption is off by default; VRRP preemption is on. Many "why didn't it fail back" questions hinge on this.
- Highest priority wins, then highest interface IP. Default priority is 100 for both protocols.
- Learn the virtual MAC prefixes: `0000.0C07.AC` (HSRPv1), `0000.0C9F.F` (HSRPv2), `0000.5E00.01` (VRRP IPv4).
- Two routers both claiming Active or Master means they are not exchanging hellos, not that load sharing is working.
- A tracked object only lowers priority; the peer still needs preemption to take over.
- HSRP uses Active/Standby terms; VRRP uses Master/Backup. Mixing the terms is a common distractor.
