Networks are increasingly defined in software, managed as code, and secured on the assumption that attackers may already be inside. These ideas show up in job postings and design discussions constantly, so you need to know what each one solves and when it applies.

## Software-defined networking (SDN)

Traditional network devices each combine two jobs in one box:

- The **control plane** decides where traffic should go (routing protocols, building tables).
- The **data plane** (also called the forwarding plane) actually moves packets based on those decisions.

**SDN** separates these. A central **controller** holds the control logic and programs many devices at once, while the devices themselves focus on forwarding. A third layer, the **management plane**, covers how administrators and tools configure and monitor everything.

SDN is often described in layers: an **application layer** (the tools and business logic asking for network behavior), a **control layer** (the controller), and an **infrastructure layer** (the switches and routers). The controller talks "north" to applications through northbound APIs and "south" to devices through southbound APIs.

The payoff is consistency and speed: one change at the controller can update policy across hundreds of devices without logging into each one.

## SD-WAN

**SD-WAN** applies software-defined ideas to the wide area network that links branch offices, data centers, and cloud services. Key characteristics:

| Feature | What it means in practice |
|---|---|
| **Application aware** | Identifies traffic by application and sends it over the best path, such as voice over the lowest-latency link and backups over the cheapest one |
| **Zero-touch provisioning** | A new branch device can be shipped, plugged in, and pull its configuration from the central controller automatically |
| **Transport agnostic** | Works over any mix of links: broadband, MPLS, cellular, or fiber |
| **Central policy management** | Administrators define routing and security policy once and push it to every site |

A typical win: a branch with a broadband line and a 5G backup can use both actively, steering traffic based on live link quality instead of waiting for one link to fail completely.

## VXLAN

Traditional VLANs use a 12-bit ID, which allows about 4,094 usable VLANs and only works within one Layer 2 domain. That is not enough for large multi-tenant data centers or for stretching networks between sites.

**VXLAN** (Virtual Extensible LAN) solves both problems:

- It **encapsulates Layer 2 Ethernet frames inside UDP packets** (UDP port `4789` by default), so they can cross a routed Layer 3 network.
- It uses a **24-bit VXLAN Network Identifier (VNI)**, allowing roughly 16 million separate segments.

A common use is **data center interconnect (DCI)**: making two data centers appear to share the same Layer 2 network so virtual machines can move between them without changing addresses. The devices that wrap and unwrap the frames are called VXLAN tunnel endpoints (VTEPs).

## Zero trust architecture (ZTA)

Older designs trusted anything inside the firewall. **Zero trust** assumes no user, device, or network location is trusted by default. Every request must prove itself.

Core principles:

- **Policy-based authentication:** decide access using policies that consider identity, device health, location, and time, not just a password.
- **Authorization for each resource:** being allowed onto the network does not mean being allowed into every application.
- **Least privilege access:** grant only the minimum rights needed, for only as long as needed.
- Verify continuously, not just once at login.

Zero trust ties directly to east-west traffic concerns: by checking every connection, it limits how far an attacker can move after compromising one system.

## SASE and SSE

As users and applications moved out of the office and into the cloud, sending all traffic back to headquarters for inspection became slow and awkward.

- **Secure Service Edge (SSE)** delivers security functions as cloud services close to the user. These typically include a secure web gateway, a cloud access security broker (CASB), and zero trust network access (ZTNA).
- **Secure Access Service Edge (SASE)** combines SSE security with SD-WAN networking into a single cloud-delivered service.

A simple way to remember it: **SASE = SD-WAN + SSE**. Both follow the user wherever they connect instead of assuming they sit behind a corporate firewall.

## Infrastructure as code (IaC)

**Infrastructure as code** means defining network and server configuration in text files that tools can apply automatically, instead of typing commands device by device.

### Automation building blocks

- **Playbooks, templates, and reusable tasks:** a playbook describes the steps to run; templates fill in per-device values like hostnames and IP addresses; reusable tasks let you write a step once and use it everywhere.
- **Configuration drift and compliance:** drift happens when a device's running config slowly diverges from the approved standard through manual tweaks. IaC tools compare the actual state to the defined state, report differences, and can correct them.
- **Upgrades:** firmware and software updates can be rolled out consistently in controlled batches.
- **Dynamic inventories:** instead of a hand-maintained device list, the tool queries a source of truth (such as a cloud provider or management system) to discover what exists right now.

### Source control

Because configuration is just text, it belongs in a version control system, the same way developers manage code.

- **Version control** records every change: who made it, when, and why. You can roll back to any earlier version.
- A **central repository** gives the team one authoritative copy.
- **Branching** lets someone work on a change in isolation, test it, and merge it back when ready.
- **Conflict identification** flags when two people changed the same lines, so the conflict is resolved deliberately instead of one change silently overwriting the other.

```text
main branch:   approved switch configs
feature branch: add VLAN 40 for new lab  -> review -> merge to main -> automation applies it
```

## IPv6 addressing

### Why IPv6

IPv4 offers about 4.3 billion addresses, which is not enough for today's internet. NAT has stretched the supply, but the long-term fix is **IPv6**, with **128-bit** addresses and an enormously larger address space. **Mitigating address exhaustion** is the main driver.

IPv6 addresses are written as eight groups of four hexadecimal digits separated by colons. Leading zeros in a group can be dropped, and one run of all-zero groups can be replaced with `::` (only once per address). For example, `2001:0db8:0000:0000:0000:0000:0000:0001` shortens to `2001:db8::1`.

### Compatibility approaches

IPv4 and IPv6 cannot talk to each other directly, so networks use transition methods:

| Method | How it works | When it fits |
|---|---|---|
| **Dual stack** | Devices run IPv4 and IPv6 at the same time and use whichever the destination supports | The most common approach during migration |
| **Tunneling** | IPv6 packets are wrapped inside IPv4 packets to cross an IPv4-only network (or the reverse) | Connecting IPv6 islands across an IPv4 core |
| **NAT64** | A translator converts between IPv6 and IPv4 so IPv6-only clients can reach IPv4-only servers, usually paired with DNS64 | IPv6-only networks that still need access to IPv4 content |

## Exam tips

- SDN separates the control plane from the data plane and centralizes control in a controller.
- Zero-touch provisioning, application awareness, and transport independence are SD-WAN features.
- VXLAN carries Layer 2 frames over Layer 3 using UDP and a 24-bit identifier; think "data center interconnect" and "more than 4,094 segments."
- Zero trust means never trusting by location; look for least privilege and continuous verification.
- SASE combines SD-WAN with cloud-delivered security (SSE).
- Configuration drift is solved by IaC comparing real state to desired state; version control solves "who changed what."

## Check yourself

1. Which SD-WAN feature lets a branch router configure itself when it is first plugged in?
**Answer:** Zero-touch provisioning.

2. Why can VXLAN support far more segments than VLANs?
**Answer:** It uses a 24-bit network identifier instead of the 12-bit VLAN ID.

3. An IPv6-only mobile network must let customers reach IPv4-only websites. Which method fits?
**Answer:** NAT64, usually together with DNS64.

4. A switch config was changed by hand and no longer matches the approved standard. What is this called?
**Answer:** Configuration drift.
