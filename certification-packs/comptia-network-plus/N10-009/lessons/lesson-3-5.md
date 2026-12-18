Users need to reach the network from home and branch offices, and administrators need to reach devices even when the network itself is broken. Choosing the right access and management method balances convenience, security, and resilience.

## VPNs: reaching the network remotely

A virtual private network creates an encrypted tunnel across an untrusted network such as the internet, so traffic inside it is protected from eavesdropping and tampering.

### Site-to-site VPN

A site-to-site VPN connects two networks, such as a branch office and headquarters.

- The tunnel is built between gateways (routers or firewalls) at each site.
- End users do not run any VPN software; their traffic is tunneled automatically when it is destined for the other site.
- IPsec is the most common technology. Its key exchange (IKE) uses UDP 500, and UDP 4500 is used when NAT traversal is needed.
- Tunnels are often configured to stay up permanently.

### Client-to-site VPN

A client-to-site (remote access) VPN connects a single user's device to the organization's network.

- The user runs a VPN client, or uses a browser for clientless access.
- Commonly built with SSL/TLS-based VPNs or IPsec.
- The user authenticates, ideally with multifactor authentication.

### Clientless VPN

A **clientless** VPN uses a web browser and HTTPS to give users access to specific internal applications through a portal. Nothing extra is installed, which helps with unmanaged devices, but access is usually limited to web-based or portal-published applications rather than the full network.

### Split tunnel vs. full tunnel

| Mode | What goes through the tunnel | Advantages | Disadvantages |
|---|---|---|---|
| Full tunnel | All of the client's traffic, including internet browsing | Corporate security controls inspect everything | More load on the VPN concentrator and corporate internet link; added latency |
| Split tunnel | Only traffic for corporate networks; everything else goes directly to the internet | Less bandwidth used at headquarters; faster internet for users | Internet traffic bypasses corporate inspection; a compromised client is a bridge between the internet and the corporate network |

Organizations with strict inspection requirements tend to use full tunnel; those prioritizing performance and cloud apps often use split tunnel with endpoint protections.

## Connection methods for management

Administrators connect to network devices in several ways. Each has a place.

| Method | Description | Typical use |
|---|---|---|
| SSH | Encrypted command-line access, TCP 22 | Day-to-day CLI administration; replaces Telnet (TCP 23, cleartext) |
| GUI | Web interface (HTTPS) or a vendor management application | Visual configuration, dashboards, less CLI-savvy staff |
| API | Programmatic access, often REST over HTTPS | Automation, orchestration, integration with other tools |
| Console | Direct serial connection to the device's console port | Initial setup, password recovery, and access when the network is down |

### Console access

A console connection is a physical cable from a laptop or console server to the device's console port. Depending on the device this may be an RJ45 rollover cable, a USB console port, or a serial adapter. Typical settings for many devices are `9600` baud, 8 data bits, no parity, 1 stop bit, and no flow control, but always check the vendor's documentation. Because the console does not depend on IP connectivity, it works even when the device's network configuration is broken.

### Choosing between them

- Need to change one setting on one switch? SSH or GUI.
- Need to apply the same change to 300 switches? API or automation tooling.
- Locked out after a bad ACL or misconfigured management VLAN? Console.
- Never use Telnet or plain HTTP for management, because credentials travel in cleartext.

## Jump box (jump host)

A jump box is a hardened system that administrators connect to first, and from which they then connect onward to sensitive devices.

- Management interfaces only accept connections from the jump box's address, which shrinks the attack surface.
- All administrative sessions pass through one controlled point that can enforce MFA and record logging and session activity.
- The jump box itself must be tightly secured and patched, because compromising it gives access to everything behind it.

## In-band vs. out-of-band management

| Aspect | In-band management | Out-of-band management |
|---|---|---|
| Path | Uses the same network that carries production traffic | Uses a separate, dedicated path |
| Examples | SSH to a switch's management IP over the production LAN | Console server connected to device console ports; separate management network; cellular or dial-up modem link |
| Cost | Low; no extra infrastructure | Higher; extra hardware and links |
| Works during network outage? | No; if the production network is down, so is access | Yes; independent of the production network |
| Security | Management traffic shares the network with users unless segmented | Physically or logically isolated from user traffic |

Many organizations use in-band management for routine work and keep out-of-band access as a safety net. A common design places a **console server** in each rack or site, connected to every device's console port, and reaches that console server through a separate link such as a cellular modem.

Even for in-band management, best practice is to place management interfaces in a dedicated **management VLAN** and restrict which addresses can reach them.

## Exam tips

- Site-to-site VPNs connect networks via gateways; client-to-site VPNs connect individual devices.
- Split tunnel sends only corporate traffic through the VPN; full tunnel sends everything.
- Clientless VPN means browser-based access over HTTPS with no installed client.
- Console access works without IP connectivity and is the go-to for recovery and initial setup.
- Out-of-band management survives production network outages; in-band does not.
- A jump box centralizes and restricts administrative access to sensitive systems.

## Check yourself

1. A remote employee's video calls are slow because all traffic routes through headquarters. Which VPN setting change would help, and what is the trade-off?
**Answer:** Switching to split tunnel; internet traffic would then bypass corporate security inspection.

2. An administrator applies an ACL that blocks their own SSH session to a router. How can they regain access?
**Answer:** Through out-of-band access, such as the console port, directly or via a console server.

3. What is the main security benefit of a jump box?
**Answer:** It provides a single, hardened, monitored entry point so management interfaces only accept connections from it.

4. Which management method is best suited for pushing the same configuration to hundreds of devices?
**Answer:** An API, typically used through automation tools.
