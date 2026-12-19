"The user can't get on the network" very often comes down to an IPv4 address, mask or gateway that is wrong, or a DHCP lease that never arrived. To troubleshoot these quickly you need to subnet in your head, know which ranges are private, and recognise the symptoms of each kind of mistake. This lesson covers all three.

## IPv4 address structure

An IPv4 address is 32 bits, written as four decimal octets. The subnet mask (or prefix length, such as /26) marks how many leading bits are the network portion. The remaining bits identify the host.

For any subnet you should be able to find four values:

- **Network address**: all host bits 0. Cannot be assigned to a host.
- **Broadcast address**: all host bits 1. Cannot be assigned to a host.
- **First and last usable host**: network + 1 and broadcast - 1.
- **Usable hosts**: 2^h - 2, where h is the number of host bits. (/31 point-to-point links are the exception: RFC 3021 allows both addresses to be used.)

## Subnetting quickly: the block size method

Find the "interesting" octet (where the mask is not 255 or 0). The block size is 256 minus the mask value in that octet. Subnets start at multiples of the block size.

| Prefix | Mask | Block size (in octet) | Usable hosts |
|---|---|---|---|
| /24 | 255.255.255.0 | 256 | 254 |
| /25 | 255.255.255.128 | 128 | 126 |
| /26 | 255.255.255.192 | 64 | 62 |
| /27 | 255.255.255.224 | 32 | 30 |
| /28 | 255.255.255.240 | 16 | 14 |
| /29 | 255.255.255.248 | 8 | 6 |
| /30 | 255.255.255.252 | 4 | 2 |
| /22 | 255.255.252.0 | 4 (third octet) | 1022 |

Worked example: which subnet does 172.16.45.200/27 belong to?

- Block size: 256 - 224 = 32. Multiples of 32 in the fourth octet: 0, 32, 64, 96, 128, 160, 192, 224.
- 200 falls in the 192 block. Network 172.16.45.192, broadcast 172.16.45.223, usable .193 to .222.

Second example: 10.8.13.5/22. Block size in the third octet is 4. Multiples of 4: 8, 12, 16. 13 falls in the 12 block, so the network is 10.8.12.0/22, broadcast 10.8.15.255, usable 10.8.12.1 to 10.8.15.254.

To size a subnet for a requirement, choose the smallest h where 2^h - 2 is at least the host count. For 50 hosts, 2^6 - 2 = 62, so use a /26.

## Public and private addressing

RFC 1918 reserves three private ranges that are not routed on the internet. Hosts using them reach the internet through NAT.

| Range | Prefix | Class heritage |
|---|---|---|
| 10.0.0.0 - 10.255.255.255 | 10.0.0.0/8 | One Class A |
| 172.16.0.0 - 172.31.255.255 | 172.16.0.0/12 | 16 Class B networks |
| 192.168.0.0 - 192.168.255.255 | 192.168.0.0/16 | 256 Class C networks |

Other special ranges worth knowing:

| Range | Purpose |
|---|---|
| 127.0.0.0/8 | Loopback |
| 169.254.0.0/16 | Link-local (APIPA), self-assigned when DHCP fails |
| 100.64.0.0/10 | Shared address space for carrier-grade NAT |
| 224.0.0.0/4 | Multicast (former Class D) |

A common trap: 172.32.1.1 is **public**, because the private block stops at 172.31.255.255.

## Static configuration on a router

```
R1(config)# interface GigabitEthernet0/0/1
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
```

IOS XE checks for overlaps. If another interface already owns part of that range, the command is rejected:

```
R1(config-if)# ip address 192.168.10.65 255.255.255.192
% 192.168.10.64 overlaps with GigabitEthernet0/0/1
```

Similarly, trying to assign a network or broadcast address to an interface produces `Bad mask` or a similar error, because it is not a valid host address for that mask.

## Dynamic assignment: DHCP

A DHCP client obtains its address with four messages, often remembered as DORA: Discover (broadcast), Offer, Request, Acknowledge. Because the Discover is a broadcast, it does not cross a router. When the DHCP server is on another subnet, the router interface facing the clients needs a relay:

```
R1(config)# interface GigabitEthernet0/0/1
R1(config-if)# ip helper-address 10.1.100.20
```

A router can also be the DHCP server itself:

```
R1(config)# ip dhcp excluded-address 192.168.10.1 192.168.10.20
R1(config)# ip dhcp pool USERS
R1(dhcp-config)# network 192.168.10.0 255.255.255.0
R1(dhcp-config)# default-router 192.168.10.1
R1(dhcp-config)# dns-server 10.1.100.53
```

Useful verification commands are `show ip dhcp binding`, `show ip dhcp pool` and `show ip dhcp conflict`.

## Verifying a host

On Windows, `ipconfig /all`; on Linux and macOS, `ip addr` or `ifconfig`. Look at the address, mask, gateway, DNS server and whether DHCP is enabled.

```
C:\> ipconfig /all
   DHCP Enabled. . . . . . . . . . . : Yes
   Autoconfiguration IPv4 Address. . : 169.254.37.112(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.0.0
   Default Gateway . . . . . . . . . :
```

A 169.254.x.x address means the client asked for DHCP and got no answer. Check the access VLAN, the trunk, the `ip helper-address`, and whether the pool is exhausted.

## Symptom-to-cause table

| Symptom | Likely cause |
|---|---|
| Host gets 169.254.x.x | DHCP server unreachable: missing helper, wrong VLAN, server down, pool exhausted |
| Host can reach local hosts but nothing remote | Default gateway missing or wrong, or gateway in a different subnet |
| Host reaches some local hosts but not others | Wrong subnet mask (too large or too small) |
| Intermittent connectivity for two hosts, "duplicate address" warning | IP address conflict, often a static address inside the DHCP pool |
| Router rejects an interface address | Overlapping subnet with another interface, or network/broadcast address used |
| Host reaches internal but not internet | NAT or upstream routing issue, not host addressing |

The gateway must be in the same subnet as the host. Consider:

```
Host:     IP 10.20.30.70   Mask 255.255.255.192   Gateway 10.20.30.1
```

With a /26, the host is in 10.20.30.64/26 (usable .65 to .126). The gateway 10.20.30.1 is in a different subnet, so the host cannot ARP for it and remote traffic fails. Either the gateway or the mask is wrong.

A mask that is too short (for example /16 instead of /24) makes the host think distant addresses are local, so it ARPs for them instead of sending to the gateway. That traffic fails unless proxy ARP rescues it. A mask that is too long makes the host send some local traffic to the gateway, which may still work, but often asymmetrically.

## Exam tips

- Always work out the network and broadcast for the given mask before judging whether an address is valid; a .0 or .255 address can be a valid host on masks shorter than /24.
- 172.16.0.0/12 ends at 172.31.255.255. Addresses such as 172.32.x.x are public.
- 169.254.x.x points to DHCP failure, not a duplicate address.
- A host's default gateway must sit inside the host's own subnet.
- When DHCP clients and server are on different subnets, the `ip helper-address` goes on the router interface that faces the clients.
- Use 2^h - 2 for usable hosts, but remember /31 links use both addresses and /32 is a single host route.
