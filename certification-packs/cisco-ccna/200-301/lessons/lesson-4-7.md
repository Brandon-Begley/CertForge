Most attacks that target a LAN start at an access port: someone plugs in a rogue DHCP server, poisons ARP caches, floods the switch with frames, advertises themselves as an IPv6 router, or connects an unauthorized device. Cisco Catalyst switches include features that stop each of these at Layer 2. This lesson covers DHCP snooping, Dynamic ARP Inspection (DAI), storm control, IPv6 RA guard, and port security, with IOS XE configuration for each.

## The trusted and untrusted idea

DHCP snooping and DAI both divide switch ports into two groups:

- **Trusted** ports face infrastructure you control: uplinks to distribution switches, routers, and the real DHCP server.
- **Untrusted** ports face end users. Every port is untrusted by default once the feature is enabled.

Messages that only servers or routers should send are allowed on trusted ports and checked or dropped on untrusted ones.

## DHCP snooping

A rogue DHCP server can hand clients a fake default gateway or DNS server and quietly sit in the middle of their traffic. DHCP snooping prevents this.

- On untrusted ports, the switch **drops DHCP server messages** (OFFER, ACK, NAK). Clients can still send DISCOVER and REQUEST.
- It checks that the client MAC address in a DHCP request matches the frame's source MAC.
- It builds a **binding table** of MAC address, IP address, VLAN, port, and lease time from successful exchanges. DAI and IP Source Guard use this table.
- An optional rate limit on untrusted ports stops DHCP starvation attacks; a port that exceeds the rate is err-disabled.

```text
SW1(config)# ip dhcp snooping
SW1(config)# ip dhcp snooping vlan 10,20
SW1(config)# no ip dhcp snooping information option
SW1(config)# interface GigabitEthernet1/0/48
SW1(config-if)# description Uplink to DIST1
SW1(config-if)# ip dhcp snooping trust
SW1(config-if)# interface range GigabitEthernet1/0/1 - 24
SW1(config-if-range)# ip dhcp snooping limit rate 15
```

Two details catch people out. First, snooping is not active until it is enabled both globally and for specific VLANs. Second, by default the switch inserts DHCP **option 82** into requests. If the DHCP server or relay does not expect it, the server may ignore the requests and clients get no address; `no ip dhcp snooping information option` disables the insertion.

Verify with `show ip dhcp snooping` and `show ip dhcp snooping binding`:

```text
SW1# show ip dhcp snooping binding
MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface
------------------  ---------------  ----------  -------------  ----  ---------------------
00:50:56:A1:22:10   10.10.10.51      85413       dhcp-snooping   10   GigabitEthernet1/0/5
00:50:56:A1:22:7C   10.10.20.33      86102       dhcp-snooping   20   GigabitEthernet1/0/12
Total number of bindings: 2
```

## Dynamic ARP Inspection

ARP has no authentication, so an attacker can send gratuitous ARP replies claiming to own the gateway's IP address. Victims update their caches and send traffic to the attacker (ARP poisoning, a man-in-the-middle attack).

DAI intercepts ARP packets on **untrusted** ports and checks the sender MAC and IP pair against the DHCP snooping binding table (or a manually configured ARP ACL for statically addressed hosts). If there is no matching binding, the ARP packet is dropped and logged. ARP on trusted ports is not inspected.

```text
SW1(config)# ip arp inspection vlan 10,20
SW1(config)# ip arp inspection validate src-mac dst-mac ip
SW1(config)# interface GigabitEthernet1/0/48
SW1(config-if)# ip arp inspection trust
```

- The optional `validate` checks compare MAC addresses in the Ethernet header with those in the ARP body, and reject invalid IPs such as 0.0.0.0 or broadcast.
- Untrusted ports have a default ARP rate limit of 15 packets per second; exceeding it err-disables the port.
- Because DAI depends on the binding table, enable DHCP snooping first. A host with a static IP will be blocked unless you add an ARP ACL for it.

`show ip arp inspection vlan 10` and `show ip arp inspection statistics` show forwarded and dropped counts.

## Storm control

A broadcast storm, caused by a loop or a faulty NIC, can consume all bandwidth and CPU on a LAN. **Storm control** measures broadcast, multicast, or unknown unicast traffic arriving on a port over one-second intervals and acts when it crosses a threshold.

```text
SW1(config)# interface GigabitEthernet1/0/5
SW1(config-if)# storm-control broadcast level 2.00 1.00
SW1(config-if)# storm-control multicast level pps 2k
SW1(config-if)# storm-control action trap
```

- The threshold can be a **percentage of bandwidth**, **bits per second** (`level bps`), or **packets per second** (`level pps`). An optional second value sets a falling threshold at which forwarding resumes.
- With no action configured, the switch simply **drops** the excess traffic of that type until the rate falls. `storm-control action shutdown` err-disables the port instead; `storm-control action trap` sends an SNMP trap.

Check with `show storm-control GigabitEthernet1/0/5`.

## IPv6 RA guard

IPv6 hosts learn their default gateway and prefix from **Router Advertisement (RA)** messages. A rogue device sending RAs can make itself the default gateway for every host on the segment. **RA guard** inspects RAs arriving on switch ports and blocks them on ports that should only have hosts attached.

```text
SW1(config)# ipv6 nd raguard policy HOST-PORTS
SW1(config-nd-raguard)# device-role host
SW1(config-nd-raguard)# exit
SW1(config)# interface range GigabitEthernet1/0/1 - 24
SW1(config-if-range)# ipv6 nd raguard attach-policy HOST-PORTS
```

A policy with `device-role host` drops all RAs received on the port; `device-role router` allows them, optionally with extra checks such as permitted prefixes. RA guard is the IPv6 counterpart of blocking rogue DHCP; a separate feature, DHCPv6 guard, handles rogue DHCPv6 servers.

## Port security

Port security limits which and how many MAC addresses may send traffic on a port. It stops unauthorized devices and MAC flooding attacks that try to overflow the switch's MAC address table.

```text
SW1(config)# interface GigabitEthernet1/0/5
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# switchport port-security
SW1(config-if)# switchport port-security maximum 2
SW1(config-if)# switchport port-security mac-address sticky
SW1(config-if)# switchport port-security violation restrict
```

- The port must be statically set to access (or trunk). Port security cannot be enabled on a port left in a dynamic DTP mode.
- Defaults: **maximum 1** MAC address, violation mode **shutdown**.
- **Sticky** learning converts dynamically learned addresses into entries in the running configuration. Save the configuration to keep them after a reload.

| Violation mode | Drops offending traffic | Logs / SNMP | Increments violation counter | Port state |
|---|---|---|---|---|
| **protect** | Yes | No | No | Stays up |
| **restrict** | Yes | Yes | Yes | Stays up |
| **shutdown** (default) | Yes | Yes | Yes | Err-disabled |

```text
SW1# show port-security interface GigabitEthernet1/0/7
Port Security              : Enabled
Port Status                : Secure-shutdown
Violation Mode             : Shutdown
Maximum MAC Addresses      : 1
Total MAC Addresses        : 1
Sticky MAC Addresses       : 1
Last Source Address:Vlan   : 00a3.d14f.9c02:10
Security Violation Count   : 1
```

A port in Secure-shutdown is err-disabled. Recover it with `shutdown` then `no shutdown` after removing the cause, or configure automatic recovery with `errdisable recovery cause psecure-violation`.

## Exam tips

- DHCP snooping must be enabled globally **and** per VLAN, and the uplink toward the real DHCP server must be trusted, or clients get no addresses.
- DAI depends on the DHCP snooping binding table. Statically addressed hosts need an ARP ACL or their ARP will be dropped.
- Port security violation modes: protect is silent, restrict logs and counts, shutdown err-disables. Default is shutdown with a maximum of one MAC.
- Storm control's default action is to drop excess traffic, not to shut the port down.
- RA guard blocks IPv6 Router Advertisements on host-facing ports; it does not affect DHCPv4.
- Err-disabled ports need `shutdown`/`no shutdown` or errdisable recovery to come back.
