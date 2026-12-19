Installing or upgrading an operating system is one of the most common hands-on jobs in IT, and a bad choice early on, such as the wrong partition style or a missing storage driver, can cost hours. This lesson walks through how to boot the installer, which kind of installation to perform, and what to check before you start.

## Boot methods: where the installer comes from

The computer must start from installation media instead of its normal drive. You usually pick the source in the firmware's one-time boot menu or by changing the boot order in UEFI/BIOS setup.

| Boot source | When it fits |
|---|---|
| USB flash drive | The everyday choice for a single PC; create it with a media creation tool or by writing an ISO image |
| Solid-state or flash drive | Similar to USB; any bootable flash storage can hold an installer |
| External or hot-swappable drive | Carrying several installers or images; drive can be connected without shutting down |
| Network boot (PXE) | The network card requests a boot image from a deployment server; no media needed at the desk |
| Internet-based | The installer or recovery environment is downloaded during the process, such as cloud-based reset or recovery options |
| Internal drive (partition) | A recovery or installer partition on the same disk |

**Multiboot** means more than one OS is installed on the same computer, and a boot manager asks which one to start. Each OS normally needs its own partition. Multiboot is handy for testing but adds complexity, and installing an older OS after a newer one can overwrite the boot manager.

## Types of installations

- **Clean install.** Wipe the target partition and install a fresh OS. You get a known-good system with no leftover problems, but you must reinstall applications and restore data afterwards.
- **Upgrade (in-place).** Install the new version over the old one, keeping files, settings, and most applications. Faster for the user, but it carries forward any clutter or misconfiguration.
- **Image deployment.** Capture a configured reference computer as an image, then copy that image to many machines. Common in organizations that need identical builds.
- **Remote network installation.** The installation files are pulled from a server across the network, often combined with PXE boot.
- **Zero-touch deployment.** A new device is shipped straight to the user. When it first connects to the internet, it registers with the organization's management service and configures itself, installing policies and apps with little or no technician involvement. Microsoft's version of this approach is Windows Autopilot.
- **Recovery partition.** Many manufacturers include a hidden partition that can return the computer to its factory image. It is quick, but it also restores the factory bloatware and removes your data.
- **Repair installation.** Reinstall the OS over itself to fix damaged system files while keeping data and applications. On Windows this is done by running setup from within Windows and choosing to keep files and apps.

## Partitioning: MBR vs. GPT

Before an OS can be installed, the disk needs a partition table.

| Feature | MBR (master boot record) | GPT (GUID partition table) |
|---|---|---|
| Firmware pairing | Legacy BIOS | UEFI |
| Partitions | Up to 4 primary, or 3 primary plus 1 extended holding logical drives | Up to 128 partitions in Windows |
| Maximum disk size used | About 2 TB (with common 512-byte sectors) | Far beyond any current disk |
| Resilience | One copy of the partition table | Primary and backup partition tables, with checksums |

Windows 11 requires UEFI, which means its system disk uses GPT. If a large disk only shows about 2 TB of usable space, it was probably initialized as MBR.

## Drive format

After partitioning, each partition is formatted with a filesystem. Windows installs to NTFS. A **quick format** writes a new empty filesystem; a full format also scans the partition for bad sectors, so it takes much longer. Formatting does not securely erase data.

## Third-party drivers

Windows setup includes drivers for most common storage controllers, but some RAID controllers and newer NVMe or server controllers need a driver from the hardware vendor. The classic symptom is that setup reports no drives to install to. The fix is to choose **Load driver** during setup and point it at the vendor driver on a USB stick. After installation, also check Device Manager for missing chipset, network, or graphics drivers.

## Upgrade considerations

Before upgrading, work through a short checklist:

1. **Back up files and user preferences.** Even a reliable in-place upgrade can fail. Back up documents, browser bookmarks, email data files, and application settings, and verify the backup can be restored.
2. **Check application and driver support.** Confirm that business-critical applications and their versions are supported on the new OS, and that drivers exist for printers, scanners, and specialized hardware. Look for backward compatibility options if an old application must keep running.
3. **Check hardware compatibility.** Confirm CPU, RAM, storage, firmware, and security chip requirements. A compatibility checker from the OS vendor can do much of this.
4. **Confirm licensing and activation.**
5. **Plan for downtime and a rollback path.**

## Feature updates and product life cycle

Modern Windows receives two kinds of updates. Monthly **quality updates** deliver security and bug fixes. **Feature updates** deliver a new version of Windows with new capabilities; for Windows 11 they arrive about once a year. Each feature update has its own support window, so staying on an old version eventually means losing security updates, even on a supported OS family. For Windows 11, Home and Pro versions are supported for 24 months and Enterprise and Education versions for 36 months.

Organizations usually test feature updates on a pilot group before rolling them out broadly. Tie this back to the life-cycle idea from objective 1.1: plan upgrades before support ends, not after.

## Scenario

A technician must move 40 office PCs from an older Windows version to the current one. The PCs are only two years old and meet the hardware requirements. The team builds one reference PC, captures an image, and deploys it to the rest over the network using PXE boot, after first backing up each user's profile data. A laptop that fails the hardware check is flagged for replacement instead of being forced through an unsupported upgrade.

## Exam tips

- "No drives found" during setup almost always means a missing storage or RAID driver; use Load driver.
- GPT goes with UEFI; MBR goes with legacy BIOS and tops out around 2 TB and four primary partitions.
- A clean install gives the most reliable result; an in-place upgrade keeps data and apps.
- A repair installation fixes the OS while keeping files; a recovery partition usually returns the PC to factory state.
- Zero-touch deployment means the device configures itself from the cloud when the user first signs in.
- Always back up and check compatibility before an upgrade.
