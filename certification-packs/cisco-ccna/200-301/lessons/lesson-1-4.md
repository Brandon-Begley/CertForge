IPv6 removes the address shortage that drove so much IPv4 design, but it brings new habits: longer addresses with compression rules, several addresses per interface, and more than one way for a host to configure itself. When IPv6 connectivity fails, the cause is usually a mistyped or wrongly compressed address, a prefix that is not /64 where SLAAC needs one, or a router that is not sending Router Advertisements. This lesson covers address types, prefix sizing, modified EUI-64, and how to troubleshoot configuration and assignment.

## Writing IPv6 addresses

An IPv6 address is 128 bits written as eight groups (hextets) of four hexadecimal digits. Two rules shorten it:

1. **Leading zeros** in any hextet may be dropped: `0db8` becomes `db8`, `0000` becomes `0`.
2. **One run** of consecutive all-zero hextets may be replaced by `::`. It can be used only once per address, otherwise the length would be ambiguous.

| Full form | Compressed |
|---|---|
| 2001:0db8:0000:0000:0000:ff00:0042:8329 | 2001:db8::ff00:42:8329 |
| fe80:0000:0000:0000:0250:56ff:fea1:2b3c | fe80::250:56ff:fea1:2b3c |
| 2001:0db8:0000:0001:0000:0000:0000:0001 | 2001:db8:0:1::1 |

`2001:db8::1::5` is **invalid** because `::` appears twice. Trailing zeros are never removed: `2001:db8:a00::` cannot become `2001:db8:a::`.

## Unicast address types

| Type | Prefix | Scope and use |
|---|---|---|
| Global unicast (GUA) | 2000::/3 (addresses start with 2 or 3) | Publicly routable, the IPv6 equivalent of public IPv4 |
| Unique local (ULA) | fc00::/7 (in practice fd00::/8) | Private, not routed on the internet, similar to RFC 1918 |
| Link-local | fe80::/10 | Valid only on one link; every IPv6 interface has one; used for neighbour discovery and as the next hop in routing |
| Loopback | ::1/128 | The local host |
| Unspecified | ::/128 | "No address yet", used as a source during address configuration |

Multicast (ff00::/8) replaces broadcast. Useful groups are ff02::1 (all nodes on the link), ff02::2 (all routers on the link), and solicited-node multicast ff02::1:ffXX:XXXX, which Neighbor Discovery uses instead of ARP broadcasts. Anycast addresses use the unicast format but are assigned to several devices; traffic reaches the nearest one.

## Prefix sizing

A typical GUA is divided into three parts:

```
| Global routing prefix | Subnet ID | Interface ID |
|       48 bits         | 16 bits   |   64 bits    |
```

- Providers commonly assign a **/48** to a site (sometimes a /56 to a small site or home).
- A /48 leaves 16 bits for subnet IDs: 65,536 /64 subnets.
- Every LAN segment should be a **/64**. SLAAC and modified EUI-64 assume a 64-bit interface ID and do not work with longer prefixes.
- Point-to-point router links may use **/127** (RFC 6164) to avoid certain neighbour-cache attacks; a /64 also works.
- A /128 identifies a single address, such as a loopback.

Subnetting example: from 2001:db8:acad::/48, the first four /64 subnets are 2001:db8:acad:0::/64, 2001:db8:acad:1::/64, 2001:db8:acad:2::/64 and 2001:db8:acad:3::/64. Only the fourth hextet changes.

## Modified EUI-64

Modified EUI-64 builds a 64-bit interface ID from a 48-bit MAC address:

1. Split the MAC in half.
2. Insert `FFFE` in the middle.
3. Invert the seventh bit (the universal/local bit) of the first byte.

Example with MAC `0050.56a1.2b3c`:

| Step | Result |
|---|---|
| Split | 0050.56 / a1.2b3c |
| Insert FFFE | 0050:56ff:fea1:2b3c |
| First byte 00 = 0000 0000; flip bit 7 | 0000 0010 = 02 |
| Interface ID | 0250:56ff:fea1:2b3c |

With prefix 2001:db8:acad:10::/64 the address is 2001:db8:acad:10:250:56ff:fea1:2b3c. A quick way to flip the bit: the second hex digit changes by 2. 00 becomes 02, 0c becomes 0e, 02 becomes 00, a4 becomes a6.

Cisco routers use EUI-64 to build their own link-local addresses by default, and you can request it for a global address:

```
R1(config)# ipv6 unicast-routing
R1(config)# interface GigabitEthernet0/0/0
R1(config-if)# ipv6 address 2001:db8:acad:10::/64 eui-64
R1(config-if)# no shutdown

R1# show ipv6 interface brief
GigabitEthernet0/0/0   [up/up]
    FE80::250:56FF:FEA1:2B3C
    2001:DB8:ACAD:10:250:56FF:FEA1:2B3C
```

Many operating systems (Windows, modern Linux, macOS) generate random or stable-privacy interface IDs for SLAAC instead of EUI-64, so do not expect a host's address to contain `ff:fe`.

## Ways to assign IPv6 addresses

| Method | How it works | Router flags in RA |
|---|---|---|
| Static | Typed manually: `ipv6 address 2001:db8:acad:10::1/64` | n/a |
| Static with EUI-64 | Prefix typed, interface ID from MAC | n/a |
| SLAAC | Host takes prefix from Router Advertisement, builds its own interface ID | A=1, M=0, O=0 |
| SLAAC + stateless DHCPv6 | SLAAC for the address, DHCPv6 for DNS and other options | A=1, O=1 |
| Stateful DHCPv6 | DHCPv6 server assigns the address and tracks it | M=1 |

A router interface can also be a client:

```
R2(config-if)# ipv6 address autoconfig      ! SLAAC
R2(config-if)# ipv6 address dhcp            ! DHCPv6 client
```

Before using any address, a host runs **Duplicate Address Detection (DAD)**: it sends a Neighbor Solicitation for its tentative address. If another device answers, the address is marked duplicate and not used. `show ipv6 interface` shows `[DUP]` beside such an address.

## Troubleshooting IPv6 addressing

Key commands: `show ipv6 interface brief`, `show ipv6 interface <int>`, `show ipv6 route`, `show ipv6 neighbors`, and `ping` / `traceroute` with IPv6 addresses. On hosts, `ipconfig` or `ip -6 addr`.

| Symptom | Likely cause |
|---|---|
| Hosts have only a link-local (fe80::) address | No Router Advertisements: `ipv6 unicast-routing` missing, interface has no global prefix, or RAs suppressed |
| SLAAC does not form an address | Prefix on the router interface is not /64 |
| Router has IPv6 addresses but does not forward IPv6 between interfaces | `ipv6 unicast-routing` not enabled |
| Address shows [DUP] | Duplicate address detected on the link |
| Static address rejected or wrong | Invalid compression (double `::`), typo in hex, wrong prefix length |
| Host has address but cannot leave subnet | No default route learned from RA, or wrong gateway configured statically |

Example exhibit:

```
R1# show running-config interface GigabitEthernet0/0/1
interface GigabitEthernet0/0/1
 ipv6 address 2001:DB8:ACAD:20::1/80
```

Hosts on this LAN will not complete SLAAC, because the advertised prefix is /80 and SLAAC requires /64. Change the prefix to /64.

Remember that IPv6 routing protocols and static routes often use the neighbour's **link-local** address as the next hop. When a link-local address is the next hop of a static route, the exit interface must also be specified, because the same fe80:: address could exist on every link.

## Exam tips

- `::` may appear only once; leading zeros may be dropped but trailing zeros may not.
- In modified EUI-64, insert FFFE in the middle and flip the seventh bit, so the second hex digit changes by 2.
- LAN subnets should be /64; SLAAC fails on other prefix lengths.
- Every IPv6-enabled interface has a link-local fe80:: address even when no global address is configured.
- Without `ipv6 unicast-routing`, a Cisco router will not route IPv6 or send Router Advertisements.
- 2000::/3 is global unicast, fc00::/7 is unique local, fe80::/10 is link-local, ff00::/8 is multicast; IPv6 has no broadcast.
