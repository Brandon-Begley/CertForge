Private IPv4 addresses (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) are not routed on the internet, yet almost every enterprise and home network uses them internally. Network Address Translation (NAT) on the edge router rewrites addresses as traffic leaves and returns, so many internal hosts can share a small number of public addresses. The CCNA expects you to configure static NAT, dynamic NAT and PAT on IOS XE, and to read the translation table to find out why something is not working.

## The four NAT address terms

NAT terminology is about *where the address lives* (inside or outside) and *where you are looking from* (local or global).

| Term | Meaning | Example |
|---|---|---|
| Inside local | The real address of an inside host, as seen on the inside network | 192.168.10.11 |
| Inside global | The address that represents the inside host to the outside world | 203.0.113.2 |
| Outside local | The address of the outside host as seen from the inside | 198.51.100.10 |
| Outside global | The real address of the outside host | 198.51.100.10 |

With the common source-NAT configurations in this lesson, outside local and outside global are the same; only the inside host's source address changes.

## Marking inside and outside interfaces

Every NAT configuration needs the interfaces labelled. Translation happens only when traffic crosses from an `inside` to an `outside` interface (or the reverse).

```
R1(config)# interface GigabitEthernet0/0/1
R1(config-if)# description LAN
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# ip nat inside
R1(config)# interface GigabitEthernet0/0/0
R1(config-if)# description ISP
R1(config-if)# ip address 203.0.113.2 255.255.255.248
R1(config-if)# ip nat outside
```

Forgetting one of these commands is the single most common NAT fault. The rules are configured, the ACL matches, but nothing appears in the translation table.

## Static NAT

Static NAT is a permanent one-to-one mapping, typically used to make an inside server reachable from the internet.

```
R1(config)# ip nat inside source static 192.168.10.20 203.0.113.3
```

The entry appears in the translation table even when there is no traffic. Outside hosts can start connections to 203.0.113.3 and reach 192.168.10.20.

**Static PAT (port forwarding)** maps a single port instead of the whole address, which lets you publish a service using the router's own interface address:

```
R1(config)# ip nat inside source static tcp 192.168.10.25 443 interface GigabitEthernet0/0/0 443
```

## Dynamic NAT

Dynamic NAT maps inside hosts to addresses from a pool, one-to-one, on a first-come basis. An ACL selects which inside local addresses are eligible.

```
R1(config)# ip access-list standard NAT-HOSTS
R1(config-std-nacl)# permit 192.168.10.0 0.0.0.255
R1(config)# ip nat pool PUBLIC-POOL 203.0.113.4 203.0.113.6 netmask 255.255.255.248
R1(config)# ip nat inside source list NAT-HOSTS pool PUBLIC-POOL
```

With three addresses in the pool, only three inside hosts can have translations at the same time. The fourth host's traffic is dropped until an entry times out. `show ip nat statistics` shows misses and allocation failures when that happens.

## PAT (NAT overload)

Port Address Translation lets many inside hosts share one public address by tracking the source port of each flow. This is what almost every internet edge uses.

```
R1(config)# ip access-list standard NAT-HOSTS
R1(config-std-nacl)# permit 192.168.10.0 0.0.0.255
R1(config-std-nacl)# permit 192.168.20.0 0.0.0.255
R1(config)# ip nat inside source list NAT-HOSTS interface GigabitEthernet0/0/0 overload
```

Using `interface` means the router uses whatever address is on that interface, which is ideal when the ISP assigns it by DHCP. You can also overload a pool: `ip nat inside source list NAT-HOSTS pool PUBLIC-POOL overload`.

The keyword `overload` is what turns dynamic NAT into PAT. Without it, a pool behaves as one-to-one dynamic NAT, and an interface-based rule allows only one inside host at a time.

## Reading the translation table

```
R1# show ip nat translations
Pro  Inside global         Inside local          Outside local         Outside global
---  203.0.113.3           192.168.10.20         ---                   ---
tcp  203.0.113.2:443       192.168.10.25:443     ---                   ---
tcp  203.0.113.2:1031      192.168.10.11:51522   198.51.100.10:443     198.51.100.10:443
tcp  203.0.113.2:1032      192.168.10.12:51522   198.51.100.10:443     198.51.100.10:443
udp  203.0.113.2:1105      192.168.20.40:58813   8.8.8.8:53            8.8.8.8:53
Total number of translations: 5
```

How to read it:

- Lines with `---` in the protocol column and no ports are static one-to-one entries.
- A `tcp` or `udp` line with no outside addresses is a static port-forwarding entry.
- The lines with ports on both sides are PAT flows. Both inside hosts used source port 51522, and the router mapped them to different global ports (1031 and 1032), so each flow stays unique on the shared address.

```
R1# show ip nat statistics
Total active translations: 5 (2 static, 3 dynamic; 4 extended)
Outside interfaces:
  GigabitEthernet0/0/0
Inside interfaces:
  GigabitEthernet0/0/1
Hits: 18452  Misses: 0
Expired translations: 211
Dynamic mappings:
-- Inside Source
[Id: 1] access-list NAT-HOSTS interface GigabitEthernet0/0/0 refcount 3
```

Statistics confirm which interfaces are inside and outside and which ACL and pool or interface each rule uses. `clear ip nat translation *` removes dynamic entries, which is useful after changing a rule (existing entries keep using the old mapping until they expire).

## Troubleshooting checklist

| Symptom | What to check |
|---|---|
| No translations appear at all | `ip nat inside` / `ip nat outside` missing or on the wrong interfaces |
| Some subnets translate, others do not | NAT ACL does not permit the missing subnet, or wildcard mask is wrong |
| First few hosts work, the rest fail | Dynamic pool exhausted; add `overload` or enlarge the pool |
| Translations appear but replies never return | ISP has no route back to the pool addresses, or pool uses addresses not assigned to you |
| Outside users cannot reach the server | Static entry missing, wrong port, or an inbound ACL blocking the traffic |
| Traffic not leaving at all | Router lacks a default route toward the ISP; NAT does not create routes |

Remember the order of operations for inside-to-outside traffic: the router routes the packet first, then translates it on the way out the outside interface. A missing default route therefore breaks NAT even when the NAT configuration is perfect.

## Exam tips

- Learn the four terms with the example: inside local is the private host address; inside global is its public representative.
- Both `ip nat inside` and `ip nat outside` are required. Missing one gives an empty translation table.
- `overload` is the keyword that enables PAT. Without it a pool only supports as many simultaneous hosts as it has addresses.
- The NAT ACL selects *which inside sources* get translated; it is not a security filter.
- Static entries appear in `show ip nat translations` permanently; dynamic and PAT entries appear only while flows exist.
- Static PAT syntax includes the protocol and both ports: `ip nat inside source static tcp <local-ip> <port> <global-ip | interface X> <port>`.
