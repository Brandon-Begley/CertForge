Every organization will eventually have a security incident; what separates a bad week from a disaster is whether the team already knows what to do. Incident response (IR) is a structured process that limits damage, preserves evidence, restores service and makes the next incident less likely.

## The flow of an incident

Different frameworks name the phases slightly differently, but the ideas are consistent. A useful working order:

1. Preparation
2. Identification (detection)
3. Investigation (analysis)
4. Containment
5. Negotiation, when an attacker is extorting the organization
6. Eradication and recovery
7. Notification and external reporting (often running in parallel with the steps above)
8. Post-incident activity

In practice the process loops: investigation during containment can reveal more compromised systems, sending you back to identification.

## Preparation

Preparation happens before anything goes wrong and is the phase most often neglected.

- **Roles**: an incident response plan names who leads (incident manager), who investigates, who talks to executives, legal, PR and customers, and who has authority to take systems offline. Contact lists must work when email is down.
- **Playbooks**: step-by-step procedures for specific incident types, such as ransomware, business email compromise, lost laptop or insider data theft.
- **Training**: responders need tools and skills; all staff need to know how to report something suspicious.
- **Testing**: validating that plans, backups, contact lists and tools actually work.

| Exercise | What it involves | Strength |
|---|---|---|
| Tabletop exercise | Key people talk through a scenario around a table; no systems are touched | Cheap, low risk, exposes gaps in roles and decisions |
| Simulation | A realistic scenario is played out, sometimes with injected events or a simulated attack against test systems | Tests real reactions and tools |
| Full test (for example, a recovery drill) | Actually restoring systems or failing over | Proves capability, but costs more and carries more risk |

## Identification

Identification is deciding that an event is actually an incident and judging its scope and severity.

- **Detection**: alerts from the SIEM, EDR, IDS or DLP, user reports, help-desk tickets, or anomalies such as unexpected encryption activity.
- **Internal advisory**: information from inside the organization, such as a staff report or an internal threat intelligence team bulletin.
- **External advisory**: warnings from outside, such as a vendor security bulletin, a government agency alert, an information-sharing group, a researcher, or even a customer reporting your data on a leak site.
- **Threat hunting**: proactively searching for attackers who have not triggered any alert, starting from a hypothesis ("if an attacker used this new technique, what would we see?").

## Investigation

- **Digital forensics**: collecting and analysing evidence from systems in a way that is repeatable and defensible. Collect the most volatile data first: CPU and memory contents disappear at power-off, while disk data persists.
- **Preservation**: protect evidence from change. Work on verified copies, use write blockers, and record hashes. A **legal hold** instructs people to stop deleting relevant records, overriding normal retention.
- **Chain of custody**: a record of every person who handled each item of evidence, when, and why. A gap can make evidence inadmissible.
- **E-discovery**: the process of identifying, collecting and producing electronic information for legal proceedings, such as emails and documents requested in a lawsuit.

## Containment

The goal is to stop the spread without destroying evidence. **Quarantine or isolation** options include disconnecting a host from the network (often through EDR network isolation, which keeps the machine powered for memory analysis), moving systems to a restricted VLAN, disabling compromised accounts, and blocking malicious domains. Segmentation decides how small you can make the blast radius.

## Negotiation

Ransomware and data extortion incidents may involve communicating with the attacker. Organizations typically involve legal counsel, executives, insurers and sometimes specialist negotiators. Considerations include: there is no guarantee data will be decrypted or deleted, payment may fund further crime, and paying may be legally prohibited if the recipient is a sanctioned entity. Negotiation can also buy time while recovery proceeds.

## Eradication and recovery

**Eradication** removes the cause: delete malware, close the exploited vulnerability, reset or rotate credentials and keys, and remove attacker persistence such as new accounts or scheduled tasks. Rebuilding from a known-good image is often safer than cleaning.

**Recovery** brings systems back to normal operation: restore from clean backups (verify they predate the compromise), patch, monitor closely for reinfection, and return services in a controlled order based on business priority.

## Notification and external reporting

| Audience | Why |
|---|---|
| Stakeholders | Executives, board, legal and affected departments need status to make decisions |
| Customers | Affected individuals may need to protect themselves; trust depends on honest communication |
| Law enforcement | Criminal investigation; sometimes they can help with decryption keys or attribution |
| Mandatory reporting | Laws, regulators, contracts and insurers may require notice within fixed deadlines that vary by jurisdiction and industry |

Communications should go through approved spokespeople and be coordinated with legal counsel.

## Post-incident

- **Lessons learned**: a meeting soon after the incident, while memories are fresh. Ask what happened, what worked, what did not, and what should change.
- **Root cause analysis**: find the underlying reason, not just the symptom. "Malware ran" is a symptom; "an internet-facing server missed a critical patch because it was not in the asset inventory" is a root cause.
- **Post-incident report (PIR)**: a written record of the timeline, impact, actions taken, root cause and improvement tasks with owners and dates. It feeds back into preparation.

## Example

On Monday morning several file servers show encrypted files. The SOC confirms ransomware (identification), isolates the affected servers using EDR while keeping them powered on, and disables the compromised admin account (containment). Forensics captures memory and disk images under chain of custody. Leadership, counsel and the insurer decide not to pay after confirming clean offline backups exist. The team rebuilds servers, rotates all privileged credentials and restores data (eradication and recovery). Legal handles regulatory and customer notifications. The PIR finds the root cause: a VPN appliance without MFA.

## Exam tips

- Preparation includes playbooks, training, roles and exercises; a tabletop exercise is discussion only.
- Order of volatility: memory before disk. Isolate rather than power off when you need memory evidence.
- Chain of custody is about documenting handling; preservation is about preventing change; e-discovery is about producing data for legal matters.
- Containment limits spread; eradication removes the cause; recovery restores operations.
- Lessons learned and root cause analysis come after the incident and should produce concrete changes.
