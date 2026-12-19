Malware rarely announces itself honestly. A user reports that the browser "keeps going to weird sites" or that files "have strange names now," and the technician has to recognize that as a security incident, contain it, and clean it up without making it worse.

## Reading the symptoms

Group what the user describes into OS symptoms and browser symptoms. Many have innocent explanations too, so confirm before declaring an infection.

### Operating system symptoms

| Symptom | Possible malicious cause | Innocent explanations to rule out |
|---|---|---|
| Unable to access the network | Malware changed proxy, DNS or firewall settings, or security software isolated the host | Cable, Wi-Fi, IP settings, outage |
| Desktop alerts and unwanted notifications | Adware, or a site the user allowed to send browser push notifications | Legitimate app notifications |
| False alerts about antivirus protection | **Rogue antivirus (scareware)** that fakes infection warnings to sell a "fix" or get remote access | Real alerts from the installed, known AV product |
| Missing or renamed files | **Ransomware** encrypting files and adding new extensions, or a wiper | User moved or renamed them; sync conflict |
| Inability to access files | Files encrypted by ransomware, or permissions altered | NTFS permissions change by an admin; drive failure |
| Altered system files | Rootkits or other malware replacing or modifying OS files | Pending update |
| OS update failures | Malware disabling Windows Update or security services to stay hidden | Low disk space, corrupted update cache, network issues |

A key skill is telling a **real** antivirus alert from a **fake** one. Real alerts come from the security product the organization installed and appear in its console and in Windows Security. Fake alerts often appear in a browser window, use alarming language, list a phone number, or push the user to download a different product.

### Browser symptoms

| Symptom | Common causes |
|---|---|
| Random or frequent pop-ups | Adware, malicious extensions, or allowed site notifications |
| Redirection to unexpected sites | Browser hijacker extension, changed home page or search engine, modified **hosts file**, malicious DNS server or proxy |
| Certificate warnings | Wrong system date and time, expired or mismatched certificate on the site, or a malicious root certificate or proxy intercepting traffic |
| Degraded browser performance | Too many or malicious extensions, crypto-mining scripts, adware |

Certificate warnings deserve care. If the warning appears on many well-known sites at once, suspect the local machine: check the clock first, then look for an unknown proxy or a rogue trusted root certificate. If it appears on one site only, the site's own certificate may be expired or misconfigured. Users should never be told to just click through certificate warnings.

For redirection, check the Windows hosts file at `C:\Windows\System32\drivers\etc\hosts`. Malware can add lines that point well-known names, such as a bank or a security vendor's update site, to an attacker's address.

## Responding: a structured removal process

When malware is confirmed or strongly suspected, follow an orderly process. A widely taught sequence is:

1. **Investigate and verify** the symptoms, so you are sure it is malware.
2. **Quarantine** the infected system: disconnect it from the network so it cannot spread or keep sending data.
3. **Disable System Restore** (in Windows) so malware hiding in restore points cannot be restored later.
4. **Remediate**: update the anti-malware tool's definitions, then scan and remove. Scanning from Safe Mode or from a bootable preinstallation environment helps against malware that protects itself while Windows is running.
5. **Schedule scans and run updates** for the OS and applications so the hole is closed.
6. **Enable System Restore** again and create a fresh, clean restore point.
7. **Educate the end user** on how the infection happened and how to avoid it.

## Specific fixes

- **Browser cleanup**: remove unknown extensions, reset the browser to default settings, restore the home page and search engine, and revoke notification permissions for unwanted sites.
- **Network access**: check proxy settings, DNS servers, the hosts file and firewall rules after removal; malware often leaves these changed.
- **Ransomware**: isolate immediately, report to security per policy, and restore from clean, offline or immutable backups. Removing the malware does not decrypt the files.
- **Rootkits and persistent infections**: if you cannot be confident the system is clean, back up the user's data, wipe the drive and reinstall the OS from known-good media. This is often faster and more trustworthy than repeated scans.
- **OS update failures**: after cleaning, re-enable Windows Update and related services, clear the update cache if needed, and install all pending updates.
- **Accounts**: change passwords that may have been captured, ideally from a clean device, and verify MFA is in place.

## Prevention

Keep the OS, browsers and plug-ins patched; use a supported anti-malware product; give users standard rather than administrator accounts; limit browser extensions by policy; keep reliable backups with at least one copy offline; and train users to recognize fake alerts and phishing links. Most of the symptoms in this lesson begin with a user clicking something.

## Exam tips

- Quarantine (disconnect) before you remediate, and disable System Restore before cleaning.
- Files with new, odd extensions and a ransom note mean ransomware: isolate and restore from backup.
- Redirects to wrong sites point to a hijacker extension, a modified hosts file, or rogue DNS/proxy settings.
- Certificate warnings on every site suggest a wrong clock or interception on the local PC.
- Pop-up warnings with a phone number are scareware, not real antivirus.
- Educating the user is the last step, not optional.
