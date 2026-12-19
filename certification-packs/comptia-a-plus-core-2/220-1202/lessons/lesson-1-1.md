A support technician rarely works with only one platform. In a single day you might reset a Windows laptop, help a designer on a Mac, copy files for a Linux developer, and set up email on someone's Android phone, so you need to know what each operating system is for and how they store data.

## What an operating system does

An operating system (OS) sits between hardware and applications. It manages memory and CPU time, talks to devices through drivers, stores files through a filesystem, enforces user accounts and permissions, and gives people an interface to work in. The OS you pick decides which applications will run, which hardware is supported, and how the device is managed and secured.

## Workstation operating systems

| OS | Who makes it | Typical use | Notes |
|---|---|---|---|
| Windows | Microsoft | Most business desktops and laptops, gaming | Widest third-party application and driver support; joins Active Directory domains (on business editions) |
| macOS | Apple | Creative work, development, general use | Runs only on Apple hardware; Unix-based underneath |
| Linux | Many distributions (Ubuntu, Fedora, Debian, Red Hat Enterprise Linux and others) | Servers, developer workstations, embedded devices | Open source; free to use; you choose a distribution and a desktop environment |
| ChromeOS | Google | Schools, kiosks, lightweight laptops (Chromebooks) | Built around the Chrome browser and cloud services; Linux kernel underneath; managed centrally through a Google admin console |

A useful way to think about it: Windows is the general-purpose business default, macOS is tied to Apple hardware, Linux is flexible and free but expects more from the user, and ChromeOS trades local software for simplicity and easy management.

## Mobile operating systems

- **iOS** runs on iPhones. Apple controls the hardware and software, so updates reach supported devices at the same time, and apps normally come from the App Store.
- **iPadOS** is the tablet branch of iOS. It adds features suited to a larger screen, such as multitasking windows and stronger keyboard and pointer support.
- **Android** is developed by Google from an open-source base and is used by many manufacturers. That variety gives buyers choice, but it also means the manufacturer and carrier decide when, and for how long, a device gets updates.

In a workplace, phones and tablets are usually enrolled in a mobile device management (MDM) tool so the company can push settings, apps, and security policies.

## Filesystems

A filesystem defines how data is organized on a partition: file names, folders, permissions, and how free space is tracked. Choosing the wrong one causes real problems, such as a file that will not copy or a drive another computer cannot read.

| Filesystem | Main home | Strengths | Limits to remember |
|---|---|---|---|
| NTFS | Windows | File and folder permissions, encryption (EFS), compression, journaling, very large volumes and files | macOS can read NTFS but cannot write to it without extra software |
| ReFS (Resilient File System) | Windows Server, and higher Windows editions | Designed for data integrity and very large storage pools; detects and can repair corruption | Not used for the Windows boot volume; lacks some NTFS features |
| FAT32 | Older removable media, firmware partitions | Readable by almost everything | Maximum file size is 4 GB minus one byte; no permissions |
| exFAT | USB flash drives, SD cards | Supports large files; read/write on Windows and macOS | No journaling or permissions |
| ext4 | Linux | Mature, journaling, the default on many distributions | Windows does not read it natively |
| XFS | Linux | High-performance journaling filesystem; the default on Red Hat-family distributions | Windows does not read it natively |
| APFS (Apple File System) | macOS, iOS, iPadOS | Built for SSDs; snapshots, cloning, built-in encryption | Windows does not read it natively |

The EFI system partition that UEFI firmware boots from is formatted with a FAT filesystem, which is one reason FAT32 is still everywhere.

### Picking a filesystem: examples

- A user wants to move a 6 GB video between a Windows PC and a Mac on a USB stick. FAT32 will refuse the file because it exceeds 4 GB, and NTFS will be read-only on the Mac. **exFAT** is the practical choice.
- A Windows system drive needs permissions and encryption: **NTFS**.
- A new Linux workstation will usually be installed with **ext4** or **XFS**, depending on the distribution.

## Vendor life cycles

Every OS version has a support life cycle. While it is supported, the vendor ships security patches and bug fixes. When it reaches **end of life (EOL)**, those updates stop. The system keeps running, but every newly discovered vulnerability stays open forever. Microsoft ended support for Windows 10 on October 14, 2025, for example, with a paid Extended Security Updates program available for organizations that need more time.

Life-cycle limits also show up before EOL:

- Older hardware may not be allowed to install a newer OS version, so the device is stuck on whatever it already runs.
- Mobile devices stop receiving OS updates after the manufacturer's support window ends, even if the hardware still works.
- New applications often drop support for older OS versions, so an unsupported OS gradually loses software too.

In practice, technicians track EOL dates in the asset inventory and plan hardware refreshes or upgrades well before support ends. Running an EOL system may also break compliance requirements.

## Compatibility between operating systems

Mixed environments create a few predictable issues:

- **File formats and filesystems.** A drive formatted for one OS may be unreadable or read-only on another (see the table above).
- **Applications.** A Windows `.exe` does not run on macOS or Linux, and a macOS app does not run on Windows. Cross-platform or web-based apps avoid the problem.
- **Line endings and file names.** Windows and Linux use different line-ending characters in text files, and Linux filenames are case-sensitive while Windows filenames normally are not.
- **Network sharing.** SMB is the common language for file sharing between Windows, macOS, and Linux, so it is usually the answer when several systems need the same share.
- **Peripherals and drivers.** A printer or scanner may only ship drivers for some operating systems.

## Exam tips

- The 4 GB limit is a **file size** limit of FAT32, not just a volume limit. If a large file will not copy to a flash drive, think FAT32 and reformat as exFAT or NTFS.
- exFAT is the usual answer for a removable drive shared between Windows and macOS.
- ext4 and XFS are Linux filesystems; APFS is Apple's; NTFS and ReFS are Microsoft's.
- End of life means no more security updates, not that the OS stops working.
- ChromeOS is built on a Linux kernel but is managed and used very differently from a typical Linux desktop.
- Android update timing depends on the device maker; iOS updates come straight from Apple.
