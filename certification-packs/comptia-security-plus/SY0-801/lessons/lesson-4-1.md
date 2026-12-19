This objective is the security toolbox. Scenario questions describe a problem, such as malware spreading between departments, spoofed email, or a stolen API key, and ask which control fixes it. Knowing what each tool actually does, and where it sits, is what lets you pick the best answer.

## Network and access controls

- **Segmentation** splits a network into zones (VLANs, subnets, cloud security groups) with filtering between them, so a compromise in one zone cannot easily spread. Putting payment systems or industrial controllers in their own segment is a classic example.
- **Access controls** limit who and what can reach a resource: permissions, ACLs, role-based access, and least privilege.
- **Hardening** reduces attack surface: remove unneeded software and services, close unused ports, change default passwords, apply secure baselines, and patch.
- **Sandboxing** runs untrusted code or attachments in an isolated environment where its behavior can be watched without risk to real systems.

## Firewalls

| Type | Key idea |
|---|---|
| Rule-based (packet filter / stateful) | Permits or denies by source, destination, port, and protocol; rules are processed in order, usually ending with an implicit deny |
| Layer 4 vs Layer 7 | A Layer 4 firewall sees addresses and ports; a Layer 7 (next-generation) firewall understands applications and content |
| Web application firewall (WAF) | Sits in front of web apps and inspects HTTP traffic for attacks such as SQL injection and cross-site scripting |
| Unified threat management (UTM) | One appliance combining firewall, IPS, antivirus, content filtering, and VPN, common in smaller sites |
| Rate limiting | Caps how many requests a client can make in a period, slowing brute-force attempts, scraping, and some denial-of-service traffic |

## Intrusion detection and prevention

An **IDS** watches and alerts; an **IPS** sits inline and can block. **Network-based** versions (NIDS/NIPS) watch traffic on a segment; **host-based** versions (HIDS/HIPS) run on a server or endpoint and see local activity such as file and registry changes. A **wireless IPS (WIPS)** watches the radio environment for rogue access points, evil twins, and deauthentication attacks. Detection can be signature-based (known patterns) or anomaly-based (deviation from a baseline).

## Endpoint security

| Tool | What it adds |
|---|---|
| Antivirus | Detects and removes known malware, largely by signature and heuristics |
| EDR (endpoint detection and response) | Records endpoint behavior, detects suspicious activity, and lets responders investigate and isolate a host |
| XDR (extended detection and response) | Correlates telemetry from endpoints plus network, email, identity, and cloud sources in one platform |

**Mobile device management (MDM)** enforces policies on phones and tablets: passcodes, encryption, app restrictions, and remote wipe.

**Application control** decides which software may run. An **allow list** permits only approved applications and blocks everything else (strong but more work to maintain). A **block list** permits everything except named bad applications (easy but misses anything new).

## Deception and disruption

| Technique | Purpose |
|---|---|
| Honeypot | A single decoy system that looks valuable; any interaction is suspicious |
| Honeynet | A network of decoys to observe attacker behavior across systems |
| Honeyfile | A bait file (for example "passwords.xlsx") that alerts when opened |
| Honeytoken | Fake data such as a dummy credential or API key that alerts when used |
| Canary account | A user account no one should ever use; any sign-in attempt is an alarm |

These generate high-confidence alerts because legitimate users have no reason to touch them.

## Content filtering and DLP

Content filters block access to categories of websites or file types. They can be **agent-based** (software on each device, which works off-network too) or a **centralized proxy** that all web traffic passes through. **Data loss prevention (DLP)** inspects data leaving through email, web uploads, USB, or cloud apps and blocks or alerts on sensitive content such as card numbers or labeled documents.

## Network access control (NAC)

NAC decides whether a device may join the network and where it lands:

- **802.1X**: port-based authentication. The device (supplicant) talks to the switch or access point (authenticator), which checks credentials with a RADIUS authentication server before opening the port.
- **Endpoint posture/compliance**: checks such as up-to-date patches, running antivirus, and disk encryption; non-compliant devices can be sent to a remediation network.
- **Captive portals**: a web page that must be completed (sign in, accept terms) before network access is granted, common on guest Wi-Fi.

## Repositories and application security

- **Secrets scanning** searches code repositories and commit history for passwords, API keys, and private keys accidentally committed. A leaked secret must be revoked and rotated; deleting the line does not remove it from history.
- **Input validation** checks that input is the expected type, length, and format on the server side, the core defense against injection.
- **Secure cookies**: the Secure attribute sends a cookie only over HTTPS, HttpOnly hides it from page scripts, and SameSite limits cross-site sending.
- **Static code analysis (SAST)** reviews source code without running it to find flaws early.
- **Code signing** uses a digital signature so users and systems can verify who published software and that it has not been altered.

## Email security

| Control | What it does |
|---|---|
| SPF | A DNS TXT record listing which servers may send mail for a domain |
| DKIM | The sending server signs messages; receivers verify with a public key published in DNS |
| DMARC | A DNS policy telling receivers what to do (none, quarantine, reject) when SPF/DKIM checks fail alignment, plus reporting |
| BIMI | Displays a verified brand logo in supporting mail clients; requires DMARC enforcement |

## Operating system security

- **Group Policy** centrally pushes security settings (password rules, software restrictions, firewall settings) to domain-joined Windows computers and users.
- **SELinux** adds mandatory access control to Linux: even root-owned processes are confined by policy labels. It runs in enforcing or permissive mode.

## Monitoring and alerting

None of these controls help if nobody sees their output. Logs and alerts should flow to central monitoring (such as a SIEM) where they are correlated and acted on.

## Exam tips

- IDS alerts; IPS blocks. Host-based for one machine, network-based for a segment, WIPS for wireless.
- WAF protects web applications; a regular firewall filters by address and port.
- DMARC depends on SPF and DKIM; BIMI depends on DMARC.
- Allow listing is the strongest application control; block listing misses unknown threats.
- 802.1X is authentication at the port; posture checking is about the device's health.
- A honeytoken is fake data or credentials; a honeypot is a fake system.
