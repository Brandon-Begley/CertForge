Technicians routinely handle other people's data, software, and sometimes evidence. Knowing what to do when you find prohibited content, how licenses work, and which data is regulated protects the organization, the customer, and you.

## When you find prohibited content or activity

Prohibited content is anything your organization's policies or the law forbid on company systems: illegal material, pirated software, unauthorized hacking tools, or evidence of fraud or harassment. The technician's job is **not** to investigate on their own. It is to stop, preserve, and report.

A simple first-responder sequence:

1. **Identify** what you saw, and confirm it violates policy. Do not keep browsing to "see how bad it is."
2. **Stop and preserve.** Leave the system as it is if you can. Do not delete files, run cleanup tools, or reboot unless instructed.
3. **Report** through the channel your policy names: usually your manager, security team, or HR. Management and legal decide whether **law enforcement** gets involved; some content (for example, child exploitation material) must be reported to authorities by law.
4. **Document** everything you did and observed, with times.

### Chain of custody

If evidence might end up in a disciplinary hearing or a court, you must be able to prove it was not altered. The **chain of custody** is a written record of every person who handled the evidence, when, where it was stored, and why it changed hands. A gap in the chain (an unlogged handoff, an unlocked closet) can make the evidence unusable.

Good practice:
- Label and seal devices in evidence bags, and record serial numbers.
- Log every transfer with signatures, dates, and times.
- Store evidence in a locked, access-controlled location.

### Copy of the drive

Analysts do not examine the original drive. They make a **forensic image** (a bit-for-bit copy, including deleted space) and work on the copy. Two ideas protect integrity:

| Technique | Purpose |
|---|---|
| Write blocker | Hardware or software that lets you read a drive while preventing any writes to it |
| Hashing (for example, SHA-256) | A hash of the original and of the image are compared; if they match, the copy is identical |

### Order of volatility

Some evidence disappears the moment power is lost. Collect the most volatile data first:

1. CPU registers and cache
2. RAM contents, running processes, and network connections
3. Temporary files and the page/swap file
4. Data on local disks
5. Remote logs and monitoring data
6. Backups and archived media

This is why pulling the plug on a suspect machine can destroy useful evidence that lived only in memory.

### Incident documentation

Write down what you observed, the exact time, who was present, actions taken, and who was notified. Stick to facts, not opinions. The documentation becomes part of the incident record and supports any later review.

## Licensing, DRM, and EULAs

Software is licensed, not sold. The **end-user license agreement (EULA)** is the contract the user accepts at installation; it spells out how many devices, which uses, and what is forbidden (reverse engineering, redistribution, and so on).

| License concept | What it means |
|---|---|
| Valid license | The organization can prove it legally owns the right to run each copy (keys, purchase records, license portal) |
| Perpetual license | Pay once, use that version indefinitely; upgrades or support may cost extra |
| Subscription license | Pay per month or year; the software stops working or loses features if payment stops |
| Personal-use license | Licensed for home or non-commercial use; often not allowed in a business |
| Corporate/commercial license | Licensed for business use, often per seat, per device, or via volume agreements |
| Open-source license | Source code is available; terms vary. Permissive licenses (such as MIT) allow reuse with few conditions, while copyleft licenses (such as the GPL) require derived works that are distributed to use the same license |

**Digital rights management (DRM)** is technology that enforces license terms, such as activation servers, online checks, or limits on copying media. Bypassing DRM usually violates the license and may violate law.

A common workplace scenario: a user installs a "free for personal use" tool on a work laptop. Even though it cost nothing, using it commercially may violate the EULA. Technicians should flag unlicensed or improperly licensed software rather than ignore it, because audits and fines land on the organization.

## Non-disclosure agreements

A **non-disclosure agreement (NDA)** is a contract where one party agrees not to share another party's confidential information. A **mutual NDA (MNDA)** binds both sides, which is common when two companies explore a partnership or a contractor works with a client's internal systems. Technicians may sign NDAs before working on client sites and are bound by them even after the job ends, for as long as the agreement says.

## Regulated data

Some data carries legal requirements for how it is stored, accessed, transmitted, and destroyed.

| Data type | Examples | Typical rules |
|---|---|---|
| Credit card payment information | Card numbers, expiration dates, security codes | PCI DSS (an industry standard enforced through card brand contracts) |
| Government-issued information | Passport numbers, driver's license numbers, national ID or Social Security numbers | Privacy and identity-theft laws |
| PII (personally identifiable information) | Name combined with birth date, address, or ID number | Privacy laws such as GDPR in the EU and various US state laws |
| Healthcare data (PHI) | Diagnoses, treatment records, insurance details | HIPAA in the United States |

**Data retention requirements** set how long records must be kept and when they must be destroyed. Some records must be kept for years for legal or tax reasons; others must be deleted once they are no longer needed. A technician wiping an old server should confirm the data is past its retention period, or has been preserved elsewhere, before destroying it.

## Policies and compliance

An **acceptable use policy (AUP)** describes what users may and may not do with company equipment, networks, and data: personal use limits, prohibited sites, software installation rules, and monitoring notices. Users typically acknowledge the AUP when hired and periodically after.

**Regulatory and business compliance** means meeting the laws, industry standards, and internal policies that apply to the organization. One visible example is the **splash screen** (also called a login banner or logon notice): a message shown before or at sign-in stating that the system is for authorized use only and that activity may be monitored. It sets expectations, supports the AUP, and helps the organization show that users were warned.

## Exam tips

- On finding prohibited content, a technician's first moves are to stop, preserve, and report through the proper channel. Do not delete, investigate deeply, or confront the user.
- Chain of custody is about **documenting who handled evidence**, not about how the evidence was collected.
- Collect evidence in order of volatility: memory before disk, disk before backups.
- Work on a hashed forensic copy, never the original drive.
- "Free" software can still be unlicensed for business use; check whether the license is personal or commercial.
- An NDA protects confidential information; an AUP governs how users use company resources. Do not mix them up.
