Once the cables and ports are healthy, many outages come from the logic running on top of them: switching loops, hosts in the wrong VLAN, blocked traffic, missing routes, or bad IP settings. These problems often look identical to a user ("nothing works"), so knowing the telltale signs of each one saves a lot of time.

## Switching issues

### Spanning Tree Protocol (STP)

Redundant links between switches are good for resilience but dangerous at Layer 2. Ethernet frames have no time-to-live field, so a broadcast caught in a loop circulates forever. STP prevents this by logically blocking redundant paths.

**Network loops.** Without working STP, a loop causes a **broadcast storm**: switch CPU spikes, MAC address tables flap as the same address is seen on different ports, and the network grinds to a halt. Typical causes include someone connecting two wall jacks together, a rogue unmanaged switch, or STP being disabled. Fixes include finding and removing the looping link, keeping STP enabled everywhere, and using protections such as BPDU guard on access ports.

**Root bridge selection.** STP elects one switch as the root bridge, and every other switch calculates its best path toward it. The switch with the **lowest bridge ID** wins. The bridge ID combines a configurable priority (default 32768) with the switch's MAC address, so if nobody sets priorities, the switch with the lowest MAC address wins. That might be a small access switch at the edge, which can force traffic along poor paths. The fix is to deliberately set a lower priority on the core or distribution switch you want as root.

**Port roles.**

| Role | Purpose |
|------|---------|
| Root port | A non-root switch's best path toward the root bridge (one per non-root switch) |
| Designated port | The forwarding port on each network segment |
| Blocked (alternate/backup) port | A redundant path held in reserve to prevent a loop |

**Port states.** Classic 802.1D STP moves a port through these states:

| State | Forwards frames? | Learns MAC addresses? |
|-------|------------------|-----------------------|
| Blocking | No | No |
| Listening | No | No |
| Learning | No | Yes |
| Forwarding | Yes | Yes |
| Disabled | No | No (administratively off) |

Classic STP can take around 30 to 50 seconds to bring a port to forwarding. A host that gets no DHCP address right after boot may simply be waiting on STP. Rapid STP (802.1w) converges much faster, and features such as PortFast let access ports skip the listening and learning delay.

### Incorrect VLAN assignment

A port placed in the wrong VLAN puts the device on the wrong subnet. Classic symptoms:

- The device receives an IP address from the wrong DHCP scope, or no address at all.
- It can reach some resources but not the ones it needs.
- A trunk does not carry a VLAN because that VLAN is missing from the allowed list, or the native VLAN differs between the two ends.

Check with commands such as:

```
show vlan brief
show interfaces trunk
show interfaces gigabitEthernet1/0/5 switchport
```

Fix by assigning the correct access VLAN, or adding the VLAN to the trunk's allowed list.

### Access control lists (ACLs)

ACLs on routers, Layer 3 switches, and firewalls filter traffic by address, protocol, and port. Typical mistakes:

- Rules processed top-down, where an earlier, broader **deny** matches before the intended **permit**.
- The **implicit deny** at the end of most ACLs silently dropping anything not explicitly allowed.
- Applying the ACL to the wrong interface or direction (inbound versus outbound).

Symptoms are very specific: one service or subnet fails while everything else works. Review hit counters on the rules and firewall logs to see what is matching.

## Route selection

### Routing table

Routers forward packets based on their routing table. When more than one route matches a destination, the router picks the **most specific match** (longest prefix). If prefix lengths are equal but the routes come from different sources, the router prefers the source it trusts more (administrative distance), then the lower metric within a protocol.

Common problems:

- A missing route, so traffic to a remote subnet is dropped or sent the wrong way.
- An overly specific static route overriding the dynamic route you expected.
- Asymmetric or looping routes; `traceroute` showing the same hops repeating is a strong hint of a routing loop.

```
show ip route
ip route show          (Linux)
route print            (Windows)
```

### Default routes

The default route (`0.0.0.0/0`) catches any destination not otherwise listed. If it is missing, internal networks may work while internet access fails. If it points to the wrong next hop, traffic leaves through an unintended path or nowhere at all.

## Addressing issues

### Address pool exhaustion

A DHCP scope has a finite number of leases. When the pool is full, new clients cannot get an address. On Windows and many other systems, such a client typically self-assigns an APIPA address in `169.254.0.0/16` and can only talk to other devices on the local link. Causes include an undersized scope, long lease times in a busy guest area, or a rogue device grabbing many addresses. Fixes include enlarging the scope (or subnet), shortening lease times, and removing stale reservations.

### Incorrect default gateway

A host with the wrong gateway can reach devices on its own subnet but nothing beyond it. Test it:

```
ipconfig /all          (Windows)
ip route               (Linux)
ping 192.168.10.1
```

If the gateway address is unreachable or belongs to another subnet, correct the static setting or the DHCP option that hands it out.

### Incorrect IP address

**Duplicate IP address.** Two devices with the same address cause intermittent connectivity for both, as other devices' ARP caches flip between two MAC addresses. Operating systems often warn about an address conflict. Use `arp -a` and switch MAC address tables to track down the second device, then fix the static assignment or add a DHCP reservation or exclusion.

**Incorrect subnet mask.** A wrong mask makes a host misjudge what is local. For example, a host at `192.168.10.50` with mask `255.255.0.0` believes `192.168.20.0` addresses are local and tries to ARP for them directly instead of using the gateway, so those connections fail. A mask that is too narrow has the opposite effect: the host sends traffic for some genuinely local neighbours to the gateway.

## Symptom quick reference

| Symptom | Likely cause | First check |
|---------|--------------|-------------|
| Whole network crawls, switch CPUs spike, link lights flash constantly | Layer 2 loop / broadcast storm | STP status, recently added cables or switches |
| Host has a `169.254.x.x` address | DHCP unreachable or pool exhausted | DHCP scope usage, VLAN, relay settings |
| Local subnet works, remote networks fail | Wrong or missing default gateway or route | `ipconfig /all`, routing table |
| One application blocked, everything else fine | ACL or firewall rule | Rule order, hit counts, logs |
| Device lands on the wrong subnet | Incorrect VLAN assignment | Switchport VLAN, trunk allowed list |
| Intermittent drops for two specific hosts | Duplicate IP address | ARP tables, conflict warnings |

## Exam tips

- STP elects the root bridge by **lowest bridge ID** (priority first, then MAC address).
- A host with a **169.254.x.x** address did not get a DHCP lease; think scope exhaustion, wrong VLAN, or a missing DHCP relay.
- "Can reach local devices but not remote ones" points to the **default gateway** or **subnet mask**.
- ACLs are processed **top-down** and usually end with an **implicit deny**.
- Routers prefer the **most specific (longest prefix)** matching route.
- MAC address flapping plus high broadcast traffic signals a **switching loop**.

## Check yourself

1. Users in a new guest area intermittently cannot connect, and failing devices show 169.254.x.x addresses. What is a likely cause?
**Answer:** The DHCP scope for that area is exhausted (or the devices cannot reach the DHCP server).

2. Which STP port state learns MAC addresses but does not yet forward frames?
**Answer:** Learning.

3. A PC can ping hosts on its own subnet but not its file server on another subnet. Other PCs on the subnet are fine. What should you check first?
**Answer:** The PC's default gateway and subnet mask settings.

4. Why might an old access switch accidentally become the STP root bridge?
**Answer:** If all priorities are left at the default, the switch with the lowest MAC address wins, regardless of how capable or well placed it is.
