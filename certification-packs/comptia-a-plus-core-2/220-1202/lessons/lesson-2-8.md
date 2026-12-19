Phones and tablets hold email, saved passwords, MFA apps, and company files, and they are lost far more often than desktops. Securing them combines device settings, timely updates, recovery tools, and organizational policy enforced through management software.

## Hardening the device

### Device encryption

Modern iOS and Android devices encrypt storage by default. On iPhones and iPads, data protection is tied to the passcode, so setting a passcode is what makes the encryption meaningful. On Android, current devices ship with encryption enabled, again protected by the lock screen credential. A technician's job is usually to confirm that a screen lock exists, because without one, anyone holding the unlocked device can read everything.

### Screen locks

| Lock type | How it works | Security level |
|---|---|---|
| Swipe | Slide to open, no secret | None; only prevents pocket presses |
| Pattern | Connect dots in a shape | Low; short patterns are easy to guess and smudge trails can reveal them |
| PIN | Numeric code | Moderate; longer PINs are much stronger than four digits |
| Password/passphrase | Alphanumeric secret | Strong when long |
| Fingerprint | Biometric sensor | Convenient and strong for daily use; a PIN or password remains the fallback |
| Facial recognition | Camera-based face match | Strength varies by implementation; systems using depth sensors resist photos better than basic 2D camera matching |

Biometrics are convenience features layered over a knowledge factor. The device still requires the PIN or password after a restart and after repeated biometric failures, which is why the fallback secret must be strong.

Pair the lock with a short **auto-lock timeout**, so the screen locks itself after a minute or two of inactivity.

### Failed login attempt restrictions

Mobile operating systems slow down guessing by adding increasing delays after repeated wrong entries. They can also be configured to **erase the device** after a set number of failures; iOS offers an option to erase all data after 10 failed passcode attempts, and MDM platforms can enforce a similar rule on both iOS and Android. This makes brute-forcing a stolen phone impractical, but users must understand the risk before it is enabled, and backups become essential.

### Configuration profiles

A configuration profile is a bundle of settings pushed to a device, often by MDM. Profiles can require a passcode of a certain length, configure Wi-Fi and VPN connections, install certificates, set email accounts, and restrict features such as the camera or app installation. Users should only install profiles from their own IT department, because a malicious profile can install a rogue certificate or route traffic through an attacker's VPN or proxy.

## Patch management

Mobile vulnerabilities are fixed through two channels:

- **OS updates** from Apple, or from Google and the device manufacturer (and sometimes the carrier) for Android. Android devices receive updates for a limited support period that varies by manufacturer, so older devices may stop receiving security fixes.
- **Application updates** from the official app store. Enable automatic updates where possible.

A device that no longer receives OS security updates is a candidate for replacement, especially if it accesses company data. MDM can report OS versions and block out-of-date devices from company resources.

## Endpoint security software

- **Antivirus and anti-malware** apps are common on Android, where users can install apps from outside the Play Store (sideloading). iOS restricts apps to a sandbox, so security apps there focus more on web protection and device checks than on scanning files.
- **Content filtering** blocks access to malicious or inappropriate websites and apps, either on the device or through a filtering service or MDM policy. It is common on company-owned and children's devices.

## Locating, wiping, and backing up

| Feature | What it does | Example services |
|---|---|---|
| Locator applications | Show the device on a map, play a sound, or mark it as lost | Apple Find My; Google's Android device locator; MDM location features |
| Remote wipe | Erase the device over the network when recovery is unlikely | Same services, plus MDM |
| Remote backup applications | Copy data to the cloud so a lost or wiped device can be restored | iCloud Backup, Google backup, third-party backup apps |

The typical response to a lost phone is: try to locate it, lock it or mark it lost with a message, and wipe it if it cannot be recovered. A recent backup turns a wipe from a disaster into an inconvenience. Activation lock features on many devices also prevent a thief from setting up a wiped device without the owner's credentials.

## Policies and procedures

### Mobile device management (MDM)

MDM software lets an organization enroll devices and centrally enforce settings: passcode rules, encryption, approved apps, Wi-Fi and VPN profiles, OS version requirements, remote lock and wipe, and reporting. Many products are grouped under the broader term unified endpoint management, but the idea is the same.

### BYOD versus corporate-owned

| Model | Owner | Typical control |
|---|---|---|
| BYOD (bring your own device) | Employee | Limited control; company data kept in a separate work container or work profile; selective wipe removes only company data |
| Corporate-owned | Organization | Full control; IT can restrict features, install apps, and fully wipe |
| Corporate-owned, personally enabled | Organization | Company device that allows some personal use under policy |

BYOD saves the company hardware costs and keeps employees on familiar devices, but it raises privacy questions. Employees often object to a full wipe of their personal photos, which is why **selective wipe** and separated work profiles exist. A clear acceptable use policy should state what IT can see and do on a personal device before the employee enrolls it.

### Profile security requirements

Organizations define the minimum security a device must meet before it can reach company email or files: for example, a passcode of at least six digits, encryption on, no jailbreak or root, a current OS version, and MDM enrollment. Devices that fall out of compliance can be blocked automatically until fixed.

## Scenario

A sales manager reports her phone left in a taxi. The help desk uses the MDM console to mark the device lost and display a contact number. After a day with no recovery, the technician issues a wipe. Because the phone was company-owned, a full wipe is appropriate. A new phone is enrolled in MDM, the configuration profile reapplies email and VPN settings, and her data returns from the cloud backup.

## Exam tips

- Swipe offers no security; pattern is weak; PIN and password strength depend on length; biometrics still need a fallback secret.
- Encryption on mobile devices relies on the screen lock credential; no lock means effectively no protection.
- On BYOD devices, prefer a selective wipe of company data over a full device wipe.
- Configuration profiles enforce settings, but a profile from an untrusted source can install certificates or proxies that intercept traffic.
- Failed-attempt wipe settings stop brute-force guessing but can destroy data, so pair them with backups.
- MDM is the tool that ties these together: enforcing policy, reporting compliance, and performing remote lock and wipe.
