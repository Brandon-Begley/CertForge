Almost every security decision, from choosing a firewall rule to writing a policy, can be described in terms of a few core goals and the controls used to reach them. Getting this vocabulary straight makes scenario questions much easier, because the question usually hinges on naming the goal being protected or the kind of control being applied.

## Defense in depth

**Defense in depth** means layering several independent safeguards so that the failure of one does not expose the asset. A laptop holding customer data might be protected by a locked office, disk encryption, endpoint protection, a host firewall, multifactor sign-in, and monitoring. An attacker who steals the laptop still faces encryption; an attacker who phishes a password still faces MFA.

Good layering mixes different kinds of controls (people, process, technology) rather than stacking five products that all fail the same way.

## The CIA triad

| Goal | What it protects against | Typical controls |
|---|---|---|
| **Confidentiality** | Disclosure to people who should not see the data | Encryption, access control lists, data classification, screen privacy filters |
| **Integrity** | Unauthorized or accidental changes | Hashing, digital signatures, file integrity monitoring, version control |
| **Availability** | Loss of access when the data or service is needed | Redundancy, backups, patching, DDoS protection, capacity planning |

A ransomware attack that encrypts files is mainly an **availability** problem; if the attackers also copy and leak the data, it becomes a **confidentiality** problem too. A tampered price list is an **integrity** problem.

## AAA: authentication, authorization, accounting

- **Authentication** proves an identity claim. A user types a username (identification) and then proves it with a password, a hardware key, or a fingerprint (authentication). Devices and services authenticate too, often with certificates.
- **Authorization** decides what an authenticated subject may do: read a share, approve an invoice, restart a server.
- **Accounting** records what was done, by whom, and when, through logs and audit trails. Accounting supports investigations and billing.

Example: a VPN concentrator checks a user's credentials against a directory (authentication), places the user in a group that may reach only the HR subnet (authorization), and logs session start and stop times (accounting).

## Non-repudiation

**Non-repudiation** means a person cannot credibly deny having performed an action. The usual technical basis is a **digital signature**: only the holder of a private key could have produced it, and anyone with the public key can verify it. Signed email, signed code, and signed transaction records all support non-repudiation. A shared administrator account does the opposite, because no one can prove which person used it.

## Zero Trust principles

Zero Trust drops the old idea that anything inside the network perimeter is trustworthy. Core ideas:

- **Never trust, always verify.** Every request is authenticated and authorized, whether it comes from the office LAN or a coffee shop.
- **Use context.** Decisions consider user identity, device health, location, time, and the sensitivity of the resource.
- **Assume breach.** Design as if an attacker is already inside: segment tightly, limit lateral movement, and monitor continuously.
- **Grant access per session and per resource** rather than giving broad network access.

Zero Trust architectures are often described with two planes. The **control plane** makes decisions: a policy engine evaluates the request and a policy administrator issues or revokes the session. The **data plane** carries the actual traffic, with a policy enforcement point (such as a gateway or proxy) allowing or blocking it based on the decision.

## Least privilege

**Least privilege** gives each user, service, and process only the access required for its task, and only for as long as needed. Practical examples: separate admin accounts from daily-use accounts, use just-in-time elevation, scope service accounts to one database instead of the whole server, and remove access when people change roles. Least privilege shrinks the damage an attacker or a mistake can cause.

## Control categories (what the control is)

| Category | Description | Examples |
|---|---|---|
| **Technical (logical)** | Implemented by hardware or software | Firewalls, encryption, MFA, antivirus, ACLs |
| **Managerial (administrative)** | Governance decisions and documented direction | Risk assessments, security policies, acceptable use policy, vendor reviews |
| **Operational** | Carried out day to day by people | Security awareness training, guard patrols, log review procedures, change management execution |
| **Physical (environmental)** | Protect facilities and hardware | Fences, locks, badge readers, bollards, fire suppression, HVAC monitoring |

The line between managerial and operational is a common trap. Managerial controls set direction (the policy that says logs must be reviewed weekly). Operational controls are the people actually doing the work (the analyst reviewing logs every Monday).

## Control types (what the control does)

| Type | Purpose | Examples |
|---|---|---|
| **Preventive** | Stops an event before it happens | Firewall deny rule, door lock, MFA, disabling USB storage |
| **Deterrent** | Discourages an attacker from trying | Warning banners, visible cameras, "guard dog" signs, lighting |
| **Detective** | Identifies an event during or after it occurs | IDS alerts, log monitoring, motion sensors, audits |
| **Corrective** | Limits damage and restores normal operation | Restoring from backup, reimaging a host, an IPS terminating a session after detection |
| **Compensating** | Alternative control used when the preferred one is not feasible | Isolating a legacy system on its own VLAN because it cannot be patched |
| **Directive** | Tells people what to do or not do | Policies, signs saying "authorized personnel only," procedures |

A single item can be described both ways. A badge reader is a **physical** control (category) that is **preventive** (type). A security policy is **managerial** and **directive**. A CCTV camera is **physical**; it is **detective** when footage is reviewed and can also be **deterrent** when it is visible.

### Deterrent versus preventive

A deterrent only discourages; a determined attacker can ignore it. A preventive control actually blocks the action. A sign saying "Restricted area" deters; a locked door prevents.

### Compensating controls

Compensating controls appear when something prevents the normal control from being used: an old medical device cannot run endpoint software, or a vendor-managed appliance cannot be patched on schedule. Typical substitutes are network segmentation, tighter monitoring, and restricting who can reach the system.

## Exam tips

- Identify the **category** (technical, managerial, operational, physical) and the **type** (preventive, deterrent, detective, corrective, compensating, directive) separately; questions may ask for either.
- Policies are managerial and directive; training and guards are operational; a policy is not operational just because people follow it.
- Hashing supports **integrity**, encryption supports **confidentiality**, and redundancy supports **availability**.
- Digital signatures give integrity, authentication of the signer, and non-repudiation; shared accounts undermine non-repudiation.
- Zero Trust is about continuous verification of every request, not about having no perimeter controls at all.
- Least privilege limits access to what is needed; it is not the same as separation of duties, which splits a sensitive task across people.
