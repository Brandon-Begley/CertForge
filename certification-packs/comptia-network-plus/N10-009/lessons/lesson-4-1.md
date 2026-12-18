Every other part of networking assumes the data arriving is the data that was sent, from the person who claims to have sent it. Security concepts are the vocabulary for keeping that assumption true, and nearly every security question on the exam leans on the ideas in this lesson.

## The CIA triad

Security goals are usually described with three words. When you evaluate any control, ask which of the three it protects.

| Goal | Plain meaning | Typical controls |
|---|---|---|
| **Confidentiality** | Only authorized people can read the data | Encryption, access controls, permissions |
| **Integrity** | Data has not been changed without authorization | Hashing, digital signatures, change logging |
| **Availability** | Systems and data are usable when needed | Redundancy, backups, DDoS protection, patching |

A useful habit: map each attack to the goal it hurts. Sniffing traffic hurts confidentiality, altering a DNS record hurts integrity, and flooding a server hurts availability.

## Encryption: in transit and at rest

Encryption turns readable data (plaintext) into unreadable data (ciphertext) using an algorithm and a key.

### Data in transit

Data moving across a network should be encrypted so that anyone capturing packets sees only ciphertext. Common examples:

- `HTTPS` uses TLS to protect web traffic.
- `SSH` replaces cleartext Telnet for device management.
- IPsec protects traffic between sites or for remote-access VPNs.
- `SFTP` or `FTPS` replace plain FTP for file transfers.

### Data at rest

Data sitting on a disk, in a database, or on a backup tape should also be protected. Full-disk encryption, encrypted database fields, and encrypted backups mean a stolen drive is not automatically a data breach.

### Symmetric vs. asymmetric

- **Symmetric** encryption uses one shared key for both encrypting and decrypting. It is fast and used for bulk data (AES is the common example). The hard part is sharing the key safely.
- **Asymmetric** encryption uses a key pair: a public key anyone may have and a private key the owner keeps secret. It is slower, so it is typically used to exchange a symmetric session key or to create digital signatures.

## Public key infrastructure (PKI)

PKI is the system that lets you trust that a public key really belongs to who it says it does.

- A **certificate** binds a public key to an identity (such as a server name) and is digitally signed.
- A **certificate authority (CA)** is the trusted party that signs certificates. Your browser and operating system ship with a list of trusted root CAs.
- A **self-signed certificate** is signed by its own key rather than a trusted CA. It still encrypts traffic, but clients cannot verify the identity, so they show a warning. Self-signed certificates are common on lab gear and internal devices.
- Certificates expire and can be **revoked** before expiry if a private key is compromised.

## Identity and access management (IAM)

IAM answers three questions, often summarized as **AAA**:

1. **Authentication** — Who are you? (prove identity)
2. **Authorization** — What are you allowed to do?
3. **Accounting** — What did you actually do? (logging and auditing)

### Multifactor authentication (MFA)

MFA requires factors from two or more *different* categories:

| Factor | Example |
|---|---|
| Something you know | Password, PIN |
| Something you have | Hardware token, authenticator app on a phone, smart card |
| Something you are | Fingerprint, face scan |
| Somewhere you are | Location-based checks |

A password plus a security question is still only one factor type (both are "something you know"), so it is not true MFA.

### Single sign-on (SSO)

SSO lets a user authenticate once and then reach many applications without logging in again. It reduces password fatigue but makes that one login more valuable, which is why SSO is usually paired with MFA.

### Authentication services you should recognize

| Service | Key facts |
|---|---|
| **RADIUS** | Open standard AAA protocol; commonly used for network access (Wi-Fi with 802.1X, VPN). Uses UDP, typically ports `1812` (authentication) and `1813` (accounting). Encrypts only the password field. |
| **TACACS+** | Cisco-developed AAA protocol, popular for administering network devices. Uses TCP port `49`, encrypts the whole payload, and separates authentication, authorization and accounting so commands can be authorized individually. |
| **LDAP** | Protocol for querying and updating directory services (users, groups). TCP port `389`; LDAP over TLS (LDAPS) uses `636`. |
| **SAML** | XML-based standard for exchanging authentication assertions between an identity provider and a service provider. A common basis for web SSO. |
| **Time-based authentication** | Access granted or codes generated based on time, such as one-time codes that change every 30 seconds, or logins limited to working hours. |

### Authorization models

- **Least privilege**: give each user or service only the access needed to do its job, and nothing more. This limits the damage from a compromised account.
- **Role-based access control (RBAC)**: permissions are assigned to roles (for example "Help Desk" or "Network Admin"), and users are placed in roles. Changing a person's job means changing their role, not dozens of individual permissions.

## Geofencing

Geofencing uses a device's location to allow or block actions. Examples include refusing logins from outside a country, or disabling a corporate app's access when a phone leaves the office campus. It is a helpful extra signal, not a replacement for strong authentication, since location data can sometimes be faked.

## Deception technologies

- A **honeypot** is a decoy system designed to look valuable and attract attackers. No legitimate user should touch it, so any activity there is suspicious and worth studying.
- A **honeynet** is a network of honeypots that simulates a larger environment.

Deception tools help with detection and learning attacker techniques. They must be isolated so an attacker cannot use them as a stepping stone.

## Core risk vocabulary

These terms are easy to mix up, so learn them precisely:

| Term | Meaning | Example |
|---|---|---|
| **Vulnerability** | A weakness | An unpatched router firmware bug |
| **Threat** | Something that could exploit a weakness | A criminal group, malware, a flood |
| **Exploit** | The method or code that takes advantage of a vulnerability | A crafted packet that triggers the bug |
| **Risk** | The likelihood and impact of a threat exploiting a vulnerability | High risk if the router is internet-facing and holds critical routes |

Risk is often reduced by removing vulnerabilities (patching) or by lowering impact (segmentation, backups), since you rarely control the threat itself.

## Audits and regulatory compliance

Organizations are often required by law or contract to protect certain data:

- **PCI DSS** applies to organizations that store, process or transmit payment card data. It requires controls such as encrypting card data sent across open, public networks, and segmenting the cardholder data environment is a common way to reduce how much of the network falls in scope.
- **GDPR** is the European Union regulation protecting personal data of people in the EU, with rules on consent, breach notification and individuals' rights over their data.
- **Data locality** (data residency) rules require certain data to be stored or processed within a particular country or region. This affects where you place cloud resources and backups.

Regular **audits** check that controls exist and are working, and logs from the accounting part of AAA provide the evidence.

## Network segmentation enforcement

Segmentation splits the network into smaller zones so that a problem in one zone does not spread. Common candidates for their own segments:

- **IoT and IIoT devices** (cameras, sensors, smart building gear), which are often hard to patch.
- **SCADA, ICS and OT** systems that control physical processes, where availability and safety are critical.
- **Guest** networks, which should reach the internet but not internal resources.
- **BYOD** (personal devices), which the organization does not fully control.

Segments are enforced with VLANs, subnets, firewalls and ACLs between them.

## Exam tips

- If a question asks which goal a control supports, map it: encryption to confidentiality, hashing to integrity, redundancy to availability.
- Two factors from the same category is not MFA. Look for different categories.
- TACACS+ is TCP and encrypts the full payload; RADIUS is UDP and encrypts only the password.
- Self-signed certificates still encrypt; the problem is that identity cannot be verified by a trusted CA.
- A honeypot is for detection and research, not for blocking traffic.
- Vulnerability is the weakness, threat is the actor or event, exploit is the technique, risk is the combination of likelihood and impact.

## Check yourself

1. A user logs in with a password and a PIN. Is this multifactor authentication?
**Answer:** No. Both are "something you know," so it is single-factor authentication with two items.

2. Which AAA protocol would you choose to authorize individual commands on routers and switches over TCP?
**Answer:** TACACS+, which uses TCP port 49 and separates authorization from authentication.

3. What is the main benefit of placing IoT cameras on their own segment?
**Answer:** If a camera is compromised, the attacker cannot easily reach other internal systems, limiting the impact.

4. What does a certificate authority do in PKI?
**Answer:** It digitally signs certificates, vouching that a public key belongs to the named identity.
