A phone carries email, banking apps, MFA codes and company data, so a compromised phone is a compromised identity. Technicians need to recognize risky configurations before they cause trouble and recognize the symptoms when something malicious is already on the device.

## Risky configurations

Mobile operating systems are built around a few protections: apps come from a reviewed store, each app runs in its own **sandbox**, and users do not have full administrative control of the OS. Each of the following weakens one of those protections.

### Unofficial app sources

Installing apps from outside the official store is called **sideloading**. On Android this usually means installing an APK file after allowing "install unknown apps" for a browser or file manager. Third-party app stores and download sites may not review apps at all, so they are a common way to deliver malware. On iOS, sideloading is far more limited, but attackers have abused enterprise distribution certificates and configuration profiles to push apps outside the App Store.

Response: remove the untrusted app, turn the unknown-sources permission back off, and on managed devices let MDM policy block sideloading.

### Developer mode

**Developer options** on Android (unlocked by tapping the build number several times) expose settings such as USB debugging, which lets a connected computer issue commands and install apps. iOS also has a Developer Mode setting for running apps under development. These modes are meant for developers; on an ordinary user's phone they increase the attack surface, especially USB debugging left on. Turn them off unless there is a business need.

### Root access and jailbreaking

**Rooting** (Android) and **jailbreaking** (iOS) give the user, and any app the user approves, full control of the OS. That removes sandbox protections and usually blocks or breaks official security updates. Consequences:

- Malware can gain system-level access.
- Many banking, payment and corporate apps detect rooted or jailbroken devices and refuse to run.
- MDM tools commonly flag these devices as noncompliant and block company email or data.
- Warranty and vendor support may be affected.

The fix is to restore the device to official firmware, typically through a factory restore or the vendor's restore tool.

### Unauthorized or malicious apps and app spoofing

An **unauthorized app** is one that breaks company policy, even if it is not malicious. A **malicious app** is designed to steal data, show ads, mine cryptocurrency or spy on the user. **Application spoofing** means a fake app that imitates a real one: a similar name, a copied icon and a lookalike developer name, built to harvest credentials. Checking the publisher name, the review history and the permissions requested before installing helps avoid them.

## Symptoms of a compromised device

| Symptom | What it may mean |
|---|---|
| High network traffic | An app is sending data out (exfiltration) or downloading ads or payloads in the background |
| Data-usage limit notification | The same, noticed by the carrier or the OS; a sudden jump with normal user habits is suspicious |
| Degraded response time | Malware using CPU, for example for crypto mining; may also cause heat and battery drain |
| Limited or no internet connectivity | Malicious VPN or proxy settings, altered DNS, or a configuration profile redirecting traffic |
| High number of ads | Adware, often bundled in a free app; ads may even appear outside the app or on the lock screen |
| Fake security warnings | Pop-ups claiming the phone is infected, pushing the user to install a "cleaner" or call a number |
| Unexpected application behavior | Apps opening on their own, settings changing, new apps appearing |
| Leaked personal files or data | Contacts, photos or messages exposed; accounts used without the owner's knowledge |

None of these alone proves malware; a heavy streaming habit can also blow through a data limit. The signal is a symptom that does not match how the person actually uses the device, especially if it started after a new app was installed.

## Investigating and cleaning up

1. **Isolate if needed.** For a corporate device showing data leakage, disconnect it from the network and notify security per policy.
2. **Review recent installs** and uninstall anything unknown or sideloaded. Android's safe mode starts the phone with third-party apps disabled, which helps confirm an app is the cause and makes removal easier.
3. **Check permissions and device admin rights.** Malicious Android apps often request device administrator or accessibility access to make removal harder; revoke it, then uninstall. On iOS, check for unknown configuration profiles and VPN settings and remove them.
4. **Check battery and data usage screens** to find which app is consuming resources.
5. **Update the OS and apps** and run a reputable mobile security scan where policy allows.
6. **Factory reset** if the infection cannot be removed confidently, then restore only from a backup made before the problem began.
7. **Protect accounts.** Change passwords used on the device and review MFA, because credentials may already be stolen.

## Prevention on managed devices

Mobile device management (MDM) can block unknown sources, detect root or jailbreak, require a screen lock and encryption, enforce OS updates, and allow only approved apps. Pair this with user training: only install from the official store, read permission requests, and ignore pop-ups that claim the device is infected.

## Exam tips

- Sideloading or using an unofficial store is the most common root cause in mobile malware scenarios.
- Rooting or jailbreaking removes sandbox protection; corporate apps and MDM often refuse such devices.
- Unexplained data overage, heat, battery drain and slowness together suggest a malicious background app.
- Fake "your phone is infected" warnings are themselves the scam; do not install what they push.
- Leaked data means also resetting passwords, not just removing the app.
