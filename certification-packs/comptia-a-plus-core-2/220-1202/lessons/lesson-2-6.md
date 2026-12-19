A malware infection on a small office PC needs a repeatable process, not guesswork. Following the steps in order prevents common mistakes, like cleaning a system while it is still spreading malware to the rest of the network or restoring the infection from an old restore point.

## The ten-step process at a glance

| Step | Action | Why it matters |
|---|---|---|
| 1 | Investigate and verify malware symptoms | Confirm it really is malware before taking disruptive action |
| 2 | Quarantine the infected system | Stop the spread to other devices and shared drives |
| 3 | Disable System Restore (Windows Home) | Prevent infected restore points from being used later |
| 4 | Remediate the infected system | Begin cleaning |
| 5 | Update anti-malware software | Make sure the scanner knows about the latest threats |
| 6 | Scan and remove, using Safe Mode or a preinstallation environment if needed | Remove malware that resists normal scans |
| 7 | Reimage or reinstall if needed | Guarantee a clean system when removal is uncertain |
| 8 | Schedule scans and run updates | Close the holes that let malware in and catch future threats |
| 9 | Enable System Restore and create a new restore point (Windows Home) | Give the user a clean recovery point |
| 10 | Educate the end user | Reduce the chance of reinfection |

Steps 4 through 7 are all part of remediation; steps 5 and 6 describe how you remediate, and step 7 is the fallback.

## Step 1: Investigate and verify

Gather symptoms and rule out other causes. Common malware symptoms include pop-ups, browser redirects, a changed home page, slow performance, high CPU with no visible cause, disabled security software, files that are renamed or encrypted, unfamiliar programs, and friends receiving emails the user did not send. Ask the user what they were doing when it started, such as opening an attachment or installing software. Slowness alone could be a failing drive, so verify before you treat it as an infection.

## Step 2: Quarantine

Disconnect the computer from the network. Unplug the Ethernet cable and turn off Wi-Fi, and do not connect removable drives that will be used elsewhere. Malware such as ransomware and worms can spread across shared folders. If you need to download tools or updates, do so on a clean computer and bring them over on media you will scan or wipe afterward.

## Step 3: Disable System Restore

System Restore points can contain copies of the malware. If you clean the system and then the user (or you) rolls back to an earlier restore point, the infection can return. Turning System Restore off deletes the existing restore points on that drive. On Windows, this is set in System Properties > System Protection by selecting the drive, choosing Configure and turning off protection.

## Steps 4 to 6: Remediate, update and scan

1. **Update the anti-malware definitions first.** A scan with week-old definitions may miss new variants. If the infected computer cannot update safely while quarantined, update it offline using definitions downloaded on a clean machine, or use a bootable scanner with current definitions.
2. **Scan and remove.** Run a full scan with the updated tool and quarantine or delete what it finds.
3. **Use Safe Mode** if malware prevents the scanner from running or keeps restarting. Safe Mode loads only essential drivers and services, so much malware does not start.
4. **Use a preinstallation environment** if the malware is deeply embedded. Booting from Windows PE, the Windows Recovery Environment or a vendor's bootable rescue disk lets you scan the drive while the infected OS is not running, which is especially effective against rootkits. Microsoft Defender Offline scan works in a similar way.
5. Check for leftovers: browser extensions, startup entries in Task Manager, scheduled tasks and changed proxy or DNS settings.

## Step 7: Reimage or reinstall

If malware keeps coming back, the system shows signs of a rootkit or ransomware, or you simply cannot be confident it is clean, wipe it. Back up the user's data (documents, not programs), scan that backup, then reimage from a known-good image or reinstall Windows. Restore the data after the system is patched and protected. Reimaging often takes less time than chasing a stubborn infection.

## Step 8: Schedule scans and run updates

Apply all Windows updates and application updates, since an unpatched vulnerability may have been the way in. Configure automatic definition updates and regular scheduled scans so future threats are caught early.

## Step 9: Re-enable System Restore

Once the system is clean, turn System Protection back on and create a manual restore point. The user now has a known-good point to return to if something goes wrong later.

## Step 10: Educate the user

Explain what likely caused the infection and how to avoid it next time: do not open unexpected attachments, verify links before clicking, avoid pirated or untrusted downloads, keep software updated and report anything odd early. Document the incident and the fix in the ticketing system as well.

## Common mistakes

| Mistake | Problem |
|---|---|
| Scanning before quarantining | Malware keeps spreading while you work |
| Scanning before updating definitions | New variants are missed |
| Restoring an old restore point after cleaning | Can reintroduce the malware |
| Re-enabling System Restore before cleaning | Creates an infected restore point |
| Skipping user education | The same behavior leads to reinfection |
| Restoring backups without scanning them | Brings infected files back |

## Exam tips

- Learn the order. The most tested sequence points are: quarantine before cleaning, disable System Restore before remediating, and update definitions before scanning.
- System Restore is disabled early (step 3) and re-enabled near the end (step 9) with a fresh restore point.
- Safe Mode and preinstallation environments are scanning techniques for stubborn malware, not separate steps.
- Reimaging is the answer when an infection cannot be removed reliably.
- User education is always the final step.
