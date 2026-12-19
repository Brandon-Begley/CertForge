An attacker only needs one weak spot, while defenders have to know about all of them. Learning to name the kinds of weakness, and to see every place an attacker could touch your environment, is the first step toward deciding what to fix first.

## Vulnerability versus attack surface

A **vulnerability** is a weakness that could be exploited: a bug, a bad setting, a missing patch, a password that never changes. The **attack surface** is the sum of all the points where an attacker could try to interact with your systems: open ports, exposed applications, user accounts, devices, cloud storage, even people. Shrinking the attack surface (turning off what you do not need) reduces the number of places a vulnerability can hide.

## Lifecycle problems: unsupported, unpatched, obsolete, unmanaged

| Condition | What it means | Why it is risky |
|---|---|---|
| Unpatched | A fix exists but has not been applied | Attackers reverse-engineer published patches and target systems that lag behind |
| Unsupported | The vendor has stopped issuing security fixes (end of support) | New flaws will never be fixed, no matter how diligent you are |
| Obsolete | Old hardware or software that no longer fits current needs or standards | Often cannot run modern protections such as current encryption or endpoint agents |
| Unmanaged | Not enrolled in patching, monitoring, or inventory tools | Nobody notices when it falls behind or gets compromised |

When an unsupported system cannot be retired, the usual answer is **compensating controls**: isolate it on its own network segment, restrict who can reach it, and monitor it closely.

## Ports, services, and applications

Every listening port is a door. Services that are enabled by default but never used (an old file-sharing protocol, a remote management interface) add risk without adding value. Hardening means disabling unneeded services and closing their ports.

Applications add their own weaknesses:

- **Race conditions** happen when the result depends on the timing of two operations. The classic form is **time-of-check to time-of-use (TOCTOU)**: a program checks something (for example, that a user may write to a file) and then acts on it a moment later. If an attacker changes the object between the check and the use, the program acts on something it never checked.
- **Malicious updates** abuse the trust we place in update mechanisms. If an attacker compromises a vendor's build or update server, a signed, "legitimate" update can deliver malware to every customer.

## Code-level weaknesses

- **Hardcoded secrets**: passwords, API keys, or private keys written directly into source code or configuration files. Anyone who can read the code, or a copy of it posted publicly, gets the secret. Use a secrets manager or vault instead.
- **Unsafe exception handling**: when an error occurs, the application either reveals too much (stack traces, database names, file paths in the error page) or fails into an insecure state (skipping an authorization check because an exception was thrown). Errors should be logged in detail internally and shown generically to users.

## Operating system and virtualization

OS-level vulnerabilities include kernel flaws that allow privilege escalation, weak default settings, and excessive local admin rights. Virtualization adds two notable concerns:

- **VM escape**: code running inside a virtual machine breaks out to the hypervisor, and from there can reach other VMs on the same host.
- **Resource reuse**: memory or storage released by one VM is handed to another without being cleared, potentially exposing data.

VM sprawl (virtual machines created and forgotten) is also an unmanaged-system problem in disguise.

## Zero-day and cryptographic weaknesses

A **zero-day** is a vulnerability the vendor does not yet know about or has not yet fixed, so there is no patch. Defenses are layered controls, behavior-based detection, and fast response, rather than patching.

**Cryptographic vulnerabilities** include deprecated algorithms (for example DES or MD5 used for security purposes), short key lengths, poor random number generation, reused keys, and expired or mismanaged certificates. The math may be sound but the implementation or configuration is not.

## Credentials, rogue devices, and shadow IT

- **Unmanaged or stale credentials**: accounts of departed employees that were never disabled, service accounts with passwords that never rotate, and shared logins nobody owns. These are attractive because using them looks like normal activity.
- **Rogue devices**: unauthorized hardware attached to the network, such as a personal wireless access point plugged into a wall jack or a small computer hidden behind a printer.
- **Shadow IT**: systems or cloud services adopted by staff without IT or security approval, such as a team storing customer files in a personal cloud account. The security team cannot protect what it does not know exists.

## Wireless, mobile, and identity

**Wireless and low-power communications** (Wi-Fi, Bluetooth, Zigbee and similar IoT radios) extend the attack surface beyond your walls. Weak pairing, outdated protocols, and devices with no update path are common problems.

**Mobile devices** bring risks such as **sideloading** (installing apps from outside the official store), **jailbreaking or rooting** (removing the OS's built-in restrictions), lost or stolen devices, and outdated OS versions.

**Identity providers** (the systems that authenticate users for many applications through single sign-on) are high-value targets. A misconfigured or compromised identity provider can grant access to everything that trusts it.

## Large language models

When an organization adds an **LLM** to its applications, the model, its prompts, its connected data sources, and any tools it can call all become part of the attack surface. Objective 2.6 covers the specific AI threats; here the key idea is that an AI feature is another input channel an attacker can reach.

## Misconfiguration and public exposure

**Misconfiguration** is one of the most common root causes of breaches: default passwords left in place, overly broad firewall rules, debug modes left on, permissive access policies.

Two cloud-era examples stand out:

| Exposure | Example | Fix |
|---|---|---|
| Public repositories | A developer pushes code containing an API key to a public code-hosting site | Secret scanning before commit, rotate any exposed secret immediately |
| Public object storage | A storage bucket holding backups is set to allow anonymous read access | Block public access by default, review bucket policies, monitor for changes |

Note that removing a leaked secret from a repository does not make it safe; it may already have been copied, so the secret must be revoked and replaced.

## Exam tips

- Unpatched means a fix exists but was not applied; unsupported means no fix will ever come. Compensating controls are the answer when you cannot upgrade.
- A zero-day has no patch by definition, so "apply the patch" is never the right answer for one.
- TOCTOU is a race condition: the gap between checking and using is the weakness.
- Shadow IT is about unapproved services or systems used by staff; a rogue device is unauthorized hardware on the network.
- A leaked hardcoded secret must be rotated, not just deleted from the code.
- Misconfiguration (including public cloud storage) is a vulnerability even when the software itself has no bugs.
