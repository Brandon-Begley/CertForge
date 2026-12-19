Redundant links between switches keep the network running when a cable fails, but at Layer 2 they also create loops. Ethernet frames have no TTL, so a broadcast caught in a loop circulates forever and can take down a whole site in seconds. Spanning Tree Protocol (STP) prevents this by blocking just enough ports to leave one loop-free path. Cisco's default on modern IOS XE switches is **Rapid PVST+**: Rapid Spanning Tree (IEEE 802.1w) run as a separate instance per VLAN.

## Bridge ID and the root bridge

Every switch has a **bridge ID (BID)** made of a priority and its MAC address. In PVST+ the priority field is split: 4 bits of configurable priority plus a 12-bit **system ID extension** equal to the VLAN number. So the default priority of 32768 appears as 32778 in VLAN 10. Priority can only be set in multiples of 4096.

The switch with the **lowest** BID becomes the **root bridge** for that VLAN. Lowest priority wins; if priorities tie, the lowest MAC wins. Left to defaults, the oldest switch (lowest MAC) often becomes root, which is rarely what you want. Choose the root deliberately, typically the distribution or core switches:

```text
spanning-tree mode rapid-pvst
spanning-tree vlan 10,20 root primary      ! on DIST-1
spanning-tree vlan 10,20 root secondary    ! on DIST-2
```

`root primary` sets the priority to 24576, or lower if needed to beat the current root. `root secondary` sets 28672, so the switch takes over if the primary fails. You can also set a value directly with `spanning-tree vlan 10 priority 4096`. Because there is a separate instance per VLAN, you can make DIST-1 the root for some VLANs and DIST-2 for others to use both uplinks.

## Choosing port roles

After the root is elected, each switch works out port roles using **path cost**, the sum of port costs toward the root. With the classic short method:

| Link speed | Cost |
|---|---|
| 10 Mbps | 100 |
| 100 Mbps | 19 |
| 1 Gbps | 4 |
| 10 Gbps | 2 |

(The `spanning-tree pathcost method long` command, and the default on some IOS XE releases and platforms, uses larger 32-bit values instead, such as 20,000 for 1 Gbps and 2,000 for 10 Gbps; `show spanning-tree summary` tells you which method is in use. CCNA questions normally state or assume the short values above.)

| Role | Description |
|---|---|
| **Root port** | On each non-root switch, the one port with the best path to the root. Forwards. |
| **Designated port** | On each segment, the port that offers the best path to the root. All ports on the root bridge are designated. Forwards. |
| **Alternate port** | Receives a better BPDU from another switch; a backup path to the root. Discards. |
| **Backup port** | Receives a better BPDU from another port on the same switch (shared segment). Discards. Rare today. |
| **Disabled** | Administratively down or not part of STP. |

When costs tie, the tie-breakers run in this order: lowest root path cost, then lowest neighbor (sender) bridge ID, then lowest neighbor port priority (default 128), then lowest neighbor port number.

## Port states

Rapid PVST+ has only three states:

| State | Learns MACs | Forwards frames |
|---|---|---|
| Discarding | No | No |
| Learning | Yes | No |
| Forwarding | Yes | Yes |

Classic 802.1D had blocking, listening, learning, and forwarding and took 30 to 50 seconds to converge. RSTP converges in about a second on point-to-point links using a proposal/agreement handshake, and an alternate port can move straight to forwarding if the root port fails.

## Reading the output

```text
DIST-2# show spanning-tree vlan 10

VLAN0010
  Spanning tree enabled protocol rstp
  Root ID    Priority    24586
             Address     a0b4.3911.0200
             Cost        2
             Port        49 (TenGigabitEthernet1/1/1)
  Bridge ID  Priority    28682  (priority 28672 sys-id-ext 10)
             Address     a0b4.3911.0500

Interface           Role Sts Cost      Prio.Nbr Type
------------------- ---- --- --------- -------- ----------------------
Te1/1/1             Root FWD 2         128.49   P2p
Te1/1/2             Desg FWD 2         128.50   P2p
Gi1/0/10            Desg FWD 4         128.10   P2p Edge
```

This switch is not the root (it has a root port). The root's priority is 24586 = 24576 + VLAN 10, which matches `root primary`. `Sts` shows the state, `Role` the role, and `Edge` marks a PortFast port.

## PortFast

Ports connected to end hosts should not wait for STP. **PortFast** makes an access port go straight to forwarding and marks it as an edge port, so link flaps on it do not trigger topology changes that flush MAC tables.

```text
interface GigabitEthernet1/0/10
 spanning-tree portfast              ! one port
!
spanning-tree portfast default       ! all access ports, global
```

Use `spanning-tree portfast trunk` only on a trunk to a host such as a hypervisor or AP. Never enable PortFast on links to other switches.

## Protection features

| Feature | Where | Trigger | Action |
|---|---|---|---|
| **BPDU guard** | Edge (PortFast) ports | Any BPDU received | Port goes err-disabled |
| **Root guard** | Designated ports facing switches that must never become root | Superior BPDU received | Port goes root-inconsistent (discarding); recovers by itself when superior BPDUs stop |
| **Loop guard** | Root and alternate ports on switch-to-switch links | BPDUs stop arriving (for example, a unidirectional link) | Port goes loop-inconsistent (discarding) instead of becoming designated; recovers when BPDUs return |

```text
interface GigabitEthernet1/0/10
 spanning-tree bpduguard enable
!
spanning-tree portfast bpduguard default   ! BPDU guard on all PortFast ports
!
interface TenGigabitEthernet1/1/3
 spanning-tree guard root
!
interface TenGigabitEthernet1/1/1
 spanning-tree guard loop
```

A port err-disabled by BPDU guard stays down until you run `shutdown` then `no shutdown`, or until `errdisable recovery cause bpduguard` brings it back after the recovery interval. Remove the offending switch first, or the port will shut again.

Root guard and loop guard cannot both be enabled on the same port; they protect different port roles.

## Exam tips

- Lowest bridge ID wins root. Priority goes in steps of 4096, and the displayed value includes the VLAN number.
- Every non-root switch has exactly one root port per VLAN; the root bridge has none.
- Rapid PVST+ states are discarding, learning, forwarding. "Blocking" and "listening" belong to legacy 802.1D.
- BPDU guard err-disables; root guard and loop guard put the port in an inconsistent (discarding) state that clears on its own.
- `root primary` and `root secondary` are macros that set the priority once; they do not keep adjusting if another switch later advertises a lower priority.
