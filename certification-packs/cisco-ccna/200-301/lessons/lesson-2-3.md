Network diagrams and spreadsheets drift away from reality the moment someone moves a cable. Discovery protocols let each device tell its directly connected neighbors who it is and which port it is using, so you can check the documentation against what is actually plugged in. Cisco devices support two: the Cisco Discovery Protocol (CDP) and the IEEE standard Link Layer Discovery Protocol (LLDP).

## How discovery protocols work

Both protocols are Layer 2 only. A device sends periodic advertisements out each enabled interface to a reserved multicast MAC address. Neighbors listen, store what they hear in a table, and age the entry out if advertisements stop. Advertisements are never forwarded by a switch, so you only ever learn about devices one hop away. That is exactly what makes them useful for verifying cabling: each entry describes one physical link.

Each advertisement is built from TLVs (type-length-value fields) such as device name, port ID, platform, software version, management address, native VLAN, and capabilities.

| | CDP | LLDP |
|---|---|---|
| Standard | Cisco proprietary | IEEE 802.1AB |
| Default on Cisco IOS XE | Enabled globally and on most interfaces | Disabled globally (`lldp run` to enable) |
| Advertisement timer | 60 seconds | 30 seconds |
| Holdtime | 180 seconds | 120 seconds |
| Multicast MAC | 01:00:0C:CC:CC:CC | 01:80:C2:00:00:0E |
| Typical use | Cisco-to-Cisco links, Cisco IP phones | Multi-vendor links, servers, non-Cisco phones (LLDP-MED) |

## Enabling and controlling them

```text
! CDP
cdp run                          ! global (on by default)
interface GigabitEthernet1/0/1
 no cdp enable                   ! stop CDP on one port

! LLDP
lldp run                         ! global (off by default)
interface GigabitEthernet1/0/1
 no lldp transmit                ! LLDP is send and receive separately
 no lldp receive
```

Timers can be changed globally with `cdp timer`, `cdp holdtime`, `lldp timer`, and `lldp holdtime`, but defaults are fine in almost every network.

Discovery protocols reveal model numbers, software versions, and IP addresses. Disable them on ports facing the internet, untrusted guests, or other organizations. Leave them on infrastructure links and phone ports, where they do useful work.

## Reading neighbor tables

The summary command gives one line per neighbor:

```text
SW-ACC-2# show cdp neighbors
Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge
                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone

Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
SW-DIST-1        Gig 1/0/49        152             R S I  C9500-24Y Twe 1/0/7
SW-DIST-2        Gig 1/0/50        167             R S I  C9500-24Y Twe 1/0/7
SEP00AABBCC1122  Gig 1/0/12        139             H P M  IP Phone  Port 1
```

Read each line as "my **Local Intrfce** connects to the neighbor's **Port ID**." Here, local port Gi1/0/49 goes to Twe1/0/7 on SW-DIST-1. The capability codes tell you what kind of device it is, and `Platform` gives the model.

The detail command adds IP addresses, software version, native VLAN, and duplex:

```text
SW-ACC-2# show cdp neighbors GigabitEthernet1/0/49 detail
Device ID: SW-DIST-1
Entry address(es):
  IP address: 10.0.0.11
Platform: cisco C9500-24Y4C,  Capabilities: Router Switch IGMP
Interface: GigabitEthernet1/0/49,  Port ID (outgoing port): TwentyFiveGigE1/0/7
Holdtime : 148 sec
Version :
Cisco IOS Software [Dublin], Catalyst L3 Switch Software (CAT9K_IOSXE), Version 17.12.4
Native VLAN: 99
Duplex: full
Management address(es):
  IP address: 10.0.0.11
```

LLDP output is similar, but note the column order and capability letters:

```text
SW-ACC-2# show lldp neighbors
Capability codes:
    (R) Router, (B) Bridge, (T) Telephone, (C) DOCSIS Cable Device
    (W) WLAN Access Point, (P) Repeater, (S) Station, (O) Other

Device ID           Local Intf     Hold-time  Capability      Port ID
esx-host-07         Gi1/0/31       112        S               vmnic2
SW-DIST-1           Gi1/0/49       105        B,R             Twe1/0/7
```

In LLDP, a switch is a **Bridge (B)** and an end station is **S**. Use `show lldp neighbors detail` for management addresses and system descriptions. `show cdp entry <name>` and `show lldp entry <name>` show one neighbor in detail.

## Validating documentation step by step

A practical way to audit a wiring closet against the diagram:

1. Run `show cdp neighbors` and, if non-Cisco gear is present, `show lldp neighbors` on each switch.
2. For each documented link, confirm the local interface and the remote device and port match.
3. Check the detail output for anything the diagram records: management IP, platform, software version, native VLAN.
4. Look for neighbors that are present but not documented (an unauthorized switch, a moved AP) and documented links with no neighbor (a cable that was pulled, or a device with discovery turned off).
5. Update the documentation, or fix the cabling, so the two agree.

Discovery protocols also surface mismatches without you asking. CDP compares settings on each side and logs messages such as:

```text
%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on
 GigabitEthernet1/0/50 (1), with SW-DIST-2 TwentyFiveGigE1/0/7 (99).
%CDP-4-DUPLEX_MISMATCH: duplex mismatch discovered on GigabitEthernet1/0/20
 (not full duplex), with SW-LAB GigabitEthernet1/0/3 (full duplex).
```

If the diagram says the native VLAN on the uplinks is 99, the first message tells you which switch is wrong without opening a single configuration.

## Limits to keep in mind

- No neighbor entry does not prove there is no cable. The neighbor may have CDP or LLDP disabled, may not support it, or the link may be down.
- A neighbor seen through an unmanaged switch or a media converter can make two devices look directly connected when they are not, and an unmanaged switch with several Cisco devices behind it can show multiple neighbors on one port.
- Entries persist until the holdtime expires, so a just-moved cable can briefly show stale data. `clear cdp table` or `clear lldp table` forces a fresh view.

## Exam tips

- CDP is on by default on Cisco IOS XE; LLDP must be enabled with `lldp run`.
- In `show cdp neighbors`, **Local Intrfce** is on the switch you are logged into; **Port ID** is on the neighbor. Questions often swap these.
- Only `detail` (or `entry`) output shows the neighbor's IP address and software version.
- LLDP can disable transmit and receive separately per interface; CDP is just on or off per interface.
- Neither protocol is routed or forwarded: you see directly connected neighbors only.
