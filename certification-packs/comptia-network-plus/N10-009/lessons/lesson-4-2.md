You cannot defend against something you cannot recognize. This lesson walks through the attacks a network technician is most likely to meet, what each one does to the network, and the controls that blunt it, so that symptoms in the field point you toward the right cause.

## How to think about attacks

For each attack, ask three questions:

1. **What layer does it target?** Layer 2 attacks (MAC, ARP, VLAN) only work inside the local network; others work from anywhere.
2. **Which CIA goal does it hurt?** Confidentiality, integrity or availability.
3. **What breaks it?** Usually a specific switch feature, a protocol change, or user training.

## Denial-of-service attacks

### DoS and DDoS

A **denial-of-service (DoS)** attack tries to make a service unavailable, usually by exhausting bandwidth, connection tables, CPU or memory. A **distributed denial-of-service (DDoS)** attack does the same thing from many sources at once, often a botnet of compromised devices. Because traffic comes from thousands of addresses, simply blocking one IP does not help.

- **Impact:** availability. Customers cannot reach the website, VPN users cannot connect.
- **Defenses:** upstream DDoS scrubbing services or ISP filtering, rate limiting, enough capacity and redundancy, and firewalls or load balancers that can drop malformed or excessive traffic.

## Layer 2 attacks

These attacks abuse protocols that were designed for trusted local networks and have little or no built-in authentication.

### MAC flooding

A switch learns which MAC address lives on which port and stores this in its MAC address table (CAM table). The table has a limited size. In a MAC flooding attack, a device sends frames with huge numbers of fake source MAC addresses until the table fills. When the switch cannot learn new entries, it floods unknown unicast frames out of all ports in the VLAN, behaving like a hub.

- **Impact:** confidentiality (the attacker can now see traffic meant for others) and performance.
- **Defense:** **port security** that limits how many MAC addresses a port may learn and shuts down or restricts the port when the limit is exceeded.

### ARP spoofing and ARP poisoning

ARP maps IPv4 addresses to MAC addresses, and hosts accept ARP replies without proof. An attacker can send forged ARP messages claiming that the default gateway's IP belongs to the attacker's MAC. Victims update their ARP cache (it is now "poisoned") and send traffic to the attacker.

- **ARP spoofing** usually describes sending the forged messages; **ARP poisoning** describes the resulting corrupted caches. Exam questions often treat them as two sides of the same attack.
- **Impact:** confidentiality and integrity; commonly used to set up an on-path attack.
- **Defenses:** **Dynamic ARP Inspection (DAI)**, which checks ARP messages against a trusted table (often built by DHCP snooping), plus segmentation and encrypted protocols so intercepted data is unreadable.

### VLAN hopping

VLAN hopping lets traffic reach a VLAN the attacker should not be on. Two classic methods:

- **Switch spoofing:** the attacking device pretends to be a switch and negotiates a trunk link, gaining access to multiple VLANs.
- **Double tagging:** the attacker sends a frame with two 802.1Q tags. The first switch strips the outer tag (matching the native VLAN) and forwards the frame, and the next switch reads the inner tag and delivers it into the target VLAN. This is one-way traffic.

- **Impact:** breaks segmentation; can expose sensitive VLANs.
- **Defenses:** disable automatic trunk negotiation on access ports, set access ports statically to access mode, change the native VLAN to an unused VLAN, and avoid using the native VLAN for user traffic.

## DNS attacks

### DNS spoofing and DNS poisoning

DNS turns names into IP addresses. If an attacker can supply a false answer, users can be sent to a malicious server while their browser shows the right name.

- **DNS spoofing** is answering a query with forged data.
- **DNS (cache) poisoning** is getting a resolver to store a forged record, so every client that asks gets the bad answer until it expires.
- **Impact:** integrity of name resolution; leads to credential theft and malware delivery.
- **Defenses:** **DNSSEC**, which lets resolvers validate that records were signed by the zone owner; patched and well-configured resolvers; and encrypted DNS options. HTTPS certificate checks also help users notice a fake site.

## Rogue devices and services

### Rogue DHCP server

An unauthorized DHCP server hands out addresses, often with a malicious default gateway or DNS server. Sometimes it is malicious, and sometimes it is a consumer router someone plugged in.

- **Impact:** clients get wrong settings; traffic may be redirected or simply fail.
- **Defense:** **DHCP snooping**, which marks only certain switch ports as trusted to send DHCP server messages and drops offers from untrusted ports.

### Rogue access point

A rogue AP is any wireless access point connected to the network without authorization. It creates a back door around the firewall and wired security controls.

- **Defenses:** wireless intrusion detection or prevention, regular site surveys, and 802.1X on switch ports so an unknown device cannot simply plug in and work.

### Evil twin

An evil twin is a malicious AP that copies the SSID (and sometimes other details) of a legitimate network to trick users into connecting. Unlike a rogue AP, it may not be connected to your network at all; it targets your users.

- **Impact:** credential theft, on-path interception.
- **Defenses:** WPA2/WPA3-Enterprise with 802.1X and server certificate validation on clients, wireless monitoring, and user awareness.

## On-path attacks

An **on-path attack** (formerly called man-in-the-middle) places the attacker between two parties so traffic flows through them. ARP poisoning, rogue DHCP, evil twins and DNS poisoning are all ways to get on path.

- **Impact:** the attacker can read, change or drop traffic.
- **Defenses:** strong encryption with proper certificate validation (TLS, SSH, IPsec), plus the Layer 2 protections above.

## Social engineering

Social engineering attacks people rather than technology.

| Technique | What happens | Defense |
|---|---|---|
| **Phishing** | Fake messages lure users to click links, open attachments or reveal credentials | Training, email filtering, MFA |
| **Dumpster diving** | Searching trash for documents, notes or old media with useful information | Shredding, secure media disposal |
| **Shoulder surfing** | Watching someone type a password or view sensitive data | Privacy screens, awareness |
| **Tailgating** | Following an authorized person through a secured door without badging | Access control vestibules, security guards, a culture of challenging strangers |

Phishing has variants by channel and target, such as voice (vishing), SMS (smishing), and targeted messages to specific people (spear phishing).

## Malware

Malware is any malicious software. Common types:

- **Virus:** attaches to a file or program and spreads when that host is run.
- **Worm:** spreads by itself across the network without user action, often consuming bandwidth.
- **Trojan:** pretends to be legitimate software while hiding a malicious function.
- **Ransomware:** encrypts data and demands payment for the key; hits availability hard.
- **Spyware and keyloggers:** quietly collect information.
- **Rootkit:** hides deep in the system to keep privileged access and avoid detection.

Defenses include endpoint protection, patching, least privilege, email and web filtering, segmentation to slow spread, and tested offline backups.

## Summary table

| Attack | Main impact | Key defense |
|---|---|---|
| DDoS | Availability | Upstream filtering, rate limiting, capacity |
| MAC flooding | Confidentiality | Port security |
| ARP poisoning | Confidentiality, integrity | Dynamic ARP Inspection |
| VLAN hopping | Segmentation bypass | Disable trunk negotiation, unused native VLAN |
| DNS poisoning | Integrity | DNSSEC, hardened resolvers |
| Rogue DHCP | Integrity, availability | DHCP snooping |
| Evil twin | Confidentiality | 802.1X with certificate validation |
| Ransomware | Availability | Backups, patching, endpoint protection |

## Exam tips

- MAC flooding makes a switch behave like a hub; the fix is port security.
- Rogue DHCP is stopped by DHCP snooping; ARP poisoning is stopped by Dynamic ARP Inspection.
- A rogue AP is plugged into your network; an evil twin imitates your SSID to lure your users.
- Double tagging relies on the native VLAN, so changing the native VLAN to an unused one defends against it.
- Worms spread without user help; viruses need a host file to be run.
- Many "how did the attacker get on path" questions are really asking about ARP, DHCP, DNS or rogue wireless.

## Check yourself

1. After an attack, a switch begins sending all unicast frames out every port. What attack is likely, and what feature prevents it?
**Answer:** MAC flooding; port security limits the number of MAC addresses per port.

2. Users report a second network with the same name as the corporate Wi-Fi in the parking lot. What is this called?
**Answer:** An evil twin.

3. Which switch feature drops DHCP offers that arrive on untrusted ports?
**Answer:** DHCP snooping.

4. Which CIA goal does ransomware primarily attack?
**Answer:** Availability, because the data is encrypted and cannot be used.
