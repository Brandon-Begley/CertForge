Security analysts rarely see an attack directly; they see its traces in logs, alerts, and user reports. Being able to read those clues and name the attack behind them is what turns a confusing alert into a fast, correct response.

## Malware and its tell-tale signs

| Type | What it does | Typical indicators |
|---|---|---|
| Ransomware | Encrypts files (and often steals them first) and demands payment | Mass file renaming with new extensions, ransom notes in folders, shadow copies deleted |
| Trojan | Pretends to be legitimate software while carrying a hidden payload | A recently installed "free tool" followed by unexpected outbound connections |
| Worm | Spreads on its own across the network by exploiting vulnerabilities | Sudden spike in scanning traffic between internal hosts, many machines infected quickly |
| Virus | Attaches to files or programs and needs a user action to spread | Modified executables or documents, infection that follows shared files |
| Spyware | Quietly collects user activity or data | Unknown processes sending small amounts of data out regularly |
| Adware | Pushes unwanted advertising | Pop-ups, changed browser home page or search engine |
| Rootkit | Hides itself and other malware deep in the OS, sometimes the kernel or boot process | Security tools disabled or giving inconsistent results; files visible from offline scans but not from the running OS |
| Keylogger | Records keystrokes to capture passwords and messages | Credential misuse soon after a user typed a password; unknown driver or browser extension |
| Logic bomb | Code that waits for a trigger (a date or an event) before acting | Damage that starts at a specific time, often traced to an insider's script |
| Fileless malware | Runs in memory using built-in tools such as scripting engines, leaving few files on disk | Unusual command lines for PowerShell or similar tools, encoded scripts, persistence in the registry or scheduled tasks |

The key distinction between a worm and a virus is that a worm needs no human help to spread.

## Physical attacks

- **Tailgating**: following an authorized person through a secured door. Access vestibules and staff awareness are the main defenses.
- **Shoulder surfing**: watching someone type a PIN or password. Privacy screens and awareness help.
- **Skimming**: a hidden device on a card reader or ATM copies card data.
- **Forced entry**: physically breaking in, such as prying a door or breaking a window. Look for damaged locks, alarms, and camera footage.

## Network attacks

| Attack | Indicator |
|---|---|
| DDoS | A huge volume of traffic from many sources, service slows or fails; amplified attacks show large responses from services such as DNS or NTP aimed at the victim |
| Protocol downgrade | A connection negotiates an older, weaker protocol or cipher than both sides support |
| Rogue access point / evil twin | An unauthorized wireless network, sometimes with the same name as the real one |
| Sniffing | Capturing traffic; often paired with an interface in promiscuous mode or an unknown device on a mirror port |
| Spoofing | Forged source addresses (IP, MAC, or email sender) |
| On-path | Traffic secretly routed through the attacker, for example via ARP poisoning; look for duplicate MAC entries for the gateway IP or unexpected certificate warnings |
| DNS attacks and cache poisoning | Users sent to the wrong IP for a known name; a resolver's cache holds forged records |

## Social engineering

- **Phishing**: fraudulent messages, usually email, sent broadly to trick people into clicking, opening, or revealing information.
- **Spear phishing**: phishing aimed at a specific person or group using personal details.
- **Whaling**: spear phishing aimed at senior executives.
- **Smishing**: the same tricks via text message.
- **Vishing**: voice calls, often impersonating IT support or a bank.
- **Quishing**: phishing that hides the malicious link inside a QR code, which slips past email link filters and is often scanned with a less-protected phone.
- **Impersonation**: pretending to be someone trusted, such as a vendor, auditor, or executive.
- **Deepfake**: AI-generated audio or video that mimics a real person, for example a "CEO" voice call approving an urgent wire transfer.

The common thread is urgency and authority. Verifying requests through a separate, known channel defeats most of them.

## Indicators of compromise (IoCs)

IoCs are artifacts that suggest a system has been breached. Some are concrete and shareable through threat feeds; others are behavioral.

- **Hash**: the hash value of a known malicious file. Matching hashes identify the same file anywhere, but changing a single byte changes the hash.
- **IP address and domain**: known command-and-control servers or phishing sites.
- **Malicious processes**: unknown or misnamed processes, or legitimate tools running from odd locations.
- **File system artifacts**: unexpected files, dropped tools, new scheduled tasks or services.
- **Timestamps**: activity at unusual hours, or file timestamps that have been altered to blend in.
- **Log manipulation**: missing log entries, gaps in time, or cleared event logs. Attackers erase evidence.
- **Excessive resource consumption**: unexplained CPU, memory, disk, or bandwidth use (for example cryptomining or data exfiltration).
- **Plaintext strings**: readable text found in a binary or in traffic, such as a hardcoded server name or a ransom message.
- **Account lockout**: many lockouts can point to password guessing.
- **Impossible travel**: the same account logs in from two places too far apart for the time between logins.
- **Concurrent sessions**: one account active in several places at once when that should not happen.

## Application attacks

- **Injection**: untrusted input is treated as code or a command. SQL injection is the best-known form; input like `' OR 1=1 --` in a login field is a classic sign.
- **Buffer overflow**: more data is written than a memory buffer can hold, overwriting adjacent memory and potentially running attacker code. Long strings of repeated characters in input are a hint.
- **Replay**: captured valid traffic (such as an authentication message) is sent again. Timestamps, nonces, and session expiry defend against it.
- **Privilege escalation**: gaining higher rights than granted, either vertically (user to admin) or horizontally (one user to another user's data).
- **Forgery**: tricking a system into making a request on the attacker's behalf. Cross-site request forgery abuses a victim's logged-in browser; server-side request forgery makes a server fetch internal resources.
- **Directory traversal**: using sequences like `../` to read files outside the intended folder.

## Credential attacks

| Attack | Pattern in the logs |
|---|---|
| Brute force | Many passwords tried against one account, often causing lockout |
| Password spraying | A few common passwords tried against many accounts, staying under lockout thresholds |
| User enumeration | Probing to learn which usernames exist, often by noticing different error messages |
| Replay | A captured credential or token reused |
| MFA bypass | Repeated push prompts until a user approves (MFA fatigue), SIM swapping, or stealing a session token after MFA |

## Exam tips

- Many accounts, one or two failed logins each, from one source: password spraying. One account, hundreds of attempts: brute force.
- Worms self-propagate; viruses need a user action. Logic bombs wait for a trigger.
- Fileless malware is spotted by behavior (odd scripting tool command lines), not by file hashes.
- Impossible travel and concurrent sessions point to stolen credentials or tokens.
- Cleared logs or time gaps are themselves an indicator of compromise.
- Quishing uses QR codes; smishing uses SMS; vishing uses voice.
