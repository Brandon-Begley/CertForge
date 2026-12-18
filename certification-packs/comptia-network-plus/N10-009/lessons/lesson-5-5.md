Knowing *what* might be wrong is only half the job; you also need to know which tool will prove it. This objective is about matching the problem in front of you to the right software command, hardware tool, or device command, and reading the result correctly.

## Software tools

### Protocol analyzer

A protocol analyzer (packet capture tool) records frames and decodes every header and field. It answers questions no other tool can: Is the DHCP server replying at all? Is the TCP handshake completing? Which side sends the reset? Wireshark is the best-known graphical analyzer. Remember that a capture only sees traffic that reaches the capture point, so on a switched network you may need a port mirror (SPAN) or a network tap.

### Command-line tools

| Tool | What it does | Typical use |
|------|--------------|-------------|
| `ping` | Sends ICMP echo requests and reports replies and round-trip time | Basic reachability and latency |
| `tracert` (Windows) / `traceroute` (Linux, macOS) | Lists each router hop along the path | Find where traffic stops or slows |
| `nslookup` | Queries DNS servers | Check name resolution on most platforms |
| `dig` | Detailed DNS queries | Inspect records, TTLs, and which server answered |
| `tcpdump` | Command-line packet capture | Capture on servers or appliances with no GUI |
| `netstat` | Shows connections, listening ports, and routing information | Is a service listening? What is connected? |
| `ipconfig` (Windows) | Shows and manages IP settings | View address, mask, gateway, DNS; renew a lease |
| `ifconfig` / `ip` (Linux, macOS) | Show and configure interfaces | `ip` is the modern Linux replacement for `ifconfig` |
| `arp` | Shows or edits the IP-to-MAC cache | Find duplicate IPs or wrong gateway MACs |

A few examples worth recognising:

```
ping 192.0.2.10
tracert 198.51.100.25
traceroute 198.51.100.25
nslookup intranet.example.com
dig example.com MX
ipconfig /all
ipconfig /release
ipconfig /renew
ip addr show
ip route show
netstat -an
arp -a
tcpdump -i eth0 port 53
```

How these tools work together:

- `ping` the gateway first. Success means the local link and IP settings are probably fine.
- If a remote site is unreachable, `traceroute`/`tracert` shows the last hop that answered.
- If an IP address works but the name fails, the problem is DNS, so turn to `nslookup` or `dig`.
- If the network path is fine but the application fails, use `netstat` on the server to confirm the service is listening on the expected port.

Note that many firewalls block ICMP, so a failed `ping` does not always mean the host is down.

### Nmap

Nmap is a network scanner. It discovers live hosts, finds open ports, and can identify running services and operating systems. Troubleshooting uses include confirming a port is open through a firewall and finding unknown devices on a subnet. Only scan networks you are authorised to scan.

```
nmap -sV 10.10.20.0/24
```

### LLDP and CDP

Discovery protocols let directly connected devices advertise who they are: device name, model, the port they are connected through, and often the management address and VLAN.

- **LLDP** (Link Layer Discovery Protocol) is a vendor-neutral IEEE standard.
- **CDP** (Cisco Discovery Protocol) is Cisco proprietary.

They are ideal for answering "what is plugged into this port?" without walking to the wiring closet.

```
show lldp neighbors
show cdp neighbors detail
```

### Speed tester

A speed test measures real-world throughput, latency, and sometimes jitter, either to an internet test server or between two internal hosts (`iperf3` is a common internal option). It tells you whether a circuit delivers what you pay for and gives a baseline for comparison.

## Hardware tools

| Tool | What it does | When to use it |
|------|--------------|----------------|
| **Toner and probe** | Puts a tone on a cable that a probe can hear at the other end | Tracing an unlabelled cable through a bundle or patch panel |
| **Cable tester** | Checks wiring continuity, pin-out, opens, shorts, and crossed or split pairs; certifiers also measure performance | Verifying new terminations or suspect cables |
| **Network tap** | A device inserted inline that copies all traffic to a monitoring port | Reliable full-duplex capture for analysis or security monitoring |
| **Wi-Fi analyzer** | Shows SSIDs, channels, signal strength, and interference | Site surveys, channel planning, coverage gaps |
| **Visual fault locator** | Shines bright visible light into fiber | Finding breaks, tight bends, or bad connectors on fiber runs; confirming fiber continuity |

A basic cable tester confirms the wires are connected correctly; a **certifier** goes further and proves the cable meets a category's performance standard (attenuation, crosstalk, and so on).

## Basic network device commands

Switches and routers have built-in commands that are often the fastest route to an answer. The examples below use common Cisco-style syntax; other vendors have equivalents.

| Command | What it shows | Troubleshooting use |
|---------|---------------|---------------------|
| `show mac address-table` | MAC addresses learned on each port and VLAN | Find which port a device is on; spot MAC flapping from loops |
| `show ip route` | The routing table | Confirm a route or default route exists |
| `show interfaces` | Status, speed, duplex, and error counters | Spot CRC errors, drops, duplex mismatch, down ports |
| `show running-config` | The active configuration | Verify settings or compare against a known-good config |
| `show ip arp` | The device's ARP table | Map IP addresses to MAC addresses |
| `show vlan brief` | VLANs and their assigned access ports | Confirm a port is in the right VLAN |
| `show power inline` | PoE usage per port and remaining budget | Find PoE budget or power class problems |

## Choosing the right tool

| Situation | Best first tool |
|-----------|-----------------|
| Need to find which wall jack connects to patch panel port 24 | Toner and probe |
| Website loads by IP but not by name | `nslookup` or `dig` |
| Traffic to a branch office dies somewhere along the path | `tracert` / `traceroute` |
| Need to see exactly why a TLS handshake fails | Protocol analyzer |
| Need to know which switch port a laptop is plugged into | `show mac address-table` |
| Need to know what device sits on the other end of an uplink | LLDP or CDP |
| Fiber link down; suspect a break in a patch cord | Visual fault locator |
| Users report weak Wi-Fi in one wing | Wi-Fi analyzer |
| Confirm a server is listening on TCP 443 | `netstat` (on the server) or Nmap (from another host) |

## Exam tips

- Windows uses `tracert`; Linux and macOS use `traceroute`.
- `dig` and `nslookup` are for **DNS**; if `ping` by IP works but by name fails, think DNS.
- **LLDP** is the open standard; **CDP** is Cisco proprietary.
- A **toner and probe** traces cables; a **cable tester** verifies wiring; a **visual fault locator** finds fiber breaks.
- `show interfaces` is where you find **CRC errors, drops, speed, and duplex**.
- `arp -a` helps detect **duplicate IP addresses** and confirm the gateway's MAC address.

## Check yourself

1. Which tool would you use to see every packet in a failing DHCP exchange?
**Answer:** A protocol analyzer (or `tcpdump` on the command line).

2. An uplink on a switch is unlabelled. Which protocols can tell you the name of the device on the other end and the port it uses?
**Answer:** LLDP or CDP, which advertise the neighbouring device's identity and port.

3. What is the Linux command that replaces `ifconfig` for viewing addresses and routes?
**Answer:** `ip` (for example, `ip addr` and `ip route`).

4. Which switch command shows how much PoE budget remains?
**Answer:** `show power inline` (or the platform's equivalent).
