The web browser is the application users spend the most time in, and it is where they meet phishing pages, malicious downloads, and fake extensions. A technician needs to install it safely, keep it patched, and know which settings to change when a user's browser misbehaves or needs locking down.

## Downloading and installing a browser

### Trusted versus untrusted sources

Install browsers, and any software, only from **trusted sources**: the vendor's official website, the operating system's app store, or the organization's software deployment tool. Untrusted sources include download portals that wrap installers with adware, links in emails or pop-up ads, and file-sharing sites. Search ads can also point to look-alike sites hosting malware, so type the vendor's address or use a bookmark instead.

### Verifying with hashing

A **hash** is a fixed-length fingerprint calculated from a file. If even one bit of the file changes, the hash changes completely. Many vendors publish the expected hash (commonly SHA-256) next to the download. After downloading, calculate the hash yourself and compare:

| Platform | Command |
|---|---|
| Windows PowerShell | `Get-FileHash .\installer.exe -Algorithm SHA256` |
| Windows command prompt | `certutil -hashfile installer.exe SHA256` |
| Linux | `sha256sum installer.bin` |
| macOS | `shasum -a 256 installer.dmg` |

A match shows the file was not corrupted or altered in transit. It does not prove the publisher is trustworthy, and if an attacker controls the download page they could change the published hash too. Code-signing certificates on the installer provide the publisher-identity check.

## Browser patching

Browsers receive security fixes very frequently, and attackers actively exploit unpatched browser flaws. Leave **automatic updates** enabled, and remind users that an update often finishes only after the browser restarts; a browser left open for weeks may be running old code. In managed environments, administrators control update behavior with group policies or management tools and should not block updates indefinitely.

## Extensions and plug-ins

**Extensions** add features to the browser, such as password managers, note-taking tools, or ad blockers. Because many extensions can read and change the content of every page you visit, a malicious or compromised extension can steal passwords and session data.

- Install only from the browser's official store (trusted source), and prefer well-known publishers with many users and recent updates.
- Read the permissions requested. A coupon extension asking to "read and change all your data on all websites" deserves scrutiny.
- Avoid extensions from email links, unknown websites, or bundled installers (untrusted sources).
- Remove extensions that are unused. Popular extensions are sometimes sold to new owners who push malicious updates.

**Plug-ins** are older, separately installed components that let the browser run content such as Flash or Java applets. Most have been retired: Adobe ended support for Flash Player at the end of 2020, and modern browsers no longer support the old plug-in interfaces. If a site demands an old plug-in, treat it as a warning sign.

## Password managers

Browsers include built-in password managers that save and fill credentials and can generate strong, random passwords. Dedicated password manager applications add features such as cross-browser and cross-platform support, secure sharing, and breach monitoring. Either way, protect the vault with a strong master password or device sign-in plus multifactor authentication. Password managers also help resist phishing, because they fill credentials only on the exact site that saved them.

## Secure connections and valid certificates

HTTPS uses TLS to encrypt traffic between the browser and the site and to prove the site's identity with a digital certificate. A certificate is considered valid when:

- It was issued by a certificate authority (CA) the browser trusts.
- It has not expired and has not been revoked.
- The name on the certificate matches the site's domain name.

If any check fails, the browser shows a full-page warning. Common causes include an expired certificate, a self-signed certificate on an internal device, a name mismatch, or an incorrect clock on the user's computer, since a wrong date makes valid certificates appear expired or not yet valid. Users should not click through warnings on public sites. Remember that HTTPS proves the connection is encrypted to the named site, not that the site is honest; phishing sites can have valid certificates too.

## Browser settings

| Setting | What it does | When to use it |
|---|---|---|
| Pop-up blocker | Stops sites from opening new windows unprompted | Leave on; add exceptions only for trusted business sites that need pop-ups |
| Clearing browsing data | Removes history, cookies, saved form data, and more | Shared computers, privacy, or after an account compromise |
| Clearing cache | Deletes stored copies of pages, images, and scripts | Pages look outdated or broken after a site change; fixes many display problems |
| Private-browsing mode | Does not keep history, cookies, or form data after the window closes | Shared or public computers, testing a site without saved sign-ins |
| Sign-in/browser data synchronization | Syncs bookmarks, passwords, history, and settings across devices through a browser account | Convenience on personal devices; avoid signing in on shared computers, and be careful mixing personal and work profiles |
| Ad blockers | Block advertisements and many trackers | Reduce malvertising risk and tracking; some sites may break |
| Proxy | Sends browser traffic through an intermediary server | Corporate filtering and monitoring; incorrect proxy settings are a common cause of "no internet in the browser" |
| Secure DNS | Sends DNS lookups encrypted, using DNS over HTTPS | Prevents eavesdropping and tampering with name lookups on untrusted networks |

Private browsing is often misunderstood. It does not hide activity from the network administrator, the internet provider, or the websites visited, and it does not protect against malware. It only avoids leaving local traces on that device.

Clearing the cache and clearing cookies have different effects: clearing cache fixes stale content, while clearing cookies also signs the user out of websites.

## Browser feature management

Browsers let you **enable or disable** individual components:

- **Extensions** can be turned off without uninstalling, which is a quick way to test whether an extension is causing a problem. Each major browser has an extensions page for this.
- **Plug-ins and built-in features** such as the PDF viewer, JavaScript, autofill, or password saving can be switched on or off in settings.
- **Site permissions** control which sites can use the camera, microphone, location, notifications, and pop-ups. Unwanted notification permissions are a common source of fake virus alerts, and revoking them fixes the problem.

In businesses, administrators enforce these settings centrally through group policy or device management, for example forcing safe settings and allowing only approved extensions.

## Troubleshooting example

A user reports constant pop-up "virus detected" alerts even when the browser is closed. The technician checks site permissions and finds a suspicious site allowed to send notifications, revokes it, reviews installed extensions and removes an unfamiliar one, clears browsing data, and confirms the browser is up to date.

## Exam tips

- Comparing a downloaded file's hash to the vendor's published hash confirms integrity, not publisher trust.
- Certificate warnings on many sites at once often point to a wrong system date and time.
- Private browsing leaves no local history, but it does not make the user anonymous on the network.
- Clearing the cache fixes stale or broken page content; clearing cookies signs users out.
- Install extensions only from official stores and review their permissions; disable extensions to isolate browser problems.
- A misconfigured proxy can stop the browser from loading pages while other network tools work.
