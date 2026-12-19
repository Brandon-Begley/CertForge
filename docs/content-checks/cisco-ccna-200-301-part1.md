# CCNA 200-301 v2.0 check report A (chunks c1-c4, objectives 1.1-3.4)

Checker date: 2026-12-19. All four items.json files re-parsed with Python after edits (valid). IDs unchanged.

## Scope checked
- Questions: 96 (24 per chunk). All subnetting and IPv6 arithmetic recomputed, and every exhibit checked against its keyed answer.
- Flashcards: 160. Drills: 8 (4 recall, 4 sequence). Lessons: 16.
- Changed: 9 JSON items (6 questions, 3 drills) and 11 lesson passages.

## Changes

### c1
| File / id | Problem | Fix | Source |
|---|---|---|---|
| items.json q-1.1-01 | The exhibit's `include ...collision` filter would also print the `late collision` line, but the line was missing | Added `0 babbles, 0 late collision, 0 deferred`. The key is unchanged (c) | IOS show interfaces format |
| items.json drill-ccna-address-ranges | 10.0.0.0/8 and 172.16.0.0/12 had the same answer, so the reverse question ("Which prefix is used for IPv4 private (RFC 1918)?") had two right answers | Made the answers distinct: "IPv4 private Class A-sized block (RFC 1918)" and "IPv4 private block of 16 Class B networks (RFC 1918)" | RFC 1918 |
| lessons/lesson-1-1.md (exam tips) | A tip said collisions on a full-duplex port point to a far-end problem, which contradicts the lesson's own rule that full-duplex ports never count collisions | Reworded: any collisions mean the port is running half duplex | - |
| lessons/lesson-1-2.md | Said Podman drives containerd or CRI-O. It does not | Listed containerd, CRI-O, Docker Engine and Podman as runtimes or engines | - |

### c2
| File / id | Problem | Fix | Source |
|---|---|---|---|
| items.json q-1.7-02 and lessons/lesson-1-7.md | In `show ip dhcp pool`, the Leased/Excluded/Total column read 254/20/254. That contradicts "Leased addresses: 234" in the same exhibit | Changed to 234 / 20 / 254. The key is unchanged (pool exhausted) | IOS show ip dhcp pool format |
| items.json q-1.7-05 | The stem said the Discovers arrive "from 10.40.40.1". The relay sources the packet from its egress interface; 10.40.40.1 is the giaddr | Changed to "relayed Discover messages with a giaddr of 10.40.40.1". The key is unchanged (a, c) | Cisco DHCP relay behaviour |

### c3
| File / id | Problem | Fix | Source |
|---|---|---|---|
| items.json q-2.4-06 and lessons/lesson-2-4.md | The EPC `buffer brief` exhibit showed ARP with IP source and destination. IOS XE EPC shows ARP with MAC addresses, Wireshark style ("Who has X? Tell Y") | Rewrote the lines in the real format, numbered from 1, with MAC broadcast as the destination | https://www.cisco.com/c/en/us/support/docs/switches/catalyst-9300-switch/221841-troubleshoot-control-plane-operations-on.html |
| lessons/lesson-2-4.md | The capture was set up with `match ipv4 host 10.20.0.50 any`, which would never capture the ARP frames shown | Changed to `match any` and added a sentence explaining why | same |
| items.json q-2.2-06 and lessons/lesson-2-2.md | For a device refused power because the budget is exhausted, Oper was shown as `off` (lesson: "off or faulty"). Cisco defines `power-deny` for this state | Changed the exhibit and the explanations to `power-deny`. The lesson now also mentions the %ILPOWER-5-ILPOWER_POWER_DENY log. The key is unchanged (b) | Cisco Catalyst 9300/9400 command references for show power inline; Catalyst 9000 PoE troubleshooting doc (215636) |
| items.json q-2.5-03 | Accurate, but a learner may see `BLK` in real output | Added to choice a's explanation that Cisco output still abbreviates a discarding port as BLK. The key is unchanged | - |
| items.json drill-cisco-ping-traceroute-codes | In reverse mode, "." (timed out, no reply) and "*" (probe timed out) were effectively the same answer. U, !H and !N also overlapped | Added "Ping:" and "Traceroute:" context to the answers for `.`, `U`, `!H`, `!N` and `*` | - |
| lessons/lesson-2-3.md | The CDP detail for the uplink showed Native VLAN 1, which contradicts the lesson's documented native VLAN 99. The duplex-mismatch log paired a Gi port with a TenGig neighbor port | Changed Native VLAN to 99 and the neighbor port to GigabitEthernet1/0/3 | - |
| lessons/lesson-2-5.md | The path-cost note was vague | Clarified that the long method (1G = 20000, 10G = 2000) is the default on some IOS XE releases and platforms, and that exam items assume short values | Cisco Catalyst 9300 STP guides 17.6 / 17.12 (they contradict each other on the default) |

### c4
| File / id | Problem | Fix | Source |
|---|---|---|---|
| items.json q-3.1-04 | The routing-table heading said "4 subnets, 2 masks". The four subnets listed use /30, /32 and /16, which is 3 masks | Changed to 3 masks | Arithmetic |
| lessons/lesson-3-1.md | The IPv6 table header said 7 entries but 5 are shown | Changed to 5 entries | - |
| lessons/lesson-3-3.md | Said subnet and mask must match on point-to-point links. OSPF does not compare the mask on point-to-point network types | Reworded: same subnet required; mask compared only on broadcast and multi-access types | RFC 2328 Hello processing |
| lessons/lesson-3-4.md | VRRP master down interval was given as "about 3 s" | Now 3 x advertisement interval plus skew (about 3.6 s at priority 100) | RFC 5798 |

## FLAGS-ccna.md verification (c1-c4 lines)
- **c1: LR receive level.** Cisco's SFP-10G-LR datasheet gives an Rx minimum of -14.4 dBm, so "roughly -14 dBm" is fine. The -16.9 and -19.8 dBm exhibits are correctly below it. Source: https://www.cisco.com/c/en/us/products/collateral/interfaces-modules/transceiver-modules/data_sheet_c78-455693.html
- **c1: Cat6 10GBASE-T about 55 m.** Correct (TIA TSB-155). Left as is.
- **c1: Auto-MDIX with hard-coded speed.** The lesson already hedges ("on many platforms ... may stop working"). That matches Cisco guidance that speed and duplex should be auto for Auto-MDIX. Left as is.
- **c2: q-1.7-06 option 82 / giaddr 0.0.0.0.** Verified. The IOS DHCP server logs "inconsistent relay information ... giaddr is zero". The fixes are `ip dhcp relay information trust-all` or `ip dhcp relay information trusted` on the server/relay, or `no ip dhcp snooping information option` on the access switch. The stem asks for a change on ACC1, so the key (c) is the standard fix. Source: https://www.cisco.com/c/en/us/support/docs/switches/catalyst-9600-series-switches/225929-dhcp-snooping-interactions-with-giaddr.html
- **c2: DHCP-learned default route AD 254, macOS airport removed (use wdutil), US 5 GHz DFS channels 52-144.** These are consistent with my knowledge. I did not web-check them separately. No change.
- **c3: STP path-cost default on IOS XE.** Cisco's own Catalyst 9300 guides contradict each other (17.6 says long, 17.12 says short but lists long values in its table). The lesson hedge has been strengthened (see above). q-2.5-02 states "short path-cost method" explicitly, so it is safe. Source: https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst9300/software/release/17-12/configuration_guide/lyr2/b_1712_lyr2_9300_cg/configuring_spanning_tree_protocol.html
- **c3: PortFast syntax.** Catalyst 9300 17.x guides document `spanning-tree portfast [trunk]` and `spanning-tree portfast default`. Newer guides (17.16 and 26.x) also show `spanning-tree portfast edge [trunk]`. The lesson syntax is valid. No change. Source: https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst9300/software/release/17-13/configuration_guide/lyr2/b_1713_lyr2_9300_cg/configuring_optional_spanning_tree_features.html
- **c3: CDP duplex-mismatch log format.** Correct. Only the neighbor port type was adjusted. **EPC format** was wrong and is fixed (see above).
- **c3: Catalyst 9000 voice trust and `trust device cisco-phone`.** The Catalyst 9300 QoS guide says ports trust DSCP by default, and `trust device cisco-phone` is a valid interface command. The lesson wording stands. Source: https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst9300/software/release/17-9/configuration_guide/qos/b_179_qos_9300_cg/configuring_qos.html
- **c3 (extra): LLDP disabled globally by default on Catalyst 9300.** Confirmed. Source: https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst9300/software/release/17-17/configuration_guide/int_hw/b_1717_int_and_hw_9300_cg/configuring_lldp__lldp_med__and_wired_location_service.html
- **c4: %OSPFv3-4-NORTRID wording.** The "Process OSPFv3-1-IPv6 could not pick a router-id, please configure manually" form matches IOS XE output seen in Cisco community and docs. The behaviour (no IPv4 address, so a manual router-id is needed) is confirmed. No change.
- **c4: show vrrp brief (VRRPv3) layout.** Consistent with the IOS XE VRRPv3 format. Left as is.
- **c4: VRRP master down interval.** Corrected (see above).

## Left uncertain
- Default STP path-cost method on current Catalyst 9000 IOS XE: Cisco's documentation is inconsistent. The content now hedges, and the exam items state "short" explicitly.
- `show vrrp brief` Time column value (0) and OSPFv3 NORTRID exact text could not be confirmed on a cisco.com page. Both are plausible and do not affect any key.
- q-2.2-05 pairs a "hypervisor host" with an LACP port channel. That is the best of the four targets, but some virtual switches (for example a VMware standard vSwitch) do not support LACP. The lesson already says so.
