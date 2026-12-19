Malware is the most common reason a "slow computer" ticket turns into a security incident. Recognizing what kind of malware you are dealing with tells you how it spreads, what it is after and which tool is most likely to remove it.

## Malware types

| Type | What defines it | Typical sign |
|---|---|---|
| Virus | Attaches to a file or program and spreads when that host is run | Infected files, unexpected behavior after opening a program |
| Boot sector virus | Infects the boot sector or boot code, so it loads before the OS | Boot errors, reinfection even after cleaning Windows |
| Trojan | Pretends to be useful software but carries a hidden payload | Appeared after installing a "free" tool or cracked app |
| Rootkit | Hides deep in the system, often at kernel or firmware level, and conceals itself and other malware | Antivirus finds nothing but behavior persists |
| Spyware | Secretly collects information about the user | Changed browser settings, data leaving the system |
| Keylogger | Records keystrokes (software or a physical device) to steal passwords | Accounts compromised soon after typing passwords |
| Ransomware | Encrypts files or locks the system and demands payment | Files renamed with new extensions, ransom note |
| Cryptominer | Uses the victim's CPU or GPU to mine cryptocurrency | High fan noise, CPU or GPU near 100% when idle |
| Stalkerware | Commercial spy app installed on someone's phone or PC to track their messages, location and calls | Battery drain, unknown apps with device admin rights |
| Fileless malware | Runs in memory using built-in tools such as PowerShell or WMI, leaving few or no files on disk | Suspicious script activity; traditional file scans find nothing |
| Adware | Displays unwanted ads, pop-ups or redirects | Pop-ups, new toolbars, search engine changed |
| PUP | Potentially unwanted program: usually bundled with other software and not strictly malicious, but unwanted | Extra "optimizer" or toolbar the user does not remember installing |

### Telling similar types apart

- **Virus vs. Trojan**: a virus spreads by infecting other files; a Trojan relies on tricking the user into running it and does not copy itself into other files.
- **Spyware vs. keylogger**: a keylogger is a specific kind of spyware focused on keystrokes.
- **Rootkit vs. everything else**: the defining feature is hiding. A rootkit may carry a keylogger or backdoor, but its job is to keep those invisible.
- **Adware vs. PUP**: adware's purpose is advertising; PUP is a broader category for unwanted bundled software, which often includes adware.

## Detection and prevention tools

### Antivirus and anti-malware

Traditional **antivirus** matches files against signatures of known malicious code. **Anti-malware** tools target a broader range of threats, including spyware, adware and PUPs, and often use behavioral detection. Modern products do both. Either is only as good as its latest definitions, so keeping them updated is essential.

### EDR, MDR and XDR

| Tool | What it adds |
|---|---|
| EDR (endpoint detection and response) | Continuously records activity on endpoints, detects suspicious behavior (not just known signatures), and lets responders isolate a machine or kill a process remotely |
| MDR (managed detection and response) | A service in which an outside security team monitors and responds to alerts for you, usually using EDR tools. Useful for organizations without their own security staff |
| XDR (extended detection and response) | Correlates data from endpoints plus email, network, cloud and identity systems to see attacks that cross several areas |

EDR is particularly useful against fileless malware, because it watches behavior such as a document spawning PowerShell rather than looking for a malicious file.

### Email security gateway

A gateway scans inbound and outbound mail before it reaches the mail server or user. It filters spam, strips or sandboxes dangerous attachments, checks links and can flag messages that spoof internal senders. Since a large share of malware arrives by email, this stops many threats before any user can click.

### Software firewalls

A host-based firewall such as Windows Defender Firewall can block unexpected inbound connections and, with outbound rules, stop malware from contacting its command server.

### User education

Technology does not stop a user who willingly runs a malicious file. **Anti-phishing training** teaches staff to check sender addresses, hover over links, distrust urgent requests and report suspicious messages. Simulated phishing campaigns measure how well the training is working.

## Removal methods

- **Standard scan and removal** with updated anti-malware handles most common infections.
- **Safe Mode** loads Windows with minimal drivers and startup programs, which can stop malware from loading so it can be removed.
- **Recovery console / Windows Recovery Environment (WinRE)**: offers Startup Repair, Command Prompt, System Restore and other tools from outside the running OS. Repairing the boot configuration from here can help after a boot sector infection.
- **Offline or boot-time scans**: scanning from outside the infected OS (for example, Microsoft Defender Offline scan, or a scanner booted from USB) is effective against rootkits, because the rootkit is not running to hide itself.
- **OS reinstallation**: wiping the drive and reinstalling Windows, or restoring a known-good image, is the most reliable option for rootkits, boot sector infections or when you cannot be confident the system is clean. Back up user data first, and scan that data before restoring it.

## Matching tools to threats

| Threat | Strong choice |
|---|---|
| Known common virus | Updated antivirus scan |
| Rootkit | Offline scan or reinstall the OS |
| Fileless attack | EDR behavioral detection |
| Phishing email with malware | Email security gateway plus user training |
| Small business with no security team | MDR service |
| Attack spanning email, endpoints and cloud | XDR |
| Ransomware | Restore from offline backups after removal; prevention through patching, training and EDR |

## Exam tips

- Malware that hides itself and other malware from the OS is a rootkit; plan an offline scan or reinstall.
- Constant high CPU or GPU use with no user activity suggests a cryptominer.
- A Trojan needs the user to run it; a virus spreads by infecting other files.
- Fileless malware lives in memory and abuses built-in tools, so signature scans alone often miss it.
- MDR is a service (people); EDR is a tool on the endpoint; XDR widens EDR to other data sources.
- When in doubt about whether a system is truly clean, reimaging is the safest answer.
