Storage holds the one thing a business cannot simply buy again: its data. Recognizing the early warning signs of a failing drive or a degraded RAID array gives you the chance to back up and replace hardware before anything is lost.

## First rule: protect the data

Before you run repair tools, reseat cables, or rebuild an array, ask whether a current backup exists. Many repair actions write to the disk, and some (such as initializing a disk or recreating an array) can destroy what is on it. If a failing drive holds the only copy of important data, copy it off first or stop and escalate to a data recovery service. A drive that is clicking or grinding should be powered on as little as possible.

## Mechanical drives versus solid-state drives

| Trait | Hard disk drive (HDD) | Solid-state drive (SSD / NVMe) |
|---|---|---|
| Moving parts | Spinning platters, moving read/write heads | None |
| Typical failure sounds | Clicking, grinding, whining | None; failures are silent |
| Common failure pattern | Bad sectors growing over time, head or motor failure | Sudden failure, read-only mode, or controller failure; cells also wear out after many writes |
| Performance problems | Fragmentation, bad sectors that take many retries | Nearly full drive, missing or outdated firmware, wrong interface or slot |

Because SSDs make no noise, a "clicking" or "grinding" symptom immediately tells you the device is a mechanical drive.

## Sounds and lights

- **Clicking** from an HDD usually means the read/write head cannot read the platters correctly and keeps resetting. This is a sign of imminent or current failure. Back up immediately if the drive still responds.
- **Grinding** points to physical damage such as a failing spindle bearing or heads touching the platter surface. Power it off; continued use can scrape away data.
- **LED status indicators** on a drive, drive bay, or storage enclosure report activity and health. Exact colors and blink patterns vary by vendor, but a solid amber or red fault light on a server drive bay usually marks the failed disk to replace. A drive activity light that stays solidly lit while the system is frozen suggests the system is stuck waiting on storage.
- **Audible alarms** come from many hardware RAID controllers and storage enclosures when an array becomes degraded or a disk fails. Do not just silence the alarm; find out which disk failed.

## S.M.A.R.T. warnings

**Self-Monitoring, Analysis, and Reporting Technology (S.M.A.R.T.)** is built into drives and tracks health attributes such as reallocated sectors, read errors, power-on hours and temperature. A S.M.A.R.T. failure or warning may appear in the firmware at startup or in a disk utility. Treat it as a prediction that the drive will fail: back up the data and plan a replacement. S.M.A.R.T. cannot catch every failure, so a clean report does not prove a drive is healthy.

## Boot and detection problems

**"Bootable device not found"** (or similar wording) means the firmware could not find anything to start an operating system from. Work through it in this order:

1. Remove USB drives, memory cards, and discs that might be first in the boot order.
2. Check the firmware boot order and confirm the system drive is detected at all.
3. Confirm the boot mode matches the disk: a GPT system disk normally boots in UEFI mode, an MBR disk in legacy (CSM) mode.
4. Reseat or replace the data and power cables, or reseat an M.2 drive.
5. If the drive is detected but will not boot, repair the boot configuration from recovery media.
6. If the drive is not detected anywhere, suspect drive failure.

**Missing drives in the OS** is different: the system boots, but a second drive does not appear in File Explorer. Common causes:

- A brand-new disk has not been initialized and partitioned yet. In Windows, Disk Management shows it as unallocated or not initialized.
- The volume exists but has no drive letter assigned.
- The drive is disabled in the firmware, or the cable is loose.
- The storage controller mode was changed (for example between AHCI and RAID) and the OS lacks the matching driver.

## Data loss, corruption and slow storage

**Data loss or corruption** shows up as files that will not open, folders that vanish, or file system errors. Causes include bad sectors, sudden power loss during writes, failing cables, and malware. Back up what can be read, then check the file system with a tool such as `chkdsk` in Windows. Repeated corruption on the same disk means replacement, not repair.

**Extended read/write times** and **low IOPS** (input/output operations per second) mean storage is responding slowly. Possible causes:

- A drive that is retrying bad sectors over and over
- A degraded RAID array or one that is rebuilding, which slows everything
- A heavily fragmented HDD (SSDs should not be defragmented in the traditional way; the OS optimizes them with TRIM instead)
- An SSD that is almost full
- A drive connected to a slower port or running in an older compatibility mode
- Too many workloads sharing the same disks

## RAID troubleshooting

RAID combines disks for speed, redundancy, or both. Knowing how many failures each level can survive tells you how urgent a problem is.

| Level | Method | Minimum disks | Can lose |
|---|---|---|---|
| RAID 0 | Striping | 2 | No disks; one failure destroys the array |
| RAID 1 | Mirroring | 2 | One disk of the mirror |
| RAID 5 | Striping with distributed parity | 3 | One disk |
| RAID 6 | Striping with double parity | 4 | Two disks |
| RAID 10 | Mirrored pairs that are striped | 4 | One disk per mirrored pair |

**RAID failure** has two stages. A **degraded** array has lost a disk but still works because of redundancy; it is now one more failure away from data loss, so replace the failed disk promptly and let the array **rebuild**. A **failed** array has lost more disks than its level can tolerate, and the data must come from backup.

An **array missing** entirely, where the OS no longer sees the volume, can mean a failed RAID controller, lost controller configuration, a missing controller driver after an OS reinstall, or several disks disconnected at once (for example a loose backplane cable). Do not recreate or initialize the array to "fix" it; that can erase the data. Check the controller's management utility, cables, and drivers first.

When replacing a failed disk, use the drive bay's fault light or the controller's report to identify the correct disk. Pulling the wrong disk from a degraded array can turn a degraded array into a failed one.

## Exam tips

- RAID is not a backup. It protects against a disk failure, not against deletion, corruption, ransomware, or a fire.
- Clicking and grinding mean a mechanical HDD is failing. Back up first, minimize power-on time, and replace it.
- A S.M.A.R.T. warning predicts failure: back up and replace before it fails completely.
- "Bootable device not found" after someone leaves a USB stick in usually means boot order, not a dead drive.
- RAID 0 has no redundancy. A single disk failure loses the whole array.
- A new second drive that does not appear in File Explorer often just needs to be initialized, partitioned and given a letter.
