Most switch ports in a building connect to something at the edge: a PC, a printer, a camera, a phone, an access point, a server, or a firewall. Each of those needs a slightly different port configuration. Getting the VLAN, the power, and the link bundling right on day one avoids most of the tickets that end up on a network engineer's desk.

## Start from a known baseline

A typical edge port on a Catalyst switch running IOS XE starts with a few lines that you will see again and again:

```text
interface GigabitEthernet1/0/10
 description PC-ROOM-214
 switchport mode access
 switchport access vlan 20
 switchport nonegotiate
 spanning-tree portfast
 spanning-tree bpduguard enable
```

- `switchport mode access` forces the port to be an access port, so it never forms a trunk.
- `switchport access vlan 20` places untagged frames into VLAN 20. If the VLAN does not exist, IOS XE creates it automatically in the VLAN database, but it is cleaner to create it first with `vlan 20` and a `name`.
- `switchport nonegotiate` turns off DTP, so the port does not send trunk negotiation frames to an end host.
- PortFast and BPDU guard (covered in objective 2.5) let the port forward immediately and shut it down if a switch is plugged in.

## Desktops, printers, and IoT appliances

Ordinary end hosts send untagged frames, so they belong on access ports. Put devices with different trust levels in different VLANs: user PCs in a data VLAN, printers in a print VLAN, and IoT devices such as badge readers, sensors, and building controls in their own VLAN so they can be filtered at Layer 3.

Many IoT devices and some small printers draw power from the switch. That is **Power over Ethernet (PoE)**. The relevant IEEE standards are:

| Standard | Common name | Max power at the switch port (PSE) |
|---|---|---|
| 802.3af | PoE (Type 1) | 15.4 W |
| 802.3at | PoE+ (Type 2) | 30 W |
| 802.3bt Type 3 | UPOE / 4-pair PoE | 60 W |
| 802.3bt Type 4 | UPOE+ / high-power PoE | 90 W |

Power delivered to the device is lower than the power sent from the switch because of cable loss. Ports use `power inline auto` by default, which detects a compliant device and negotiates its class. You can disable PoE with `power inline never` (for example on a port that should only ever connect to a PC) or cap it with `power inline auto max 15400` (value in milliwatts).

```text
Switch# show power inline GigabitEthernet1/0/12
Interface  Admin  Oper       Power   Device              Class Max
                             (Watts)
---------  ------ ---------- ------- ------------------- ----- ----
Gi1/0/12   auto   on         6.5     IP Phone 8865       4     30.0
```

If the total budget of the switch is exhausted, a newly detected device is refused power and its `Oper` column shows `power-deny` (with an `%ILPOWER-5-ILPOWER_POWER_DENY` log message) even though the cable is fine. Check the power budget with `show power inline` (no interface) before blaming the device.

## Voice over IP phones

An IP phone usually sits between the switch and the user's PC. The phone tags its own voice traffic with a **voice VLAN** and passes the PC's untagged traffic through to the data VLAN. On the switch, this is still an access port with one extra line:

```text
interface GigabitEthernet1/0/12
 switchport mode access
 switchport access vlan 20
 switchport voice vlan 120
 trust device cisco-phone
 spanning-tree portfast
```

- The switch tells the phone which voice VLAN to use through CDP (Cisco phones) or LLDP-MED (multi-vendor phones).
- Voice frames carry an 802.1Q tag with a CoS value, while PC frames stay untagged. This is sometimes called a "multi-VLAN access port"; it is not a trunk and `show interfaces trunk` will not list it.
- The phone marks voice packets for priority. Catalyst 9000 switches trust those markings by default, and `trust device cisco-phone` limits that trust to when a Cisco phone is detected via CDP. The older `mls qos trust` commands do not exist on Catalyst 9000.

## Wireless access points

How you configure the AP port depends on where the client traffic leaves the AP.

| AP mode | Where client traffic is switched | Switch port |
|---|---|---|
| Lightweight AP, local mode (controller based) | Tunneled in CAPWAP to the WLC | Access port in the AP management VLAN |
| FlexConnect AP with local switching (controller based) | At the AP, onto client VLANs | Trunk; native VLAN = AP management VLAN |
| Autonomous / standalone AP | At the AP, onto client VLANs | Trunk; native VLAN = management VLAN |

A trunk to an AP should allow only the VLANs the AP needs:

```text
interface GigabitEthernet1/0/24
 description AP-FLOOR2-EAST
 switchport mode trunk
 switchport trunk native vlan 50
 switchport trunk allowed vlan 50,20,30
 switchport nonegotiate
 spanning-tree portfast trunk
```

Modern Wi-Fi 6E and Wi-Fi 7 APs often need 802.3bt power to run all radios. On a PoE+ port they may come up in a reduced-power mode with some radios or USB ports disabled.

## Virtualized hosts

A hypervisor host runs many virtual machines, each in its own VLAN, behind a virtual switch. The physical uplinks from the host to the switch are therefore **trunks** carrying the VM VLANs plus management, vMotion or live-migration, and storage VLANs.

Hosts usually have two or more NICs for redundancy. You can either leave them as independent links and let the hypervisor balance traffic, or bundle them into an **EtherChannel (port channel)**. When bundling, both sides must agree on the method. LACP (IEEE 802.3ad, now 802.1AX) negotiates the bundle and is the safe choice where the virtual switch supports it. Some virtual switches support only static bundling or none at all, so check before configuring.

## Network appliances

Firewalls, load balancers, WAN routers, and storage arrays often connect with a bundle of links for both bandwidth and redundancy, frequently as a trunk carrying several VLANs.

```text
interface range GigabitEthernet1/0/45 - 46
 description FW-01 data
 switchport mode trunk
 switchport trunk allowed vlan 100,200,300
 channel-group 10 mode active
!
interface Port-channel10
 switchport mode trunk
 switchport trunk allowed vlan 100,200,300
```

### EtherChannel modes

| Mode | Protocol | Forms a channel with |
|---|---|---|
| `active` | LACP | `active` or `passive` |
| `passive` | LACP | `active` only |
| `desirable` | PAgP (Cisco) | `desirable` or `auto` |
| `auto` | PAgP | `desirable` only |
| `on` | None (static) | `on` only |

All member ports must match in speed, duplex, switchport mode, allowed VLANs, and native VLAN. A mismatched member is suspended.

```text
Switch# show etherchannel summary
Flags:  D - down        P - bundled in port-channel
        I - stand-alone s - suspended
        U - in use      S - Layer2
Group  Port-channel  Protocol    Ports
------+-------------+-----------+--------------------------
10     Po10(SU)        LACP      Gi1/0/45(P)  Gi1/0/46(P)
```

`SU` means a Layer 2 channel that is in use, and `(P)` means each member is bundled. An `(I)` or `(s)` next to a member is the first clue that one side is misconfigured. Traffic is spread across members by a hash (see `show etherchannel load-balance`), so a single flow never exceeds the speed of one member link.

## Exam tips

- A voice VLAN port is still an access port. The phone's traffic is tagged; the PC's is not.
- Lightweight APs in local mode use an access port, because client traffic is tunneled to the controller. FlexConnect local switching and autonomous APs need a trunk.
- LACP `passive` plus `passive` never forms a channel, and neither does PAgP `auto` plus `auto`. Mixing LACP and PAgP never works.
- `on` mode sends no negotiation frames. If one side is `on` and the other is LACP, the bundle will not form and you risk a loop.
- PoE numbers: af 15.4 W, at 30 W, bt up to 60 W (Type 3) or 90 W (Type 4), measured at the switch port.
