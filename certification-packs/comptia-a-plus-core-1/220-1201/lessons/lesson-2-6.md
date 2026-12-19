Most small office and home office (SOHO) support calls come down to IP addressing: a printer that moved, a laptop that got a 169.254 address, or a new device that cannot reach the internet. If you can read an IP configuration and know what each value should be, you can fix most of these in minutes.

## The pieces of an IPv4 configuration

Every device on an IPv4 network needs a few values to communicate:

| Setting | What it does | SOHO example |
|---|---|---|
| **IP address** | Identifies this device on the network | 192.168.1.42 |
| **Subnet mask** | Tells the device which part of the address is the network and which is the host, so it knows what is "local" | 255.255.255.0 (also written /24) |
| **Default gateway** | The router address used to reach anything outside the local network | 192.168.1.1 |
| **DNS server(s)** | Translates names like a website address into IP addresses | Often the router itself, or the ISP or a public resolver |

An IPv4 address is 32 bits, written as four decimal numbers from 0 to 255 separated by dots. With a mask of 255.255.255.0, the first three numbers identify the network and the last number identifies the host. So 192.168.1.42 and 192.168.1.77 are on the same network, but 192.168.2.10 is not, and traffic to it must go through the gateway.

A common failure: the gateway is set to an address that is not on the device's own network. The device can talk to local neighbors but cannot reach anything beyond them.

## Public versus private addresses

**Public** addresses are globally unique and routable on the internet. Your ISP assigns one (or more) to your router's internet-facing side.

**Private** addresses are reserved for internal use and are not routed on the internet. Any organization can reuse them:

| Private range | CIDR notation | Typical use |
|---|---|---|
| 10.0.0.0 – 10.255.255.255 | 10.0.0.0/8 | Larger businesses |
| 172.16.0.0 – 172.31.255.255 | 172.16.0.0/12 | Businesses, some cloud and container networks |
| 192.168.0.0 – 192.168.255.255 | 192.168.0.0/16 | Home and small office routers |

The SOHO router uses **network address translation (NAT)** so all the private addresses inside can share the single public address on the outside. If someone asks "what's my IP?", they may mean either one: the private address shown by `ipconfig` or the public address a website sees.

## Static versus dynamic addressing

**Dynamic** addressing uses **DHCP**. When a device joins the network, it asks for a configuration and a DHCP server (in a SOHO, usually the router) leases it an address, mask, gateway, and DNS servers for a period of time. This is the default for PCs, phones, and most client devices.

**Static** addressing means a technician types the values in by hand. Use it for devices that others need to find at a predictable address, such as a network printer, a file server or NAS, or the router itself.

| | Dynamic (DHCP) | Static |
|---|---|---|
| Effort | Automatic | Manual on each device |
| Risk of conflicts | Low, the server tracks leases | Higher, two devices can be given the same address by mistake |
| Address stays the same | Not guaranteed | Yes |
| Best for | Laptops, phones, desktops | Printers, servers, network gear |

A middle ground is a **DHCP reservation**: the router always gives the same address to a specific MAC address. The device still uses DHCP, but its address never changes. When you do assign static addresses, choose ones **outside** the DHCP scope so the router never hands the same address to another device.

## APIPA: the 169.254 clue

If a Windows device is set for DHCP but gets no answer from a DHCP server, it assigns itself an **Automatic Private IP Addressing (APIPA)** address in the range **169.254.0.0 to 169.254.255.255** with a mask of 255.255.0.0. There is no gateway.

APIPA lets devices on the same segment talk to each other, but they cannot reach the internet. When you see 169.254.x.x in `ipconfig`, think "this device never heard from DHCP." Check the cable or Wi-Fi connection, confirm the router's DHCP service is running, see whether the scope has run out of addresses, then run `ipconfig /release` and `ipconfig /renew`.

## IPv6 basics

IPv6 addresses are 128 bits, written as eight groups of four hexadecimal digits separated by colons. Two shortening rules apply:

- Leading zeros in a group can be dropped: `0db8` becomes `db8`.
- One run of consecutive all-zero groups can be replaced with `::`, only once per address.

So `2001:0db8:0000:0000:0000:0000:0000:0001` can be written `2001:db8::1`.

| IPv6 address type | Starts with | Meaning |
|---|---|---|
| Global unicast | 2000::/3 (in practice, usually 2 or 3) | Public, internet-routable |
| Link-local | fe80:: | Automatically created on every IPv6 interface; works only on the local link |
| Loopback | ::1 | The device itself, like 127.0.0.1 in IPv4 |

IPv6 hosts can configure themselves automatically using router advertisements (stateless autoconfiguration, called SLAAC), with DHCPv6 as another option. IPv6 does not rely on NAT the way IPv4 does, because there are enough addresses for every device. A link-local `fe80::` address on its own is normal and is not the same kind of warning sign as an IPv4 APIPA address.

## Configuring a SOHO router: what a technician sets

When you set up a small office router, address-related tasks usually include:

1. Change the default administrator password and update the firmware.
2. Confirm the internet (WAN) side receives a public address from the ISP, either automatically or with static settings the ISP provided.
3. Set the LAN address of the router, for example 192.168.1.1/24. This becomes every client's default gateway.
4. Define the DHCP scope, for example 192.168.1.100 to 192.168.1.199, leaving room below it for static devices.
5. Create reservations or static addresses for the printer and NAS.
6. Set the wireless network name and security, then test from a client with `ipconfig` and a ping to the gateway and to an internet name.

## Worked example

A user's laptop shows:

- IP address: 192.168.1.57
- Subnet mask: 255.255.255.0
- Default gateway: 192.168.0.1

The user can print to 192.168.1.20 but cannot browse the web. The gateway 192.168.0.1 is on a different network than 192.168.1.57 with a /24 mask, so the laptop cannot reach it. The router's real LAN address is 192.168.1.1. Someone typed a static configuration with a typo. Fix it by correcting the gateway, or better, switch the laptop back to DHCP.

## Exam tips

- 169.254.x.x = APIPA = no DHCP response. The device can reach local APIPA neighbors only, not the internet.
- Memorize the three private IPv4 ranges. 172.16 through 172.31 is the one people forget; 172.32.0.1 is public.
- Static addresses belong on servers, printers, and network devices; keep them outside the DHCP scope.
- The default gateway must be on the same subnet as the device, or nothing off the local network will work.
- IPv6 `::` may appear only once in an address. `fe80::` means link-local, and `::1` is loopback.
- 127.0.0.1 is IPv4 loopback, not a private LAN address and not APIPA.
