An access control list (ACL) is an ordered list of permit and deny statements that a router uses to filter packets. ACLs are one of the most tested hands-on topics on the CCNA because they combine wildcard masks, protocol knowledge, and careful thinking about direction and placement. This lesson covers standard and extended IPv4 ACLs, in both numbered and named form.

## How an ACL is processed

Every ACL follows the same rules, whatever its type:

1. Statements (access control entries, or ACEs) are checked **top to bottom** in sequence-number order.
2. The **first match wins**. As soon as a packet matches an entry, the router applies that permit or deny and stops checking.
3. Every ACL ends with an invisible **implicit deny any**. A packet that matches nothing is dropped.

Because of rule 3, an ACL that contains only deny statements blocks everything. Most ACLs that are meant to block a few things need a `permit` at the end. Because of rule 2, specific entries must come before general ones.

## Wildcard masks

ACLs match addresses with a **wildcard mask**. A 0 bit means "this bit must match" and a 1 bit means "ignore this bit". For a subnet, the wildcard is the subnet mask inverted: subtract each octet from 255.

| To match | Address and wildcard | Shortcut keyword |
|---|---|---|
| One host 10.1.1.5 | 10.1.1.5 0.0.0.0 | `host 10.1.1.5` |
| Subnet 192.168.10.0/24 | 192.168.10.0 0.0.0.255 | |
| Subnet 172.16.32.0/20 | 172.16.32.0 0.0.15.255 | |
| Every address | 0.0.0.0 255.255.255.255 | `any` |

## Standard vs. extended ACLs

| | Standard | Extended |
|---|---|---|
| Matches on | Source IPv4 address only | Protocol, source and destination address, source and destination port, and more |
| Number ranges | 1-99 and 1300-1999 | 100-199 and 2000-2699 |
| Recommended placement | As close to the **destination** as possible | As close to the **source** as possible |

The placement rule follows from what each type can see. A standard ACL knows only the source, so if you put it near the source it would block that source from reaching everything, not just the one destination you care about. An extended ACL can identify the exact flow, so placing it near the source drops unwanted traffic before it wastes bandwidth across the network.

## Numbered ACLs

Numbered ACLs are created in global configuration mode. The number decides the type.

```text
R1(config)# access-list 10 remark Allow only the admin subnet
R1(config)# access-list 10 permit 192.168.50.0 0.0.0.255

R1(config)# access-list 110 deny tcp 10.1.10.0 0.0.0.255 host 10.1.99.20 eq 23
R1(config)# access-list 110 permit ip any any
```

Extended syntax is: `access-list <number> {permit|deny} <protocol> <source> [port] <destination> [port] [options]`. The protocol can be `ip` (any IPv4 traffic), `tcp`, `udp`, `icmp`, `ospf`, and others. Port operators include `eq`, `neq`, `lt`, `gt`, and `range`. The port test belongs to whichever address it follows: a port after the destination matches the destination port, which is usually what you want when filtering access to a server.

## Named ACLs

Named ACLs do the same job but use a descriptive name and their own configuration submode. They are easier to read and easier to edit.

```text
R1(config)# ip access-list extended BRANCH-IN
R1(config-ext-nacl)# 10 permit tcp 10.20.0.0 0.0.255.255 host 10.1.99.20 eq 443
R1(config-ext-nacl)# 20 permit udp 10.20.0.0 0.0.255.255 any eq domain
R1(config-ext-nacl)# 30 deny   ip 10.20.0.0 0.0.255.255 10.1.99.0 0.0.0.255
R1(config-ext-nacl)# 40 permit ip any any
```

You can insert a new entry between existing ones by giving it an unused sequence number, such as `15`, and delete a single entry with `no 20`. On current IOS XE, numbered ACLs can be edited the same way by entering `ip access-list standard 10` or `ip access-list extended 110`. If you leave out the sequence number, the router adds the entry at the end, numbered in steps of 10. `ip access-list resequence BRANCH-IN 10 10` renumbers the entries when you run out of gaps.

## Applying an ACL

An ACL does nothing until it is applied. On an interface, use `ip access-group` with a direction:

```text
R1(config)# interface GigabitEthernet0/0/1
R1(config-if)# ip access-group BRANCH-IN in
```

- **in** filters packets arriving on the interface, before the routing decision.
- **out** filters packets leaving the interface, after routing.
- You may apply at most **one ACL per interface, per direction, per protocol** (one IPv4 inbound, one IPv4 outbound).
- Outbound ACLs do not filter packets that the router itself originates.

To restrict who can SSH or Telnet to the router itself, apply a standard ACL to the VTY lines with `access-class`, not `access-group`:

```text
R1(config)# line vty 0 4
R1(config-line)# access-class 10 in
```

## Verifying ACLs

`show access-lists` (or `show ip access-lists`) displays every entry with match counters, which is the quickest way to see what is being hit.

```text
R1# show ip access-lists
Standard IP access list 10
    10 permit 192.168.50.0, wildcard bits 0.0.0.255 (6 matches)
Extended IP access list BRANCH-IN
    10 permit tcp 10.20.0.0 0.0.255.255 host 10.1.99.20 eq 443 (2214 matches)
    20 permit udp 10.20.0.0 0.0.255.255 any eq domain (517 matches)
    30 deny ip 10.20.0.0 0.0.255.255 10.1.99.0 0.0.0.255 (48 matches)
    40 permit ip any any (9031 matches)
```

`show ip interface GigabitEthernet0/0/1` shows which ACL is applied in each direction ("Inbound access list is BRANCH-IN"). `show running-config | section access-list` shows the configuration.

## Common mistakes to spot

When a question shows an ACL and asks why traffic is or is not passing, check these in order:

1. **Order**: is a broad entry above a specific one, so the specific one is never reached?
2. **Implicit deny**: is there a final permit, if one is needed?
3. **Direction**: is the ACL applied `in` on the interface where the traffic actually arrives, or `out` where it leaves?
4. **Source and destination swapped**: for return traffic, the server is the source.
5. **Port on the wrong side**: `eq 80` after the source matches a source port of 80, which is return traffic from a web server, not requests to it.
6. **Wrong wildcard**: 0.0.0.255 versus 0.0.255.255 changes the scope dramatically.
7. **Applied at all**: an ACL that exists but has no `ip access-group` line filters nothing.

## Exam tips

- Standard ACLs: 1-99, 1300-1999, source only, place near the destination. Extended: 100-199, 2000-2699, place near the source.
- First match wins and there is an implicit deny at the end. An ACL with only deny entries blocks all traffic.
- `access-group` is for interfaces; `access-class` is for VTY lines.
- One ACL per interface, per direction, per protocol. Applying a second one replaces the first.
- A wildcard mask is the inverse of the subnet mask; `host` equals 0.0.0.0 and `any` equals 0.0.0.0 255.255.255.255.
- Named ACLs allow inserting and deleting individual entries by sequence number.
