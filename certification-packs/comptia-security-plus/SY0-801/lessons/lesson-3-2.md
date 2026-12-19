Good architecture decides where controls sit, who can reach what, and what happens when something breaks. Many scenario questions ask you to pick the right placement, access model, or failure behavior for a specific situation.

## Infrastructure considerations

### Security zones and device placement

A **security zone** groups systems that share a trust level and security requirements. Traffic between zones passes through a control point, usually a firewall, where policy is enforced.

| Zone | Typical contents | Trust |
|---|---|---|
| Untrusted (internet) | Everything outside the organization | None |
| Screened subnet (often still called a DMZ) | Public-facing web servers, mail gateways, reverse proxies | Low; reachable from the internet but isolated from internal systems |
| Internal / trusted | Workstations, internal applications | Higher, but still segmented |
| Restricted | Databases with sensitive data, domain controllers, management networks | Highest; tightly limited access |

**Device placement** follows from zones:

- Firewalls sit at zone boundaries.
- Intrusion prevention systems (IPS) are placed inline where they can block traffic; intrusion detection systems (IDS) can sit on a copy of the traffic, such as a span port or network tap, because they only alert.
- Web application firewalls sit in front of web applications.
- Load balancers and reverse proxies sit in the screened subnet to accept public connections.
- Jump servers (bastion hosts) give administrators a single, monitored entry point into restricted zones.
- Sensors and collectors go where they can see the traffic you need to monitor.

### Attack surface and diversity

Reducing the **attack surface** means removing unused services, closing unneeded ports, limiting which systems face the internet, and segmenting the rest. **Diversity** means not relying on a single vendor or technology for every layer. For example, using firewalls from two different vendors at different layers means one vendor's flaw does not open both. Diversity improves resilience but increases cost and the skills staff need.

## Zero Trust architecture

Zero Trust assumes no user, device, or network location is trusted by default. Every request is verified, every time, and access is granted only to what is needed.

- **User authentication**: strong identity checks, typically multifactor, with risk signals (location, time, behavior) used to decide whether to allow, challenge, or deny.
- **Device management**: the device is checked as well as the user. **Inventory** confirms it is a known, managed asset; **health** (posture) confirms it is patched, encrypted, and running its security agent. An unknown or unhealthy device gets reduced access or none.
- **Application access control**: users are connected to specific applications rather than whole networks. Even after login, they can only reach the apps their role allows.

Zero Trust separates a **control plane**, where a policy engine decides whether a request is allowed, from a **data plane**, where enforcement points carry out that decision on actual traffic.

## Secure communication and access

- **VPN**: an encrypted tunnel over an untrusted network. Common choices are IPsec (often for site-to-site links) and TLS-based VPNs (often for remote users). A **full tunnel** sends all of a remote user's traffic through the organization; a **split tunnel** sends only corporate traffic through it, saving bandwidth but reducing visibility.
- **Remote access**: remote desktop and similar tools should never be exposed directly to the internet. Put them behind a VPN or gateway with MFA.
- **Tunneling**: wrapping one protocol inside another, for example carrying traffic inside an encrypted SSH or IPsec tunnel. Attackers also use tunneling to hide traffic, so monitor for unexpected tunnels.
- **User management and user access**: provision accounts with only the rights a role needs (**least privilege**), review access regularly, and remove it promptly when people change roles or leave.
- **End-to-end encrypted messaging**: messages are encrypted on the sender's device and only decrypted on the recipient's, so the service provider cannot read them. This protects confidentiality but can conflict with records-retention or monitoring requirements.
- **Out-of-band management**: a separate network or connection (such as a dedicated management network or a console server) for administering devices. It keeps management traffic off production networks and lets admins reach equipment even when the main network is down.
- **File transfer**: replace unencrypted options such as FTP with SFTP, FTPS, or a managed file transfer platform that adds logging and access control.
- **Security Service Edge (SSE)**: a cloud-delivered set of security services that inspect and control user access wherever the user is. It typically combines a secure web gateway, a cloud access security broker (CASB), and Zero Trust network access (ZTNA). When combined with SD-WAN networking, the overall approach is called SASE (Secure Access Service Edge).

## Identity management

- **Group Managed Service Accounts (gMSAs)**: a Windows Active Directory feature for service accounts. The domain manages the account's long, complex password and changes it automatically, and only specified computers can retrieve it. That removes the classic problem of service account passwords that never change and are known to several admins.
- **Least privilege access accounts**: administrators use a normal account for daily work and a separate privileged account only when needed. Privileged access management tools can issue elevated rights just in time and remove them afterward.
- **Privilege creep**: permissions accumulate as people move between roles and keep old access. Regular access reviews and role-based provisioning prevent it.

## Failure modes

Every control eventually fails. Architects decide in advance how it should fail.

| Mode | Behavior on failure | Favors | Example |
|---|---|---|---|
| Fail-open | Traffic or access is allowed through | Availability | An inline IPS that passes traffic if it crashes so the business stays online |
| Fail-closed (fail-secure) | Traffic or access is blocked | Confidentiality and integrity | A firewall that drops all traffic if its rule engine fails |

Physical security has the same choice with different stakes. A **fail-safe** door lock unlocks when power is lost so people can escape, protecting life safety. A **fail-secure** lock stays locked to protect what is inside. Life safety takes priority where people must be able to exit.

## Exam tips

- Public-facing servers belong in the screened subnet, not the internal network.
- IPS must be inline to block; IDS can be passive on a tap or span port.
- Zero Trust checks both user and device health on every request and grants access per application, not per network.
- gMSA solves unmanaged service account passwords; privilege creep is solved with access reviews.
- Fail-open favors availability; fail-closed favors security. Doors that must let people escape fail safe.
- SSE is the security half of SASE.
