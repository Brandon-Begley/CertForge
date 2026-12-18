A network is more than cables and computers. It is built from specialized appliances that each solve one problem well: moving traffic, filtering it, watching it, sharing load, or storing data. Knowing what each one does, and where it sits, is the foundation for designing and troubleshooting any network.

## Physical versus virtual appliances

Every appliance in this lesson can come in two forms:

- **Physical appliances** are dedicated hardware boxes with purpose-built chips, ports, and power supplies. They usually deliver predictable, high throughput and are common at network edges and in data center cores.
- **Virtual appliances** are software images that run on a hypervisor or in a cloud provider. They are quick to deploy, easy to clone, and scale by adding compute resources. Running network functions this way is often called **network functions virtualization (NFV)**.

The function is the same either way. A virtual firewall still inspects and filters traffic; it just shares hardware with other workloads. On the exam, read the scenario: if it mentions rapid deployment, cloud, or a hypervisor, a virtual appliance is usually the better fit.

## Core appliances

### Router

A **router** works at Layer 3. It connects different IP networks and forwards packets based on a **routing table**, which it builds from directly connected networks, static routes, and dynamic routing protocols. Routers separate broadcast domains: a broadcast on one interface is not forwarded out another. Your home "router" is really several appliances in one box (router, switch, access point, firewall, and often a DHCP server).

### Switch

A **switch** works at Layer 2. It learns the source MAC address of each incoming frame and records it in its **MAC address table** (also called a CAM table). When a frame arrives for a known MAC address, the switch sends it only out the matching port. Unknown destinations and broadcasts are flooded out all ports in the same VLAN. Each switch port is its own collision domain.

A **Layer 3 switch** adds routing, which is handy for moving traffic between VLANs at high speed inside a building.

### Firewall

A **firewall** enforces rules about what traffic may pass between zones, such as the internet and the internal network. Common types:

| Type | What it looks at |
|---|---|
| Packet filter (stateless) | Each packet on its own: addresses, protocol, ports |
| Stateful firewall | Tracks connections, so reply traffic for an allowed session is permitted automatically |
| Next-generation firewall (NGFW) | Adds application awareness, user identity, and often built-in intrusion prevention and TLS inspection |

Firewall rules are usually processed top to bottom, and most firewalls end with an implicit "deny all" for anything not explicitly allowed.

### IDS and IPS

- An **intrusion detection system (IDS)** watches a copy of traffic (for example, from a switch's mirror port or a network tap) and **alerts** when it sees something suspicious. Because it is out of band, it cannot stop the traffic itself.
- An **intrusion prevention system (IPS)** sits **inline**, so all traffic passes through it. It can **drop or block** malicious traffic in real time.

Both use **signature-based** detection (matching known attack patterns) and **anomaly or behavior-based** detection (flagging traffic that deviates from a learned baseline). The tradeoff: an inline IPS can block attacks, but a false positive can block legitimate traffic, and a failed IPS can interrupt the link if it is not designed to fail open.

### Load balancer

A **load balancer** spreads incoming requests across a pool of servers so no single server is overwhelmed and a failed server can be taken out of rotation. It typically uses **health checks** to confirm servers are responding. Distribution methods include **round robin**, **least connections**, and weighted variants. Many load balancers can also terminate TLS and keep a client "stuck" to the same server (session persistence). Users connect to a single virtual IP address and never see the individual servers.

### Proxy server

A **proxy** makes requests on behalf of clients.

- A **forward proxy** sits in front of internal users going out to the internet. It can cache content, filter URLs, and log activity.
- A **reverse proxy** sits in front of servers and receives requests from outside clients. It can hide the internal server layout, terminate TLS, and cache responses. Load balancers are often a specialized kind of reverse proxy.

### NAS and SAN

Both are about storage, but they present it differently:

| | NAS (network-attached storage) | SAN (storage area network) |
|---|---|---|
| Access type | **File-level** | **Block-level** |
| What clients see | A shared folder or network drive | What looks like a local disk |
| Common protocols | SMB, NFS | Fibre Channel, iSCSI, FCoE |
| Typical use | Shared files for users, backups | Databases, virtualization hosts |

A simple way to remember it: a NAS is a box on the network that shares files; a SAN is a separate network whose job is to deliver raw disk blocks to servers.

### Wireless access point and controller

A **wireless access point (AP)** bridges wireless clients onto the wired network. It advertises one or more SSIDs and handles the radio side of the connection.

In larger deployments, APs are managed by a **wireless LAN controller (WLC)**. Such APs are often called **lightweight** or **thin** APs, while an AP configured on its own is **autonomous** or **thick**. The controller centralizes configuration, firmware updates, channel and power planning, client roaming, and security policy. Controllers can be physical, virtual, or cloud-hosted.

## Applications: content delivery network

A **content delivery network (CDN)** is a geographically distributed set of servers that cache copies of content (images, video, scripts, software downloads) close to users. When someone requests a file, the CDN serves it from a nearby **edge** location instead of the origin server far away. The results are lower latency, less load on the origin, and better resilience against traffic spikes and some denial-of-service attacks.

## Network functions

### VPN

A **virtual private network (VPN)** creates an encrypted tunnel across an untrusted network such as the internet.

- **Site-to-site VPNs** connect whole networks, such as a branch office to headquarters, usually between two firewalls or routers. Users do not need to do anything.
- **Client-to-site (remote access) VPNs** connect a single device to the corporate network using client software or a browser.
- With **full tunnel**, all of the remote client's traffic goes through the VPN. With **split tunnel**, only traffic for corporate networks uses the tunnel and everything else goes straight to the internet.
- A **clientless** VPN typically uses a web browser and TLS to give access to specific internal applications.

### QoS

**Quality of service (QoS)** prioritizes some traffic over others when links are busy. Real-time traffic such as voice and video is sensitive to **latency**, **jitter** (variation in delay), and **packet loss**, so it gets priority over bulk transfers like backups. QoS uses classification and marking (for example, **DSCP** values in the IP header or **802.1p** class-of-service bits in an 802.1Q VLAN tag), then queuing, shaping, or policing based on those marks.

### TTL

**Time to live (TTL)** appears in two common contexts:

- In an **IPv4 header**, TTL is a counter that each router decrements by 1. When it reaches 0, the router discards the packet and usually sends an ICMP "time exceeded" message back to the sender. This prevents packets from looping forever. IPv6 uses the same idea under the name **hop limit**. The `traceroute` (`tracert` on Windows) tool works by deliberately sending packets with increasing TTL values.
- In **DNS**, TTL is the number of seconds a resolver may cache a record before asking again. Lowering DNS TTL before a planned change helps the change take effect faster.

## Exam tips

- Switch = MAC addresses and Layer 2; router = IP addresses, Layer 3, and separates broadcast domains.
- IDS detects and alerts (out of band); IPS sits inline and can block.
- NAS is file-level (SMB/NFS); SAN is block-level (Fibre Channel/iSCSI).
- Forward proxy protects and controls clients; reverse proxy protects and fronts servers.
- Lightweight APs need a wireless LAN controller; autonomous APs are configured individually.
- Watch which TTL a question means: IP hop counter or DNS cache lifetime.

## Check yourself

1. A security team wants a device that can automatically drop traffic matching a known exploit signature. Should they deploy an IDS or an IPS?
**Answer:** An IPS, because it sits inline and can block traffic; an IDS only alerts.

2. A database server needs storage that appears to it as a local disk. Which storage technology fits?
**Answer:** A SAN, which provides block-level storage.

3. What happens to an IPv4 packet whose TTL reaches zero at a router?
**Answer:** The router discards it and normally returns an ICMP time exceeded message to the sender.

4. What is the main benefit of a CDN for users far from the origin server?
**Answer:** Lower latency, because content is served from a nearby edge server.
