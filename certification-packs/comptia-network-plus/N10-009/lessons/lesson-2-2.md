Switches carry almost every packet on a LAN, and most "the network is down" tickets in an office trace back to a switch port setting. Getting VLANs, trunks, and spanning tree right keeps traffic separated, fast, and loop free.

## VLANs: one switch, many networks

A **virtual LAN (VLAN)** splits one physical switch into several separate Layer 2 broadcast domains. Devices in VLAN 10 cannot talk directly to devices in VLAN 20; traffic between them must be routed.

Why use VLANs?

- **Security:** keep guest, staff, and management traffic apart.
- **Performance:** smaller broadcast domains mean less broadcast noise.
- **Flexibility:** group users by role instead of by which switch they plug into.

### The VLAN database

Each switch keeps a **VLAN database**, a list of VLAN IDs and names it knows about. Usable IDs run from 1 to 4094 (0 and 4095 are reserved). VLAN 1 is the **default VLAN**: every port starts there, and it cannot be deleted. Many organizations move user traffic off VLAN 1 as a security habit.

### Switch virtual interfaces

A **switch virtual interface (SVI)** is a logical Layer 3 interface for a VLAN, such as `interface vlan 10`. You use an SVI to:

- Give a Layer 2 switch a management IP address.
- On a Layer 3 (multilayer) switch, act as the default gateway for that VLAN and route between VLANs without an external router.

```text
interface vlan 10
 ip address 192.168.10.1 255.255.255.0
 no shutdown
```

## Access ports and trunk ports

| Port type | Carries | Tagging | Typical connection |
|---|---|---|---|
| Access | One data VLAN (plus an optional voice VLAN) | Frames leave untagged | PCs, printers, IP phones |
| Trunk | Many VLANs | 802.1Q tags identify each VLAN | Switch to switch, switch to router or AP |

### 802.1Q tagging

**IEEE 802.1Q** inserts a 4-byte tag into the Ethernet frame header. The tag includes a 12-bit VLAN ID, which is why there are 4096 possible values. The receiving switch reads the tag, places the frame in the correct VLAN, and strips the tag before sending it out an access port.

### The native VLAN

On an 802.1Q trunk, one VLAN is sent **untagged**: the **native VLAN** (VLAN 1 by default). Both ends of the trunk must agree on the native VLAN; a mismatch leaks traffic between VLANs and generates warnings. A common hardening step is to set the native VLAN to an unused VLAN ID.

### Voice VLAN

An IP phone often sits between the wall jack and a PC. A **voice VLAN** lets one access port carry two VLANs: the phone tags its own traffic into the voice VLAN, while the PC's traffic stays untagged in the data VLAN. This keeps voice separated so it can receive quality-of-service priority.

## Interface settings

### Speed and duplex

Ports can **autonegotiate** speed and duplex, or you can hard-code them. Full duplex sends and receives at the same time; half duplex takes turns. If one side is hard-coded to full duplex and the other is left on auto, the auto side often falls back to half duplex. The result is a **duplex mismatch**: the link works, but it is slow and shows late collisions and CRC errors. The fix is to configure both ends the same way, ideally both on auto.

### Link aggregation

**Link aggregation** bundles several physical links into one logical link for more bandwidth and redundancy. If one member link fails, traffic continues over the rest. The standards-based negotiation protocol is **LACP** (Link Aggregation Control Protocol), defined originally in IEEE 802.3ad and now maintained in 802.1AX. Cisco calls the bundle an EtherChannel; other vendors say port channel, LAG, or bond.

Key rules:

- Member ports should share the same speed, duplex, and VLAN settings.
- A single traffic flow normally uses one member link, so aggregation increases total capacity, not the speed of any single download.

### MTU and jumbo frames

The **maximum transmission unit (MTU)** is the largest payload a frame can carry. Standard Ethernet MTU is **1500 bytes**. **Jumbo frames** raise it, commonly to about 9000 bytes, to cut per-frame overhead for storage (iSCSI) and data center traffic. Every device along the path must support the larger MTU; a single device left at 1500 causes drops or fragmentation.

## Spanning Tree Protocol

Redundant links between switches are good for uptime, but Ethernet frames have no time-to-live field. Without protection, a broadcast can circle a loop forever, creating a **broadcast storm** that saturates the network and corrupts MAC address tables. **Spanning Tree Protocol (STP)**, IEEE 802.1D, prevents this by logically blocking redundant paths until they are needed.

### How STP builds the tree

1. Switches exchange **bridge protocol data units (BPDUs)**.
2. They elect a **root bridge**: the switch with the lowest **bridge ID** (priority, default 32768, followed by MAC address). Lower priority wins; ties go to the lowest MAC.
3. Every other switch picks one **root port**, its best path toward the root.
4. Each segment gets one **designated port**.
5. Any remaining port that would create a loop is put into a **blocking** state.

### Port states in classic STP

| State | Forwards frames? | Learns MACs? |
|---|---|---|
| Blocking | No | No |
| Listening | No | No |
| Learning | No | Yes |
| Forwarding | Yes | Yes |
| Disabled | No | No |

Classic STP can take 30 to 50 seconds to move a port to forwarding. **Rapid STP (802.1w)** converges much faster and is what most modern switches run.

### Practical STP tips

- Set the root bridge on purpose by lowering the priority on your core switch, rather than letting the oldest switch with the lowest MAC win.
- Use **PortFast** (or the vendor's edge-port equivalent) on access ports so end devices come up immediately.
- Pair PortFast with **BPDU guard**, which shuts down an access port if a switch is plugged into it.

## Exam tips

- Access ports carry one VLAN untagged; trunks carry many VLANs with 802.1Q tags, except the native VLAN, which is untagged.
- A native VLAN mismatch or a duplex mismatch both "sort of work," so watch for clues like slow transfers, CRC errors, or mismatch warnings.
- SVIs give a VLAN an IP address; on a multilayer switch they route between VLANs.
- STP elects the root bridge by lowest bridge ID; it exists to stop switching loops and broadcast storms.
- LACP is the open standard for link aggregation.
- Jumbo frames need end-to-end support; standard Ethernet MTU is 1500 bytes.

## Check yourself

1. Which IEEE standard defines VLAN tagging on trunk links?
**Answer:** 802.1Q.

2. Two switches have the same STP priority. Which becomes root bridge?
**Answer:** The one with the lower MAC address.

3. A file server on a gigabit port shows many late collisions and slow transfers. What should you check first?
**Answer:** A duplex mismatch between the server and the switch port.

4. What lets one access port carry traffic for both an IP phone and the PC behind it?
**Answer:** A voice VLAN configured alongside the data VLAN.
