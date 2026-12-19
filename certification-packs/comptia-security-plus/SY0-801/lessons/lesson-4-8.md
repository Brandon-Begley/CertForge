An investigation is only as good as its evidence. Knowing which log, capture or image answers which question lets you reconstruct what happened quickly, and handling that evidence properly means your conclusions hold up with management, auditors or a court.

## Log and trace data types

| Source | What it records | Typical investigative question |
|---|---|---|
| Access and accounting (logical) | Who accessed which system, resource or file, and what they did; RADIUS/TACACS+ accounting, file access auditing | Which accounts opened the payroll folder last week? |
| Access and accounting (physical) | Badge readers, door controllers, visitor logs | Was this employee actually in the building when their workstation was used? |
| Device | Routers, switches, firewalls, printers, IoT: config changes, interface events, rule hits | Who changed the firewall rule, and what traffic did it allow? |
| Server | OS event logs (Windows event logs, Linux syslog/journal), service start/stop, privilege use | Was a new service or scheduled task created? |
| Application | Errors, transactions and user actions inside web apps, databases, email | Which queries hit the database during the suspected injection? |
| Authentication | Logons, failures, lockouts, MFA prompts, token issuance from directory services and identity providers | Was this a password spray, and did any attempt succeed? |
| Communication | Email gateway, chat, VoIP and proxy logs | Who received the phishing email, and who clicked the link? |
| Audit | Tamper-evident records of security-relevant and administrative actions, often required for compliance | Who granted themselves admin rights? |
| Endpoint | EDR telemetry: process creation, command lines, file writes, registry changes, network connections per process | What ran after the user opened the attachment? |
| Network | Firewall, IDS/IPS, DNS, DHCP, proxy and VPN logs | Which internal host resolved the malicious domain? |
| Metadata | Data about data: email headers, file timestamps and owners, document author fields, photo location tags | Where did this email really originate, and when was the file last modified? |

Correlation across sources is the real power. DHCP logs map an IP address to a machine at a specific time; authentication logs map the machine to a user; badge logs show whether that user was physically present.

## Data sources beyond raw logs

- **Vulnerability scans**: show what weaknesses existed on the affected system, which helps identify the likely entry point.
- **Automated reports**: scheduled summaries from security tools, such as daily failed login reports or patch compliance, that can reveal when something changed.
- **NetFlow / IPFIX**: flow records showing source, destination, ports, protocol, volume and timing. IPFIX is the IETF standard based on NetFlow version 9. Ideal for spotting exfiltration (large outbound transfers) or beaconing (small regular connections) without storing payloads.
- **Surveillance footage**: CCTV can confirm or refute physical presence and show tailgating or device theft.
- **Security tools**: EDR, IDS/IPS, DLP, email security and firewall consoles each keep detections with context.
- **Dashboards**: a fast overview that shows when activity spiked and where to dig first; they summarize, so always drill into the underlying records.
- **Packet captures**: full contents of traffic. Best for proving exactly what was sent, but large, short-lived unless retained deliberately, and often encrypted.

## Integrity of files and logs

Attackers frequently delete or alter logs to hide their tracks. Protect evidence by:

- Forwarding logs off the host to a central collector or SIEM in near real time
- Using write-once or immutable storage for archives
- Hashing evidence files (for example, with SHA-256) when collected and again before analysis; matching hashes show nothing changed
- Restricting and auditing who can access or delete logs
- Keeping clocks synchronized (NTP) so timelines from different sources line up

File integrity monitoring tools alert when critical system files or configurations change unexpectedly.

## System images

| Type | What it captures | When to use |
|---|---|---|
| Memory dump | Contents of RAM: running processes, network connections, encryption keys, injected or fileless malware | Collect first, before shutdown, because it is lost at power-off |
| Bit-level copy (forensic image) | Every bit of a drive, including deleted files, slack and unallocated space | Full disk forensics; created with a write blocker and verified by hash |
| Snapshot | Point-in-time state of a virtual machine or cloud volume, sometimes including memory | Fast capture in virtual and cloud environments without taking the system offline |

A normal file copy or backup is not a forensic image: it misses deleted data and changes access metadata.

## Stakeholders in an investigation

- **Human Resources**: involved when an employee is a suspect or a witness; ensures discipline follows policy and employment law, and coordinates interviews.
- **Accounts (finance)**: relevant for fraud, invoice redirection or payment diversion, and for quantifying financial loss; they hold transaction records that show what money moved.
- **Legal**: advises on privacy, evidence handling, legal holds, regulatory notification and whether law enforcement should be involved. Investigations may be run under legal privilege.

Share findings on a need-to-know basis; an investigation into an insider must not tip off the subject.

## Log-parsing techniques

Logs are large and inconsistent, so analysts filter, extract and pivot.

- **Filtering**: narrow by time window, host, user or event ID. For example, on Windows, event 4624 is a successful logon and 4625 a failed logon.
- **Pattern matching**: `grep` on Linux or `Select-String` in PowerShell finds lines containing a string or regular expression, such as an IP address.
- **Field extraction**: tools like `awk`, `cut` or SIEM parsers split lines into fields so you can count by user or source IP. `jq` queries JSON-formatted logs.
- **Aggregation and sorting**: count and rank, such as top source IPs for failed logins, to separate a password spray (a few common passwords tried across many accounts, often from many sources) from brute force (many passwords tried against one account).
- **Timeline building**: merge events from several sources in time order to tell the story of the attack.
- **Normalization**: convert time zones and field names to a common format before comparing sources.

## Example

Finance reports a supplier payment sent to a new bank account. Email gateway logs show the "supplier" message came from a look-alike domain, and its headers reveal the sending server. Identity provider logs show the accounts payable clerk's mailbox was accessed from an unfamiliar country two days earlier, after a successful sign-in with MFA approved by push. Mailbox audit logs show an inbox rule created to hide replies from the real supplier. Legal places a hold on the mailbox, finance contacts the bank to attempt recovery, and the analyst records hashes of every exported log.

## Exam tips

- Need to know which machine had an IP at a given time? Check DHCP logs. Which user? Check authentication logs.
- NetFlow shows who talked to whom and how much; packet capture shows the content.
- Memory is most volatile: dump it before imaging the disk or shutting down.
- Hashes prove integrity; chain of custody documents handling. You need both.
- Metadata such as email headers often reveals spoofing that the visible message hides.
