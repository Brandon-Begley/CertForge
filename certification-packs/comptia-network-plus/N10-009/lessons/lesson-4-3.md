Knowing the attacks is only half the job; the other half is configuring the network so those attacks fail. This lesson covers the everyday defensive features you will apply on switches, routers, firewalls and wireless gear, and how to pick the right one for a given scenario.

## Device hardening

Hardening means reducing a device's **attack surface**: the number of ways it can be reached or abused. Out of the box, many devices favor convenience over security.

### Core hardening steps

- **Change default passwords** and default usernames. Default credentials are widely published, so leaving them in place is one of the most common causes of compromise.
- **Disable unused ports.** Administratively shut down switch ports that are not in use and place them in an unused VLAN, so a person cannot simply plug in.
- **Disable unneeded services.** Turn off services you do not use, such as cleartext Telnet or HTTP management, and replace them with secure versions like SSH and HTTPS.
- **Keep firmware and software updated** to close known vulnerabilities.
- **Restrict management access** to specific admin subnets or a dedicated management network.
- **Log and back up configurations** so changes can be reviewed and restored.

A quick way to remember: anything you are not using is something you have to defend for no benefit, so turn it off.

## Network access control (NAC)

NAC decides whether a device may join the network, and sometimes what it can reach once connected. It can check identity, device type and posture (for example whether antivirus is running) before granting access. NAC on the exam mainly shows up through three features.

### Port security

Port security is a switch feature that limits which or how many MAC addresses can use a port.

- You can set a maximum number of MAC addresses per port (often `1` for a desk port).
- You can allow addresses to be learned dynamically or remember the first ones seen ("sticky" learning on many platforms).
- When a violation occurs, the port can drop the offending frames, drop and log them, or shut down entirely, depending on the configured violation mode.

Port security stops MAC flooding and makes it harder to plug an unauthorized switch or AP into a wall jack.

### 802.1X

IEEE 802.1X is port-based network access control. It uses three roles:

| Role | What it is |
|---|---|
| **Supplicant** | The client device requesting access |
| **Authenticator** | The switch or wireless access point controlling the port |
| **Authentication server** | Usually a RADIUS server that checks the credentials |

Until the supplicant authenticates, the authenticator allows only authentication traffic (EAP) through the port. After success, the port opens, and the RADIUS server can even tell the switch which VLAN to place the user in. 802.1X is used on both wired ports and WPA2/WPA3-Enterprise wireless.

### MAC filtering

MAC filtering allows or denies devices based on their MAC address. It is simple, but weak on its own: MAC addresses are sent in the clear and can be changed in software, so an attacker can copy an allowed address. Treat it as a minor extra layer, not real authentication.

### Comparing the three

| Feature | Strength | Best use |
|---|---|---|
| MAC filtering | Low | Small networks, extra layer only |
| Port security | Medium | Limit devices per port, stop MAC flooding |
| 802.1X | High | Authenticate users or devices before any access |

## Key management

Encryption is only as strong as the protection of its keys. Key management covers the whole life cycle:

- **Generation** using strong, random keys of an appropriate length.
- **Distribution** to the systems that need them through a secure channel.
- **Storage** in protected locations such as hardware security modules (HSMs) or trusted platform modules (TPMs), never in plaintext scripts or shared documents.
- **Rotation** on a schedule, and immediately if compromise is suspected.
- **Revocation and destruction** when keys are retired, including revoking related certificates.

Pre-shared keys (for example a Wi-Fi passphrase or VPN PSK) are a key management problem too: when someone leaves the organization, any key they knew should be changed.

## Security rules

### Access control lists (ACLs)

An ACL is an ordered list of permit and deny rules applied to traffic on a router, firewall or Layer 3 switch. Rules can match on source and destination IP, protocol, and port.

Key behaviors to remember:

- Rules are processed **top to bottom**, and the **first match wins**.
- Most platforms end with an **implicit deny**: traffic not matched by any rule is dropped.
- Place specific rules above general ones, or the general rule will catch the traffic first.

Example of rule order, written as plain text rather than any vendor's syntax:

```
1  permit  tcp  10.10.20.0/24  ->  10.10.50.10  port 443
2  deny    ip   10.10.20.0/24  ->  10.10.50.0/24
3  permit  ip   any            ->  any
```

Here the 10.10.20.0/24 network can reach one server over HTTPS, is blocked from the rest of the 10.10.50.0/24 server subnet, and other traffic is allowed. If lines 1 and 2 were swapped, the HTTPS traffic would be denied.

### URL filtering

URL filtering allows or blocks web requests based on the website address or its category (for example gambling, malware or social media). It is often done by a proxy, a next-generation firewall or a cloud security service, and helps stop users from reaching known malicious sites.

### Content filtering

Content filtering inspects the actual content of traffic, not just the address. It can block file types, detect malware in downloads, or flag sensitive data leaving the network. Because modern traffic is mostly encrypted, deep content filtering may require the filtering device to decrypt and inspect TLS traffic, which has privacy and policy implications.

## Zones

Networks are divided into **zones** of different trust levels, with firewalls controlling traffic between them.

- **Trusted zone:** the internal network the organization controls.
- **Untrusted zone:** the internet or any network you do not control.
- **Screened subnet** (previously called a DMZ): a zone for public-facing servers such as web, mail or DNS servers. The internet can reach these services, but they are separated from the internal network, so a compromised web server does not give direct access to internal systems.

A typical rule set allows the internet to reach only specific ports on screened subnet servers, allows the internal network to reach the screened subnet for management, and tightly limits or blocks connections from the screened subnet into the internal network.

## Choosing the right control

| Scenario | Best control |
|---|---|
| Someone keeps plugging a personal switch into a conference room jack | Port security, or 802.1X |
| Only domain-joined laptops should get network access | 802.1X with NAC posture checks |
| Block staff from known malicious websites | URL filtering |
| Stop employees from downloading executable files | Content filtering |
| Public web server must be reachable but isolated | Place it in the screened subnet |
| A router still accepts the factory admin login | Device hardening: change default passwords |
| Accounting subnet must not reach the HR server | ACL on the router or firewall between them |

## Exam tips

- If the question says "authenticate before granting port access," the answer is 802.1X; RADIUS is the server it usually talks to.
- MAC filtering is easy to bypass by spoofing an allowed MAC address.
- ACLs are read top to bottom with first match wins and an implicit deny at the end.
- Public-facing servers belong in the screened subnet, not the internal trusted zone.
- URL filtering judges where traffic goes; content filtering judges what is inside it.
- Hardening questions usually want the simplest fix first: change default credentials, disable unused ports and services, patch.

## Check yourself

1. Name the three roles in 802.1X.
**Answer:** Supplicant (client), authenticator (switch or AP), and authentication server (usually RADIUS).

2. An ACL has no rule that matches a packet. What usually happens to it?
**Answer:** It is dropped by the implicit deny at the end of the list.

3. Why is MAC filtering considered weak?
**Answer:** MAC addresses are visible on the network and can be changed in software, so an attacker can impersonate an allowed device.

4. Where should a company place its public mail server?
**Answer:** In the screened subnet, separated from the internal network by firewall rules.
