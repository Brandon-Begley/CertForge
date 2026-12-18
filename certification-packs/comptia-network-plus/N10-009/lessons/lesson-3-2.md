You cannot fix what you cannot see. Monitoring tells you a link is saturated before users complain, shows which device changed at 3 a.m., and gives you the evidence to prove where a problem really is.

## Methods: how monitoring data is collected

### SNMP

Simple Network Management Protocol (SNMP) is the classic way to poll devices for status and counters.

- A **manager** (the monitoring server) queries **agents** running on devices.
- Each value a device can report is identified by an **object identifier (OID)**, and the collection of OIDs is described in a **Management Information Base (MIB)**.
- Polling normally uses **UDP 161** (manager to agent).
- **Traps** are unsolicited messages an agent sends to the manager when something happens, such as an interface going down. Traps use **UDP 162**.
- **Informs** (SNMPv2c and later) are like traps but the manager acknowledges them, so the agent knows they arrived.

| Version | Authentication | Encryption | Notes |
|---|---|---|---|
| SNMPv1 | Community string (plaintext) | None | Legacy; avoid |
| SNMPv2c | Community string (plaintext) | None | Adds bulk retrieval and informs |
| SNMPv3 | Per-user username and password (hashed) | Optional, supported | Recommended; supports integrity, authentication, privacy |

Community strings act like shared passwords sent in cleartext. Default values such as `public` and `private` should never be left in place. SNMPv3 supports three security levels: `noAuthNoPriv`, `authNoPriv`, and `authPriv` (authentication plus encryption).

### Flow data

Flow records summarize conversations rather than capturing every packet. A flow typically identifies source and destination IP, source and destination port, protocol, and byte and packet counts. NetFlow, IPFIX, and sFlow are common formats. Flow data answers "who is talking to whom, and how much?" which makes it ideal for finding top talkers and unexpected traffic.

### Packet capture

A packet capture records full packets (headers and usually payloads) for detailed analysis with a protocol analyzer. It is the most detailed view available but produces large files and may contain sensitive data, so captures should be targeted and handled carefully.

### Port mirroring

To capture traffic you must first see it. On a switch, traffic between two other hosts does not normally reach your analyzer. **Port mirroring** (often called SPAN on some platforms) copies traffic from one or more source ports or VLANs to a destination port where a capture tool or sensor is connected. A hardware **network TAP** is an alternative that copies traffic inline on a cable.

### Baseline metrics

A **baseline** records what normal looks like: typical bandwidth, CPU and memory use, latency, error rates, and so on, measured over a representative period. Once you know normal, you can configure **anomaly alerting**: notifications when a metric crosses a threshold or deviates from the baseline. Without a baseline, you cannot tell whether 60% utilization is a crisis or an ordinary Monday.

### Log aggregation

Devices generate logs locally, but reading them one device at a time does not scale.

- **Syslog** is the standard for sending log messages to a central **syslog collector**, traditionally over **UDP 514**. Each message carries a facility and a severity level from 0 (Emergency) to 7 (Debug).
- A **SIEM** (security information and event management) system collects logs from many sources, normalizes them, correlates events, and raises alerts. It is aimed at security monitoring and investigation.

| Syslog severity | Name |
|---|---|
| 0 | Emergency |
| 1 | Alert |
| 2 | Critical |
| 3 | Error |
| 4 | Warning |
| 5 | Notice |
| 6 | Informational |
| 7 | Debug |

Lower numbers are more severe. Setting a logging level usually sends that level and everything more severe.

### API integration

Modern platforms expose **APIs** (commonly REST over HTTPS, returning JSON) so monitoring tools can pull data or push configuration programmatically. APIs let you integrate a controller, cloud service, or firewall into a central dashboard, and they often expose richer data than SNMP.

## Solutions: what you do with the data

| Solution | Purpose | Example |
|---|---|---|
| Network discovery | Find devices on the network | **Ad hoc** scan when troubleshooting; **scheduled** scans to catch new or rogue devices |
| Traffic analysis | Understand who uses bandwidth and how | Flow data showing a backup job saturating a WAN link |
| Performance monitoring | Track latency, throughput, errors, utilization | Alert when interface errors rise above baseline |
| Availability monitoring | Confirm devices and services are up | ICMP or service checks with alerts on failure |
| Configuration monitoring | Detect configuration changes | Alert when a device's running config differs from the stored backup |

### Choosing the right tool for a scenario

- "Which host is using most of the internet link?" Use **flow data**.
- "Why does this application handshake fail?" Use a **packet capture**, fed by **port mirroring** or a TAP.
- "Alert me immediately when a switch port goes down." Use **SNMP traps** (or syslog alerts).
- "Graph CPU on every router every five minutes." Use **SNMP polling** or an **API**.
- "Correlate failed logins across firewalls and servers." Use a **SIEM**.
- "Tell me when a new device appears on the network." Use **scheduled network discovery**.

## Exam tips

- SNMP polling uses UDP 161, traps use UDP 162, and syslog traditionally uses UDP 514.
- SNMPv3 is the only SNMP version with real authentication and encryption; v1 and v2c send community strings in plaintext.
- Flow data shows conversations and volumes; packet capture shows full packet detail.
- You need port mirroring or a TAP to capture traffic between other hosts on a switch.
- A baseline must exist before anomaly alerts are meaningful.
- Syslog severity 0 is the most severe (Emergency) and 7 is the least (Debug).

## Check yourself

1. A manager wants to know which internal hosts sent the most data to the internet last week. Which monitoring method fits best?
**Answer:** Flow data (NetFlow, IPFIX, or sFlow), because it summarizes conversations and byte counts.

2. What is the difference between an SNMP trap and an SNMP poll?
**Answer:** A poll is the manager requesting data from the agent; a trap is an unsolicited message the agent sends when an event occurs.

3. Why might a packet capture on your laptop not show traffic between two servers on the same switch?
**Answer:** Switches forward unicast frames only to the destination port, so you need port mirroring or a TAP.

4. Which syslog severity number is more urgent, 2 or 5?
**Answer:** 2 (Critical); lower numbers are more severe.
