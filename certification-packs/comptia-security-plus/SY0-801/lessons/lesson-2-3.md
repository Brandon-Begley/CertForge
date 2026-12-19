A threat vector is the path an attacker uses to reach a target: the message, device, connection, or person that gets them in. Defenders who can list their vectors can close them one by one, and incident responders who identify the vector can stop the same attack from happening again.

## Vectors and attack surface

The **attack surface** is the sum of all the vectors available against an organization. Every exposed service, employee inbox, vendor connection, and wireless network adds to it. Reducing the attack surface (removing unused services, limiting who can receive external files, closing old VPN accounts) is one of the most effective defensive habits.

**Advanced persistent threats (APTs)** are worth mentioning here because they rarely rely on one vector. A well-resourced group may combine a phishing email, a compromised supplier, and abuse of built-in admin tools, then keep quiet, long-term access. Expect multi-vector attacks from capable adversaries.

## Message-based vectors

| Channel | How it is abused |
|---|---|
| **Email** | Phishing links, malicious attachments, business email compromise (fake invoices or payment change requests) |
| **SMS** | Smishing: texts about parcels, bank alerts, or MFA codes with a malicious link |
| **RCS** | The richer successor to SMS on many phones; supports images, links, and branding, which can make fake messages look more convincing |
| **Instant messaging** | Messages from compromised or fake contacts on consumer chat apps |
| **Collaboration tools** | Attackers send messages or files through platforms such as chat and meeting tools, sometimes from external tenants posing as the help desk |

Messages exploit trust and urgency. Users tend to scrutinize email more than texts or chat messages, which is why attackers move to those channels.

## Image-based vectors

- **QR codes:** a malicious QR code (on a poster, parking meter sticker, or inside an email image) sends the victim to a phishing site, often on a phone with fewer protections. Because the link is an image, some email filters do not inspect it.
- **Embedded content:** images, scripts, or objects embedded in web pages or documents can carry tracking pixels, hide malicious links, or trigger vulnerabilities in the software that renders them.
- **CAPTCHA:** attackers put a fake "prove you are human" page in front of a phishing site to keep automated scanners out, or show a fake verification step that tells the user to copy and run a command, which actually installs malware.

## Attachment-based vectors

- **Embedded macros:** Office documents with macros can run code when the user enables content. Current Office versions block macros in files downloaded from the internet by default, so attackers try to convince users to unblock them or switch formats.
- **RTF documents:** Rich Text Format files can carry embedded objects and have been used to deliver exploits against document-handling software.
- **PDFs:** can contain links, embedded files, and scripts, and exploits target vulnerable PDF readers. A PDF is often used simply as a trusted-looking wrapper around a phishing link.

## Browser-based vectors

- **Extensions:** malicious or later-compromised browser extensions can read pages, capture input, and steal data. Limit installs to an approved list.
- **JavaScript:** malicious scripts on compromised or attacker-controlled sites can redirect users, steal form data, or exploit browser flaws.
- **Password managers:** browser-stored or poorly protected vaults are a valuable target; autofill can be tricked into filling credentials into a lookalike or hidden form.
- **Cookies and session tokens:** a stolen session cookie or token lets an attacker reuse an already authenticated session, bypassing the password and MFA entirely. Infostealer malware often targets them.

## Network-based vectors

- **Infrastructure devices:** routers, firewalls, VPN gateways, and switches with unpatched firmware or exposed management interfaces are prized targets because they sit in the traffic path and are rarely monitored like servers.
- **Virtualized devices:** virtual appliances and hypervisors concentrate many workloads; compromising a host or management console can expose every VM on it.
- **Session keys:** if session keys are weak, reused, or stolen, encrypted traffic can be decrypted or sessions hijacked.

## Remote access vectors

**Remote Desktop (RDP, TCP 3389)** and **VNC (commonly TCP 5900)** exposed to the internet are frequently brute-forced or exploited. **VPNs** are a common entry point when accounts lack MFA or the VPN appliance is unpatched. Put remote access behind MFA, restrict it to those who need it, keep gateways patched, and avoid exposing RDP or VNC directly.

## Endpoint-based vectors

Endpoints include **workstations, servers, mobile devices, and tablets**. Mobile devices bring extra risk from sideloaded apps, outdated operating systems, and use on untrusted networks. **Trusted devices**, those already allowed onto the network or remembered by an MFA system, become dangerous if compromised because other systems accept them without question.

**Built-in tools** and **living-off-the-land** techniques use software already present on the system, such as PowerShell, WMI, scheduling tools, or remote management utilities, so the attacker does not need to drop obvious malware. This blends in with normal administration, which is why monitoring command-line activity and restricting scripting tools matters.

## Supply chain-based vectors

Attackers compromise someone you trust to reach you:

- **Third-party providers:** a vendor's software update or hardware component is tampered with.
- **Managed service providers (MSPs):** an MSP's remote management tools are abused to reach all its customers at once.
- **Logistics providers:** shipping and delivery partners can be used to intercept or tamper with hardware, or their systems can leak shipment data.
- **SaaS providers:** a breach at a cloud application provider can expose your data or give access through integrations and tokens.

Vendor risk assessments, contract requirements, least-privilege integrations, and verifying software signatures help reduce this exposure.

## External media-based vectors

A **malicious USB** drive may carry malware, or may be a device that pretends to be a keyboard and types commands as soon as it is plugged in. Attackers sometimes leave such devices in parking lots or mail them as "gifts." Controls include disabling USB storage, endpoint protection, and training.

## Human-based vectors

- **Impersonation:** pretending to be IT support, an executive, or a vendor to obtain access or information.
- **Contractors and visitors:** people with temporary or partial access who may be targeted, may be impersonated, or may be careless. Escort visitors and scope contractor access.
- **Biometric:** spoofing fingerprints or faces, or abusing a person's biometric (for example unlocking a phone while its owner sleeps).
- **Watering hole:** compromising a website that the target group regularly visits, so that visitors are infected without being directly contacted.

## IoT, OT, physical, and signal-based vectors

- **IoT:** cameras, sensors, and printers often ship with default passwords, rarely get updates, and sit on the corporate network. Segment them.
- **OT:** industrial control systems run long-lived equipment that is hard to patch; compromise can cause physical harm.
- **Physical:** weak **locks and keys**, missing or bypassed **access vestibules** (mantraps), and cloned or shared **access passes** let intruders walk in.
- **Signal-based:** **Bluetooth** attacks against discoverable or unpatched devices, **RF** jamming or replay of wireless signals (such as door or gate remotes), and **NFC** misuse such as reading or cloning contactless badges at close range.

## Exam tips

- The vector is *how* the attacker got in; the actor is *who*; the motivation is *why*.
- QR codes and images can hide links from email filters.
- Stolen session cookies or tokens bypass MFA because authentication already happened.
- Living-off-the-land uses legitimate built-in tools and is hard to spot.
- Supply chain attacks exploit trust in vendors, MSPs, and SaaS providers.
- A watering hole compromises a site the victims visit; phishing reaches out to the victim directly.
