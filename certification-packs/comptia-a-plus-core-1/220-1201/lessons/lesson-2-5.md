Almost every ticket that says "the internet is down" ends up at one of a handful of boxes: the modem, the router, a switch, an access point, or the network card in the PC. Knowing what each device does, and what it does not do, lets you go straight to the right one instead of power-cycling everything and hoping.

## Network interface card (NIC) and the MAC address

The **NIC** is the hardware that connects a device to a network. It can be built into the motherboard, installed as an expansion card, plugged in over USB, or be a wireless adapter. Every NIC has a **media access control (MAC) address**, a 48-bit hardware address usually written as six pairs of hexadecimal digits, such as `3C:52:82:1A:9F:04`.

- The first half of the MAC address identifies the manufacturer; the second half identifies the specific interface.
- MAC addresses are used for delivery on the **local** network segment. Switches forward traffic using them.
- Many operating systems and phones can present a randomized MAC address to Wi-Fi networks for privacy, so the address a router sees may not match the one printed on the hardware.
- On Windows, `ipconfig /all` shows it as the "Physical Address"; on Linux, `ip link` shows it.

## Switches: managed and unmanaged

A **switch** connects wired devices on the same local network. It learns which MAC addresses live on which port and forwards each frame only to the port that needs it, instead of repeating it everywhere the way an old hub did.

| Feature | Unmanaged switch | Managed switch |
|---|---|---|
| Setup | Plug in and it works | Configured through a web page, command line, or management software |
| VLANs | No | Yes, can split one switch into separate logical networks |
| Monitoring | Link lights only | Port statistics, logging, SNMP, port mirroring |
| Security features | None | Port security, disabling unused ports, 802.1X on many models |
| Typical place | Home, small office, under a desk | Business networks, server rooms |
| Cost | Low | Higher |

If a small office only needs more wired ports, an unmanaged switch is fine. If the business wants the guest network and the accounting PCs kept apart on the same hardware, it needs a managed switch that supports VLANs.

## Routers

A **router** connects different networks and forwards traffic between them using IP addresses. In a home or small office, the router sits between the local network and the internet service provider (ISP).

A typical SOHO "router" is really several devices in one box: a router, a small unmanaged switch (the LAN ports), a wireless access point, a basic firewall, a DHCP server, and network address translation (NAT) so many private addresses can share one public address. In a business, these roles are usually separate devices.

Key idea: switches move traffic **within** a network; routers move traffic **between** networks. A device's default gateway is the router address it sends traffic to when the destination is not on the local network.

## Access points

A **wireless access point (AP)** lets Wi-Fi devices join a wired network. It bridges wireless clients onto the Ethernet network it is plugged into. A standalone AP does not route or hand out addresses by itself; the clients still get their addresses from the router or DHCP server on the wired side.

Businesses often use several APs with the same network name so users can roam between them. These may be managed individually or centrally by a controller or a cloud dashboard.

## Firewalls

A **firewall** allows or blocks traffic based on rules, such as source and destination addresses, ports, and protocols. A **host-based** firewall (for example, Windows Defender Firewall) protects one computer. A **network** firewall sits at the edge and protects everything behind it. SOHO routers include a simple firewall that blocks unsolicited inbound connections by default; businesses use dedicated firewall appliances with more detailed rules, logging, and often additional inspection features.

## Patch panels

A **patch panel** is a passive panel, usually in a rack, where the permanent cable runs from wall jacks terminate. Each run is punched down on the back of the panel, and short **patch cables** connect the front ports to the switch. The panel has no electronics; it simply organizes cabling so a technician can move a desk to a different switch port by swapping a short patch cable instead of re-running a cable through the ceiling.

## Power over Ethernet (PoE)

**PoE** sends DC power over the same twisted-pair cable that carries data. It is popular for devices mounted where outlets are inconvenient: wireless APs, IP cameras, VoIP phones, and badge readers.

Two ways to supply it:

- **PoE switch**: the switch provides power on some or all of its ports. Check the switch's total **power budget**, because it may not be able to power every port at full wattage at once.
- **PoE injector**: a small inline device for when the switch does not provide PoE. Data from the regular switch goes in one port, and data plus power comes out the other port toward the device.

| Standard | Common name | Approximate maximum power at the source port |
|---|---|---|
| IEEE 802.3af | PoE | 15.4 W |
| IEEE 802.3at | PoE+ | 30 W |
| IEEE 802.3bt Type 3 | PoE++ (often called 4PPoE) | 60 W |
| IEEE 802.3bt Type 4 | PoE++ (often called 4PPoE) | about 90 W |

The device receives somewhat less than the source provides because some power is lost in the cable. Standards-based PoE equipment negotiates before sending power, so plugging a normal laptop into a PoE port does not harm it. The 802.3bt types use all four wire pairs to deliver the higher power.

## Modems and the ONT

The device that connects to the ISP's line depends on the connection type:

| Device | Connects to | Notes |
|---|---|---|
| **Cable modem** | Coaxial cable from the cable company | Uses the DOCSIS standard; bandwidth is shared with neighbors on the same segment |
| **DSL modem** | Telephone line (copper pair) | Uses a filter so voice and data share the line; speed drops with distance from the provider's equipment |
| **Optical network terminal (ONT)** | Fiber from the ISP | Converts the optical signal to Ethernet; often mounted on an outside or garage wall |

A modem or ONT is the boundary between the ISP's network and yours. It usually hands off one Ethernet connection to your router. Some ISPs supply a **gateway** that combines the modem and the router in one unit.

## Putting it together: a small office

1. The ONT on the wall converts the fiber signal to Ethernet.
2. The router connects to the ONT and provides NAT, DHCP, and a firewall.
3. A PoE switch connects to the router and powers two ceiling APs and three VoIP phones.
4. Wall jacks in each office run back to a patch panel, and patch cables connect the panel to the switch.
5. Each PC's NIC connects to a wall jack, and the switch learns its MAC address.

## Exam tips

- Switch = Layer 2, forwards by MAC address within a network. Router = Layer 3, forwards by IP address between networks.
- Need VLANs, port mirroring, or per-port settings? That requires a **managed** switch.
- An access point extends a wired network to wireless clients; it is not the same as the router, even when both live in one SOHO box.
- PoE wattage order: af (15.4 W) < at (30 W) < bt Type 3 (60 W) < bt Type 4 (about 90 W). Use an injector when the switch cannot supply power.
- Match the modem to the medium: coax means cable modem, phone line means DSL, fiber means ONT.
- A patch panel is passive; it never powers, switches, or routes anything.
