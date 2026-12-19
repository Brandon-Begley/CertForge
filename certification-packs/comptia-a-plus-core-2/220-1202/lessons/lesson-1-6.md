Many help desk tickets are solved by changing one setting: showing file extensions, adjusting power behavior, or fixing a proxy. Windows keeps these settings in two places, the classic Control Panel and the newer Settings app, and you need to know your way around both.

## Control Panel vs. Settings

Microsoft has been moving options from Control Panel into the Settings app for several releases, but many advanced options still live only in Control Panel. A good habit is to search the Start menu for the setting's name; Windows will open whichever location holds it.

## Key Control Panel applets

| Applet | What you do there |
|---|---|
| Internet Options | Browser-related system settings: security zones, clearing browsing data, trusted sites, certificates, and **proxy settings** (Connections tab > LAN settings) |
| Devices and Printers | See attached devices, set the default printer, open printer properties and print queues |
| Programs and Features | Uninstall or repair desktop programs; **Turn Windows features on or off** (for example Hyper-V or the Windows Subsystem for Linux) |
| Network and Sharing Center | View the active network and its profile, **change adapter settings** (IP address, DNS servers), and set advanced sharing options such as network discovery and file and printer sharing |
| System | Computer name, edition, activation; Advanced system settings reach performance options, virtual memory, environment variables, System Protection (restore points), and Remote settings |
| Windows Defender Firewall | Turn the firewall on or off per network profile, allow apps through, and open advanced rules |
| Mail | Manage Outlook desktop profiles and data files; appears only when Outlook (desktop) is installed |
| Sound | Choose default playback and recording devices and adjust device properties |
| User Accounts | Change account type (standard or administrator), manage credentials, and adjust User Account Control (UAC) notification level |
| Device Manager | View devices and manage drivers |
| Indexing Options | Choose which locations Windows Search indexes and rebuild the index when search results are missing or wrong |
| Administrative Tools | A folder of shortcuts to the MMC consoles and other admin tools; called **Windows Tools** in Windows 11 |

## File Explorer Options

Three tabs matter most:

- **General.** Choose whether File Explorer opens to Home (Quick access) or This PC, whether folders open in the same or a new window, single-click vs. double-click, and privacy options to clear recent file history.
- **View.** The settings technicians change constantly:
  - **Hidden files and folders**: switch to "Show hidden files, folders, and drives" to see items such as the AppData folder.
  - **Hide extensions for known file types**: uncheck it to see full names. This is a security habit, because a file named `invoice.pdf.exe` otherwise appears as `invoice.pdf`.
  - **Hide protected operating system files**: a separate checkbox that reveals critical system files; leave it checked unless you need them.
- **Search.** Controls how File Explorer searches, such as whether to include system directories or compressed files.

## Power Options

Power Options control how the computer saves energy.

| State | What happens | Trade-off |
|---|---|---|
| Sleep (also called standby or suspend) | Work stays in RAM, most components power down | Resumes in seconds; uses a little power; a laptop battery can eventually drain |
| Hibernate | RAM contents are written to a file on disk (`hiberfil.sys`) and the PC powers off | Uses no power and survives a dead battery, but resumes more slowly |
| Shut down with fast startup | Apps close and users sign out, but the Windows kernel session is saved to disk | Faster boot; some driver and update problems persist until you **Restart**, which always does a full boot |

Other options in this applet:

- **Power plans** such as Balanced, Power saver, and High performance (the visible list depends on the device). Each plan bundles display, sleep, and processor settings.
- **Choose what closing the lid does** and what the power button does, separately for battery and plugged in.
- **Turn on fast startup** (under "Choose what the power buttons do"). Disabling it can help when a device or dual-boot system misbehaves after shutdown.
- **USB selective suspend** (in a plan's advanced settings) lets Windows cut power to idle USB devices. If a USB device keeps disconnecting, disabling this is a common fix.

## The Settings app

Windows 11 groups settings into these main areas (Windows 10 names differ slightly):

| Area | Typical tasks |
|---|---|
| System | Display, sound, notifications, storage, power and battery, about this PC |
| Devices (Bluetooth & devices) | Pair Bluetooth devices, printers and scanners, mouse and touchpad |
| Network and Internet | Wi-Fi, Ethernet, VPN, proxy, metered connections, airplane mode |
| Personalization | Background, colors, themes, lock screen, Start and taskbar layout |
| Apps | Installed apps, default apps, startup apps, optional features |
| Accounts | Sign-in options (PIN, Windows Hello), work or school accounts, family and other users |
| Time and Language | Date, time zone, region formats, keyboard languages, speech |
| Gaming | Game Mode, game bar, capture settings |
| Ease of Access (Accessibility in Windows 11) | Text size, magnifier, high-contrast themes, narrator, captions, keyboard and mouse aids |
| Privacy (Privacy & security) | App permissions for location, camera, and microphone; diagnostic data |
| Update and Security (Windows Update) | Check for and pause updates, update history, active hours; in Windows 10 this area also held recovery, backup, and Windows Security |

## Scenarios

- A user cannot hear a video call through a headset. **Sound** settings: set the headset as the default playback and recording device.
- A company proxy must be configured on a PC. **Internet Options > Connections > LAN settings**, or **Settings > Network and Internet > Proxy**.
- A user received an attachment named `report.docx` that is actually an executable. Turn off **Hide extensions for known file types** so the real extension is visible.
- A laptop's battery is dead every Monday after being "turned off" in a bag over the weekend. It was sleeping, not shut down; configure the lid action or use hibernate.
- Windows Search cannot find files that are definitely there. Rebuild the index in **Indexing Options**.

## Exam tips

- Proxy settings live in Internet Options (Connections) and in Settings > Network and Internet.
- Programs and Features is also where you turn Windows features on or off.
- Sleep keeps data in RAM; hibernate saves it to disk and powers off.
- Restart performs a full boot even when fast startup is enabled; shutdown does not.
- Showing hidden files and showing file extensions are separate checkboxes in File Explorer Options > View.
- Administrative Tools is called Windows Tools in Windows 11.
