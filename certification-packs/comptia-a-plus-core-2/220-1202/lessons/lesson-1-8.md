Many help desks support a mix of Windows PCs and Macs, and users expect the technician to know where things are on both. You do not need to be a Mac expert, but you should recognize the main macOS tools, know how apps are installed and removed, and be able to map a Windows idea to its macOS equivalent.

## Installing and removing applications

macOS software usually arrives in one of three forms:

| File / source | What it is | How it installs |
|---|---|---|
| **.dmg** | A disk image. Double-clicking mounts it like a virtual drive | Usually you drag the app into the Applications folder, then eject the image |
| **.pkg** | An installer package | Runs a step-by-step installer that can place files in several system locations and run scripts |
| **.app** | The application itself (actually a folder, called a bundle, that Finder shows as one item) | Lives in /Applications; it is what you launch |
| **App Store** | Apple's store, signed in with an Apple ID | One-click install and automatic updates; apps are reviewed and sandboxed |

**Uninstalling**: for a typical drag-installed app, quit it and drag the .app to the Trash (on macOS versions that have Launchpad, App Store apps can also be removed by holding an icon until it jiggles and clicking the X), then empty the Trash. Settings and caches may remain in the user's Library folder. Apps installed with a .pkg may spread files around the system, so check for a vendor uninstaller before deleting.

macOS **Gatekeeper** checks that downloaded apps are signed and notarized by an identified developer. A blocked app can be allowed in the Privacy & Security settings if you trust it.

## System folders

| Folder | Contents |
|---|---|
| /Applications | Apps available to all users |
| /Users | One home folder per account (for example /Users/jsmith) |
| /Library | Shared fonts, preferences, plug-ins and support files for all users |
| /System | The operating system itself; protected and read-only in normal use |
| /Users/username/Library | That user's own preferences, caches and app data; hidden by default in Finder |

The tilde `~` is shorthand for the current user's home folder, so `~/Library` is the per-user Library.

## System Settings (formerly System Preferences)

Older macOS versions call it **System Preferences**; newer versions (macOS Ventura onward) renamed it **System Settings** with a sidebar layout. The areas you will use most:

- **Displays**: resolution, arrangement of multiple monitors, Night Shift.
- **Network**: Wi-Fi, Ethernet, VPN, DNS and proxy settings per interface.
- **Printers & Scanners**: add a printer (many work automatically via AirPrint) or scanner.
- **Privacy & Security**: which apps may use the camera, microphone, location, files and screen recording; Gatekeeper and FileVault settings.
- **Accessibility**: VoiceOver screen reader, zoom, display contrast, captions, pointer and keyboard aids.
- **Time Machine**: Apple's built-in backup (see below).

## Security and maintenance tools

- **FileVault**: full-disk encryption for the startup disk. Turning it on produces a recovery key; store it safely (or escrow it to an Apple Account or an MDM system), because losing both password and key means losing the data.
- **Keychain** (managed in the Keychain Access app and, in recent versions, the Passwords app): stores saved passwords, certificates, Wi-Fi keys and secure notes. iCloud Keychain syncs these across the user's Apple devices.
- **Disk Utility**: view drives, run **First Aid** to check and repair a volume, erase and format, partition, and create disk images.
- **Terminal**: the command-line shell (zsh by default on current versions). Many Linux-style commands such as `ls`, `cd`, `ps` and `sudo` work here.
- **Force Quit**: press **Command+Option+Esc** (or choose Force Quit from the Apple menu) to close a frozen app, similar to ending a task in Task Manager.
- **Activity Monitor** is the closer equivalent of Task Manager for viewing CPU, memory and processes.

## Desktop features

| Feature | What it does | Rough Windows equivalent |
|---|---|---|
| **Finder** | File manager | File Explorer |
| **Dock** | Bar for launching and switching apps | Taskbar |
| **Spotlight** | System-wide search (Command+Space) | Start menu search |
| **Mission Control** | Shows all open windows and desktops at once | Task View |
| **Multiple desktops (Spaces)** | Separate virtual desktops you swipe between | Virtual desktops |
| **Gestures** | Multi-finger trackpad swipes and pinches for navigation, Mission Control and switching Spaces | Precision touchpad gestures |
| **Continuity** | Features that let Apple devices work together: Handoff of tasks, Universal Clipboard, AirDrop, phone calls and texts on the Mac | Phone Link (partially) |

## Apple ID, iCloud and corporate restrictions

An **Apple ID** (now branded **Apple Account**) signs the user into the App Store and **iCloud**. iCloud provides:

- **iCloud Drive**: cloud file storage synced across devices, optionally including the Desktop and Documents folders.
- **iMessage**: Apple's messaging service between Apple devices.
- **FaceTime**: audio and video calling.
- Photos, contacts, calendars, and Keychain sync.

In a business, these personal services can be a data-leak risk. Companies often manage Macs through an **MDM** system that can restrict iCloud Drive, block personal Apple IDs from syncing work data, enforce FileVault, and push apps and settings. Apple also offers **Managed Apple Accounts** that the organization controls. Expect a scenario where the correct answer is to follow corporate policy rather than sign in with a personal account.

## Best practices

- **Backups**: Time Machine makes automatic hourly backups to an external drive or supported network destination, keeping hourly backups for the past 24 hours, daily backups for the past month and weekly backups after that until the disk is full. Individual files or the whole Mac can be restored from it.
- **Updates and patches**: install macOS and app updates through **Software Update** in System Settings and the App Store.
- **Rapid Security Response (RSR)**: a newer Apple mechanism that delivers urgent security fixes between regular updates, often without the full update process. They can be applied quickly and, if needed, removed.
- **Antivirus**: macOS includes built-in protections (Gatekeeper, XProtect malware signatures, and System Integrity Protection), but Macs can still get malware, and many organizations add a third-party endpoint protection product.

## Exam tips

- .dmg is a mountable disk image, .pkg is an installer package, .app is the application bundle itself.
- Removing most apps is dragging the .app to the Trash; .pkg installs may need a vendor uninstaller.
- FileVault is encryption, Time Machine is backup, Keychain is password storage. Do not mix them up.
- Command+Option+Esc opens Force Quit; Command+Space opens Spotlight.
- Mission Control shows all windows and Spaces; Continuity links a Mac with an iPhone or iPad.
- Rapid Security Response delivers urgent security fixes between full updates.
