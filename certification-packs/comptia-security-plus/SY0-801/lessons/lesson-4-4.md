You cannot respond to an attack you never see. Monitoring turns the raw noise of servers, applications and network gear into a small number of alerts a person can act on, and the quality of that pipeline often decides whether an intrusion is caught in minutes or months.

## What gets monitored

Think of monitoring in three layers, each answering a different question:

| Layer | Examples | Typical questions |
|---|---|---|
| Systems | Servers, workstations, virtual machines | Is CPU or disk unusual? Did a new service or local admin account appear? |
| Applications | Web apps, databases, email, SaaS tenants | Are there bursts of failed logins, errors or odd queries? |
| Infrastructure | Routers, switches, firewalls, wireless controllers, cloud networking | Did a config change? Is traffic flowing somewhere it never used to? |

Good coverage needs all three. An attacker who never trips an endpoint alert may still show up as strange outbound traffic at the firewall.

## The monitoring lifecycle

Most security monitoring follows the same flow of activities:

1. **Log aggregation**: collect events from many sources into one place and normalize them (common timestamps, field names, time zones). Accurate time sync, usually NTP, matters because correlation depends on ordering events correctly.
2. **Alerting**: rules or analytics raise an alert when something matches a pattern, such as ten failed logins followed by a success.
3. **Scanning**: scheduled vulnerability and configuration scans add context about what is weak, not just what is happening.
4. **Reporting**: summaries for managers, auditors and compliance (top alerts, patch status, trends).
5. **Archiving**: keep logs for the retention period that policy, contracts or regulations require, usually on cheaper storage, protected from tampering.
6. **Alert tuning**: adjust rules over time so analysts are not buried.

### Alert tuning and false results

| Result | Meaning | Cost |
|---|---|---|
| True positive | Alert fired, real problem | The goal |
| False positive | Alert fired, nothing wrong | Wasted time; leads to alert fatigue |
| True negative | No alert, nothing wrong | Normal operation |
| False negative | No alert, real problem | The dangerous one: an attack goes unseen |

Tuning means adding exclusions for known-good activity, adjusting thresholds, and combining weak signals into stronger correlated alerts. Overtuning is a risk too: suppress too much and false negatives rise.

## Tools

- **SIEM (security information and event management)**: the central platform that ingests logs, normalizes them, correlates events across sources, raises alerts, and provides search, dashboards and reports. It is usually the heart of a security operations center.
- **Agents vs. agentless**: an agent is software installed on the monitored host. It can see deep detail (processes, file changes) and buffer data when offline, but it must be deployed and maintained. Agentless collection pulls data remotely (log forwarding, API calls, remote queries); it is easier to roll out but often sees less.
- **Antivirus / anti-malware**: endpoint detections are high-value events to forward to the SIEM.
- **DLP (data loss prevention)**: watches data in motion, at rest and in use for sensitive patterns, then alerts or blocks.
- **Vulnerability scanners**: find missing patches, weak configurations and exposed services. Credentialed scans log in and see far more than non-credentialed scans.
- **Benchmarks**: published hardening baselines, such as CIS Benchmarks or DISA STIGs, that scanners can check systems against.
- **Orchestration (SOAR)**: connects the SIEM to other tools so an alert can trigger enrichment or containment steps automatically.
- **Packet analyzer**: captures and decodes full packets (Wireshark and tcpdump are common examples). It gives the most detail but generates huge volumes, so it is used for targeted investigation rather than everywhere all the time.

## Protocols that feed monitoring

| Protocol | What it provides | Notes |
|---|---|---|
| syslog | Standard format and transport for log messages from devices and Unix-like systems | Traditionally UDP 514; TLS-protected syslog commonly uses TCP 6514 |
| SNMP | Polling device health and counters; devices send traps on events | UDP 161 for queries, UDP 162 for traps. Use SNMPv3, which adds authentication and encryption; v1/v2c rely on plain-text community strings |
| NetFlow (and IPFIX) | Flow records: who talked to whom, ports, protocol, byte and packet counts, timing | Metadata only, no payload; much smaller than packet capture |
| SCAP | A NIST-maintained suite of specifications that lets tools describe and check configurations and vulnerabilities in a standard, machine-readable way | Lets different scanners use the same benchmark content |

A handy comparison: **packet capture** tells you exactly what was said, **flow data** tells you who talked, when and how much, and **logs** tell you what the devices and applications decided to record.

## Getting traffic to the sensor

An IDS, packet analyzer or network monitoring appliance needs a copy of traffic. **Port mirroring** (often called SPAN on switches) copies traffic from one or more ports or VLANs to a monitoring port. It is cheap and flexible, but a busy switch can drop mirrored packets. A **network TAP** is a separate hardware device inserted in the link that copies everything passively and is more reliable, at extra cost.

## Making it visible

- **Automated alerts** push notifications to email, chat, a ticketing system or a pager when rules fire, so nobody has to stare at a screen.
- **Dashboards** give an at-a-glance view: open alerts by severity, failed logins, top talkers, patch compliance.
- **Network management systems (NMS)** focus on availability and performance of network devices, usually using SNMP and flow data. They overlap with security because an outage or traffic spike can be an attack.

## Example

A SIEM rule fires: a user account logged in from two countries within twenty minutes. The analyst checks the dashboard, sees the VPN log for one session and a cloud email login for the other, pulls NetFlow records showing a large download from the mail service, and confirms the second login used an anonymizing service. The alert was a true positive. Later, the team notices the same rule fires daily for a travelling sales team using a known corporate VPN exit point, so they tune the rule to exclude those exit addresses rather than disabling it.

## Exam tips

- SIEM aggregates and correlates; SOAR automates the response. Do not mix them up.
- False negatives are worse than false positives for security, but too many false positives cause alert fatigue, which leads to missed real alerts.
- NetFlow/IPFIX shows conversations without content; a packet capture shows content. Pick based on the detail the scenario needs.
- SNMPv3 is the secure version; v1 and v2c use clear-text community strings. Traps go to UDP 162.
- SCAP is about standardized, automated configuration and vulnerability checking, often against benchmarks such as CIS.
- Port mirroring copies traffic for analysis; it does not block anything.
