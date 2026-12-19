When a user says "the network is down," you need a repeatable way to find out which layer is broken and where. Cisco IOS XE gives you a small set of tools that answer most questions: show commands for state, logs for history, ping and traceroute for reachability, and packet capture for proof of what is actually on the wire.

## Work bottom up

A reliable approach is to confirm each layer before moving up:

1. **Physical / Layer 1** - is the interface up, are there errors?
2. **Data link / Layer 2** - is the port in the right VLAN, is the MAC address learned, is the trunk carrying the VLAN?
3. **Network / Layer 3** - does the host have the right IP, mask, and gateway, is ARP resolving, is there a route?
4. Only then look at upper-layer services such as DNS or the application.

## Interface state

```text
SW1# show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
Vlan20                 10.20.0.1       YES NVRAM  up                    up
GigabitEthernet1/0/5   unassigned      YES unset  down                  down
GigabitEthernet1/0/6   unassigned      YES unset  administratively down down
GigabitEthernet1/0/7   unassigned      YES unset  up                    up
```

| Status / Protocol | Meaning |
|---|---|
| up / up | Working at Layers 1 and 2 |
| administratively down / down | Someone typed `shutdown` |
| down / down | No link: cable, far end off, speed mismatch, bad optic |
| up / down | Layer 1 is fine but Layer 2 is not (encapsulation or keepalive problem on a serial or routed link) |

On switches, `show interfaces status` adds VLAN, duplex, speed, and states like `err-disabled` and `notconnect`:

```text
SW1# show interfaces status
Port      Name         Status       Vlan  Duplex  Speed Type
Gi1/0/5   PRINTER-3    notconnect   30    auto    auto  10/100/1000BaseTX
Gi1/0/8   CONF-RM      err-disabled 20    auto    auto  10/100/1000BaseTX
Gi1/0/9   PC-118       connected    20    a-half  a-100 10/100/1000BaseTX
```

`err-disabled` means a protection feature (BPDU guard, port security, and so on) shut the port; `show interfaces status err-disabled` and the log tell you which. The `a-half` on Gi1/0/9 is a warning sign: autonegotiation settled on half duplex, which usually means the other end is hard-coded.

## Interface counters

`show interfaces` gives the error counters:

```text
GigabitEthernet1/0/9 is up, line protocol is up (connected)
  Full-duplex, 100Mb/s, media type is 10/100/1000BaseTX
  ...
     2101 input errors, 1987 CRC, 0 frame, 0 overrun, 0 ignored
     0 output errors, 0 collisions, 1 interface resets
     0 late collision, 0 deferred
```

| Counter rising | Likely cause |
|---|---|
| CRC / input errors | Bad cable, connector, or interference; or a duplex mismatch seen from the full-duplex side |
| Runts | Duplex mismatch or faulty NIC |
| Late collisions | Duplex mismatch seen from the half-duplex side, or cable too long |
| Output drops | Congestion: more traffic than the link or queue can hold |

Clear the counters with `clear counters`, wait, and check again; old errors from last month are not evidence.

## Layer 2 tables

- `show vlan brief` - is the access port in the VLAN you expect?
- `show interfaces trunk` - is the VLAN allowed and active on the trunk, and do the native VLANs match?
- `show mac address-table address 0050.56aa.1234` or `... interface Gi1/0/9` - has the switch learned the host on the expected port and VLAN?

If the MAC address shows up on the wrong port or VLAN, you have found a cabling or VLAN problem without touching Layer 3.

## Layer 3 checks

- `show ip arp` (on the gateway) shows whether the host's IP maps to a MAC. An entry of `Incomplete` means ARP requests went out with no reply.
- `show ip route 10.40.0.0` confirms there is a route and which next hop is used.

## Logs

The log is the device's memory of what happened, so check it early.

```text
SW1# show logging | include Gi1/0/8
*Dec 18 09:14:02.331: %SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port Gi1/0/8
 with BPDU Guard enabled. Disabling port.
*Dec 18 09:14:02.332: %PM-4-ERR_DISABLE: bpduguard error detected on Gi1/0/8,
 putting Gi1/0/8 in err-disable state
```

Messages follow the format `%FACILITY-SEVERITY-MNEMONIC`. Severity runs from 0 (emergencies) to 7 (debugging); lower numbers are more serious. `%LINK-3-UPDOWN` and `%LINEPROTO-5-UPDOWN` record interface changes, which are often the first clue to a flapping link. Accurate timestamps need NTP, otherwise correlating logs across devices is guesswork.

## Ping and extended ping

Cisco ping prints one character per probe:

| Character | Meaning |
|---|---|
| `!` | Echo reply received |
| `.` | Timed out, no reply |
| `U` | Destination unreachable received from a router |
| `Q` | Source quench (rare) |
| `M` | Could not fragment (DF bit set, packet too big) |
| `&` | Packet lifetime exceeded |
| `?` | Unknown packet type |

A first ping that starts with `.!!!!` is normal: the first packet was lost while ARP resolved.

By default, a router sources a ping from the exit interface. **Extended ping** lets you choose the source, size, count, and DF bit, which matters when testing whether a remote network has a route back to a specific LAN:

```text
R1# ping 10.40.0.10 source GigabitEthernet0/0/1 repeat 5 size 1500 df-bit
Type escape sequence to abort.
Sending 5, 1500-byte ICMP Echos to 10.40.0.10, timeout is 2 seconds:
Packet sent with a source address of 10.10.0.1
Packet sent with the DF bit set
M.M.M
Success rate is 0 percent (0/5)
```

The `M` results show that somewhere along the path the MTU is below 1500 and the packet could not be fragmented. Typing `ping` with no arguments starts the interactive extended ping dialog.

## Traceroute

Traceroute sends probes with increasing TTL values and lists each router that returns a "time exceeded" message.

```text
R1# traceroute 10.40.0.10 numeric
  1 10.0.12.2 1 msec 1 msec 1 msec
  2 10.0.23.3 2 msec 1 msec 2 msec
  3  *  *  *
  4  *  *  *
```

Hop 2 answered and hop 3 did not. Either the next router has no route to the destination or back to the source, an ACL is dropping the probes or the replies, or the device is configured not to send ICMP. `!H` (host unreachable), `!N` (network unreachable), and `!A` (administratively prohibited) in the output are explicit unreachables from a router.

## Packet capture

When you need to see the actual frames, use Embedded Packet Capture (EPC) on IOS XE or a SPAN port feeding Wireshark.

```text
monitor capture CAP1 interface GigabitEthernet1/0/9 both
monitor capture CAP1 match any
monitor capture CAP1 start
monitor capture CAP1 stop
show monitor capture CAP1 buffer brief
```

```text
  1   0.000000 00:50:56:aa:20:50 -> ff:ff:ff:ff:ff:ff ARP 64 Who has 10.20.0.1? Tell 10.20.0.50
  2   1.001245 00:50:56:aa:20:50 -> ff:ff:ff:ff:ff:ff ARP 64 Who has 10.20.0.1? Tell 10.20.0.50
  3   2.002311 00:50:56:aa:20:50 -> ff:ff:ff:ff:ff:ff ARP 64 Who has 10.20.0.1? Tell 10.20.0.50
```

The brief view lists ARP frames by MAC address, since ARP has no IP header. (An `ipv4` match filter would not capture ARP at all, which is why `match any` is used here.) Repeated ARP requests for the gateway with no reply point to a Layer 2 problem between the host and the gateway: wrong VLAN, trunk not carrying the VLAN, or the gateway SVI down. Similarly, a TCP SYN answered by an RST tells you the server is reachable but nothing is listening on that port, while a SYN with no answer suggests a filter or routing problem.

## Exam tips

- `administratively down` is always a `shutdown` command, never a cable.
- CRC errors on one side and late collisions on the other is the classic duplex mismatch signature.
- `U` in ping means a router actively replied with unreachable; `.` means silence. They point to different causes.
- Use extended ping with a source interface to test the return path to a LAN, not just the link address.
- Traceroute stars after a certain hop locate the problem near the first silent hop, but probes may simply be filtered.
