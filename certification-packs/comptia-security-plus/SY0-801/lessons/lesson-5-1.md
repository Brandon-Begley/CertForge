Security programs run on documents. When an auditor asks "how do you know your staff lock their screens?" or a new engineer asks "how do I harden this server?", the answer should be a written artifact that someone approved, that people can find, and that gets reviewed on a schedule.

## The document hierarchy

Governance artifacts differ in how binding they are and how much detail they contain. A common way to picture them is a pyramid: a small number of broad, mandatory policies at the top, and many detailed, practical documents underneath.

| Artifact | Mandatory? | Level of detail | Answers the question | Example |
|---|---|---|---|---|
| Policy | Yes | High-level intent | What must we do, and why? | "All company data must be protected according to its classification." |
| Standard | Yes | Specific, measurable | What exact requirement must be met? | "Laptops must use full-disk encryption with AES-256." |
| Procedure | Yes, when performing the task | Step by step | How do we do it? | "To onboard a laptop, enroll it in MDM, then enable BitLocker, then..." |
| Guideline | No, recommended | Advice and context | What is good practice? | "Consider using a passphrase of several unrelated words." |
| Plan | Yes, when triggered | Roles, steps, and resources for an event | What do we do when X happens? | Disaster recovery plan for the primary data center |

Policies are usually approved by senior management, change rarely, and avoid naming specific products. Standards and procedures change more often because technology changes. Keeping them separate means you can update "use TLS 1.2 or later" to "use TLS 1.3" without reopening the whole information security policy.

## Guidelines

Guidelines collect recommended practice. They help people make good choices where a rule would be too rigid.

- **Benchmarks** are consensus hardening recommendations for a specific product, such as an operating system, browser, or cloud service. The CIS Benchmarks are a well-known example. Organizations often adopt a benchmark, then turn selected items into their own mandatory baseline.
- **Advisories** are notices about a specific vulnerability or threat, usually from a vendor or a government agency, describing what is affected and what to do about it.
- **Implementation guides** explain how to deploy a product or control correctly, often published by the vendor.
- **Reference architectures** are proven designs for a whole system, such as a recommended layout for a segmented network or a secure cloud landing zone. They save teams from inventing a design from scratch.

## Standards

A standard turns a policy goal into something testable. You can check a system and say "compliant" or "not compliant."

- **Baselines** define the minimum secure configuration for a type of system. Anything that drifts from the baseline is a finding.
- **Password standards** set length, complexity, reuse, lockout, and MFA requirements.
- **Physical security standards** cover badges, visitor logs, locks, camera coverage, and secure areas.
- **Encryption standards** specify approved algorithms, key lengths, and protocols, and which ones are banned.
- **RFCs (Requests for Comments)** are the documents that define internet protocols, published through the IETF. Organizations reference them when they require behavior such as a particular TLS version or email authentication method.

Note that the word "standard" also describes external frameworks such as ISO/IEC 27001. Internally, a standard is simply your organization's mandatory, specific rule.

## Procedures

Procedures are the "how." They make work repeatable and reduce mistakes under pressure.

- A **standard operating procedure (SOP)** describes how a routine task is done every time, such as creating user accounts or rotating backup media.
- A **runbook** is a set of steps for a specific operational situation, often technical and sometimes partly automated. Security teams keep runbooks such as "suspected phishing email" or "ransomware on a single workstation." The related term playbook is often used interchangeably with runbook; where the two are distinguished, a playbook usually describes the overall response to a type of incident and runbooks hold the detailed technical steps.

## Plans

- A **business continuity plan (BCP)** explains how the organization keeps critical business functions running during a disruption, including manual workarounds, alternate staffing, and communication.
- A **disaster recovery plan (DRP)** is narrower and more technical. It covers restoring IT systems and data after a major outage, using backups and alternate sites, within target recovery times.

A simple way to remember the difference: continuity keeps the business working; recovery brings the technology back.

## Common policies

| Policy | Purpose |
|---|---|
| Information security policy | The top-level statement of security goals, scope, roles, and management commitment. Other policies sit under it. |
| Acceptable use policy (AUP) | What users may and may not do with company systems, networks, and data. Users typically sign or acknowledge it. |
| Bring your own device (BYOD) | Conditions for using personal devices for work, such as MDM enrollment, required screen lock, and the company's right to wipe work data. |
| Clean desk | Sensitive papers, removable media, and unlocked screens must not be left unattended. |
| Incident response | Who declares an incident, the response phases, reporting duties, and authority to take systems offline. |
| Data classification and retention | Labels such as public, internal, confidential, and restricted; how each must be handled; and how long each record type is kept. |
| Access control | How access is requested, approved, reviewed, and removed, based on least privilege and need to know. |
| Data disposal | How data and media are destroyed when no longer needed, for example wiping, degaussing, or shredding, and how destruction is documented. |
| Vulnerability disclosure | How outside researchers can report flaws to the organization, and how the organization will respond. |
| Privacy | How personal data is collected, used, shared, and protected, and what rights individuals have. |

## Keeping artifacts useful

Documents only help if they are maintained. Good practice includes:

- **Ownership**: every document has a named owner responsible for updates.
- **Version control and approval**: changes are tracked and signed off by the right authority.
- **Regular review**: at least on a set schedule, and also after incidents, audits, or major changes.
- **Communication**: staff are told about new or changed policies, and acknowledgements are recorded where needed.
- **Exceptions process**: when a team cannot meet a standard, the exception is documented, approved, time-limited, and compensated where possible.

## Exam tips

- Policy = what and why (mandatory, broad). Standard = exact requirement (mandatory, measurable). Procedure = how (step by step). Guideline = recommended, optional.
- A benchmark is product-specific hardening advice; a baseline is your organization's adopted minimum configuration.
- BCP keeps business functions running; DRP restores IT systems and data. DR is usually considered part of the larger continuity effort.
- A runbook gives concrete steps for a specific situation; an SOP covers a routine, recurring task.
- An AUP governs user behavior with company resources; a BYOD policy governs personal devices used for work.
- A vulnerability disclosure policy is aimed at outsiders who find flaws, not at internal patching schedules.
