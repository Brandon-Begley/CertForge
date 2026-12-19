Attackers usually find it easier to fool a person than to break encryption. Support staff are both targets and the first line of defense, so you need to recognize social engineering, name common technical attacks and spot the weaknesses that let them succeed.

## Social engineering

Social engineering manipulates people into revealing information or performing actions. It works by exploiting trust, urgency, fear, curiosity or a desire to be helpful.

### Phishing and its variants

| Attack | Channel and target |
|---|---|
| Phishing | Mass email that impersonates a trusted brand or service to steal credentials or deliver malware |
| Spear phishing | Phishing aimed at a specific person or small group, using personal details to look convincing |
| Whaling | Spear phishing aimed at senior executives such as a CEO or CFO |
| Vishing | Voice phishing over phone calls, often with a spoofed caller ID |
| Smishing | Phishing by SMS or text message, such as a fake parcel delivery notice |
| QR code phishing | A malicious QR code, on a poster, sticker or email, sends the victim to a fake login page or malware download |

A useful way to remember: the prefix tells you the channel (vishing is voice, smishing is SMS), while spear and whaling describe who is targeted.

### In-person techniques

- **Shoulder surfing**: watching someone type a PIN or password, or reading their screen. Privacy screens and awareness help.
- **Tailgating**: following an authorized person through a secured door without badging in. (When the employee knowingly holds the door, some sources call it piggybacking.) Access control vestibules and a "one badge, one person" policy counter it.
- **Impersonation**: pretending to be someone with authority, such as a help desk technician, vendor, delivery driver or executive, to gain access or information.
- **Dumpster diving**: searching trash for printed documents, sticky notes or discarded drives. Shredding and secure disposal defeat it.

## Threats and attacks

| Attack | What happens |
|---|---|
| DoS | One source floods a system or exploits a flaw to make a service unavailable |
| DDoS | Many sources, often a botnet of compromised devices, flood a target at once; much harder to block |
| Evil twin | A rogue access point broadcasts the same SSID as a legitimate network to lure users and capture their traffic |
| Zero-day | Exploits a vulnerability that the vendor has not yet fixed or does not yet know about |
| Spoofing | Faking an identity, such as an email sender, IP address, MAC address or caller ID |
| On-path | The attacker secretly sits between two parties, reading or altering traffic (formerly called man-in-the-middle) |
| Brute force | Trying every possible password combination until one works |
| Dictionary attack | Trying words from a list of common passwords and real words, which is faster than pure brute force |
| Insider threat | A current or former employee, contractor or partner misuses legitimate access, deliberately or by carelessness |
| SQL injection | Entering database commands into a web form or URL so the application runs them against its database |
| Cross-site scripting (XSS) | Injecting malicious script into a website so it runs in other visitors' browsers |
| Business email compromise (BEC) | Using a compromised or spoofed business email account to trick staff into paying fake invoices or changing payroll details |
| Supply chain / pipeline attack | Compromising a trusted vendor, software update or build pipeline so the malicious code reaches every customer |

### Telling similar attacks apart

- **SQL injection vs. XSS**: SQL injection attacks the server's database; XSS attacks the users who visit the site.
- **Brute force vs. dictionary**: brute force tries everything; dictionary tries likely candidates. Account lockout policies slow both.
- **Evil twin vs. on-path**: an evil twin is one way to become on-path, specifically by using a fake wireless network.
- **BEC vs. phishing**: BEC usually has no malware or link at all. It is a convincing request for money or data from an account the victim trusts.
- **DoS vs. DDoS**: count the sources. One attacker is DoS; many distributed systems is DDoS.

## Vulnerabilities

A vulnerability is a weakness an attack can exploit. Common ones include:

- **Unpatched systems**: missing OS or application updates leave known holes open. Most real-world attacks use vulnerabilities that already have patches available.
- **Unprotected systems**: computers with antivirus disabled or missing, or with the firewall turned off.
- **End-of-life (EOL) systems**: hardware or software the vendor no longer supports and no longer patches. Any new vulnerability stays open forever. Options are to upgrade, replace or isolate them.
- **Non-compliant systems**: devices that do not meet the organization's security baseline or regulatory requirements, such as a laptop without disk encryption when policy requires it.
- **Bring your own device (BYOD)**: personal phones and laptops may be unpatched, shared with family or lack security software, and the company has less control over them. MDM and clear policies reduce the risk.

## Defending against these attacks

| Weakness | Control |
|---|---|
| Phishing and BEC | Security awareness training, email gateway, verifying payment changes by a separate phone call |
| Tailgating | Access control vestibule, guards, badge policy |
| Dumpster diving | Shredding, secure media disposal |
| Password attacks | Long passwords, MFA, account lockout |
| Evil twin | WPA3 or Enterprise authentication, VPN on public Wi-Fi, user awareness |
| SQL injection and XSS | Input validation in web applications, patching |
| Unpatched and EOL systems | Patch management, retirement plans |

## Exam tips

- Match the prefix to the channel: vishing is voice, smishing is text, QR code phishing starts with a scan.
- Whaling targets executives; spear phishing targets any specific person.
- A fake access point with a real network's name is an evil twin.
- If the attack has no previous patch, it is a zero-day.
- BEC is about fraudulent requests, often for payments, from a trusted email account.
- EOL means no more patches, which makes it a permanent vulnerability.
