Most help desk tickets about Windows are not about a broken feature; they are about a computer that crashes, boots slowly, or behaves oddly. A technician who knows which tool fits which symptom can fix the problem quickly instead of reinstalling Windows by reflex.

## Start with evidence, not guesses

Before changing anything, collect information. Ask what changed recently (a new driver, an update, new hardware, a new app), and check the logs Windows already keeps.

| Tool | What it tells you |
|---|---|
| Event Viewer (`eventvwr.msc`) | Detailed System and Application logs with error and warning entries, sources and event IDs |
| Reliability Monitor | A day-by-day timeline of app crashes, Windows failures and installs, easy to read for "what changed on Tuesday?" |
| Task Manager | Live CPU, memory, disk and network use per process; Startup apps list |
| Resource Monitor | Deeper per-process detail on disk and network activity |
| Services console (`services.msc`) | Service status, startup type, logon account and recovery actions |
| System Configuration (`msconfig`) | Boot options such as Safe boot, and selective startup for clean-boot testing |

A good habit: match the timestamp of the first failure to whatever was installed or changed just before it.

## Blue screens and system instability

A **blue screen of death (BSOD)** is Windows stopping itself because continuing could corrupt data. The screen shows a **stop code** (for example `IRQL_NOT_LESS_OR_EQUAL` or `CRITICAL_PROCESS_DIED`) and sometimes the name of the failing driver file. Windows usually writes a dump file, commonly in `C:\Windows\Minidump`, which can be analyzed later.

Common causes and responses:

- **Faulty or new driver**: roll back the driver in Device Manager, or boot to Safe Mode and remove it.
- **Bad RAM**: run Windows Memory Diagnostic or a dedicated memory tester; reseat or replace modules.
- **Overheating or failing hardware**: check fans, dust and temperatures.
- **Corrupted system files**: run `sfc /scannow`; if SFC cannot repair files, run `DISM /Online /Cleanup-Image /RestoreHealth` and then SFC again.
- **A bad update**: uninstall the recent update or use System Restore.

**System instability** (random freezes, lockups, apps misbehaving without a full BSOD) has the same suspect list: drivers, memory, heat, power and corrupted files. Reliability Monitor is very useful here because it shows patterns over days.

## Boot problems and "No OS found"

If the firmware cannot find anything bootable, you may see a message such as "No operating system found" or "No bootable device." Work from the simplest cause outward:

1. Remove USB drives, discs or SD cards that may be first in the boot order.
2. Check the boot order and that the system drive is detected in UEFI/BIOS setup.
3. Confirm the firmware mode matches how Windows was installed (UEFI with GPT, or legacy BIOS with MBR).
4. Check the drive itself: cables on a desktop, drive health, or a failed SSD.
5. Repair the boot configuration from the Windows Recovery Environment (WinRE) with **Startup Repair**, or from its command prompt with `bootrec` commands such as `bootrec /rebuildbcd`.

Other **boot issues**, such as a loop that never reaches the desktop, are handled from WinRE: Startup Repair, System Restore, uninstalling updates, or **Safe Mode**, which loads only essential drivers and services. If Windows boots in Safe Mode but not normally, a third-party driver or startup program is the likely culprit.

## Slow systems and low memory

**Degraded performance** usually traces to one of these:

| Symptom | Likely cause | Fix |
|---|---|---|
| Slow right after login | Too many startup apps | Disable startup items in Task Manager |
| Disk constantly at 100% | Failing HDD, heavy indexing or updates, malware | Check drive health, let updates finish, scan for malware |
| CPU pegged by one process | Runaway app or malware | End and update/remove the app; scan |
| General sluggishness on an old HDD | Fragmentation, nearly full drive | Free space, optimize the drive, consider an SSD |

A **low memory warning** means RAM plus the page file (virtual memory) is nearly exhausted. Find the process using memory in Task Manager; a single app that keeps growing over hours suggests a memory leak that needs an update or restart. Make sure the page file is not disabled or too small, and add RAM if the workload genuinely needs it.

## Crashing apps and services that will not start

When **applications crash**, check the Application log in Event Viewer for the faulting module, then try updating the app, running Repair or Reset in Settings, reinstalling, or checking compatibility settings for older software.

When a **service will not start**, open `services.msc` and look at:

- **Startup type**: Disabled services never start; Automatic or Automatic (Delayed Start) services start at boot.
- **Dependencies**: if a service it depends on is stopped, it cannot start either.
- **Log On account**: an expired or changed password on a service account stops the service.
- **Event Viewer**: the System log often names the exact error.

Services also have a **Recovery** tab that can restart the service automatically after a failure.

## Frequent shutdowns

Unexpected power-offs with no blue screen point to hardware: **overheating** (clogged heat sinks, failed fans), a failing **power supply**, or a loose power connection. Look for Kernel-Power events in the System log, which record that the system lost power without a clean shutdown. Also check that a power plan or a scheduled task is not shutting the machine down on purpose.

## USB controller resource warnings

A warning that a USB controller is out of resources appears when too many devices share one controller, especially high-bandwidth devices such as webcams, audio interfaces and docking stations. Each controller can manage only a limited number of devices and data endpoints. Fixes include moving devices to ports on a **different controller** (for example, front versus rear ports, or a different USB generation), removing unneeded devices, using a powered hub carefully, and updating chipset and USB drivers.

## Slow profile load

If logging in takes minutes, especially on a domain, suspect:

- A large **roaming profile** that must be copied across the network at each sign-in
- Slow or unreachable network shares, mapped drives or logon scripts
- A **corrupted user profile**, which may also cause a temporary profile to load

Trimming the profile, redirecting folders, fixing network paths, or rebuilding the profile (after backing up the user's data) usually solves it.

## Time drift

When the clock slowly gets out of step, things break in surprising ways: domain logons fail because Kerberos tolerates only a small time difference (five minutes by default), and websites show certificate errors. Check the time zone, make sure the **Windows Time** service is running, and resync with `w32tm /resync` or the Sync now button in Settings. If the clock resets every time the PC is unplugged, the **CMOS battery** on the motherboard is likely dead.

## Exam tips

- Repeated BSODs right after a driver install point to rolling back that driver, often from Safe Mode.
- Run SFC first for corrupted system files; DISM repairs the component store that SFC relies on.
- "No OS found" with a USB stick inserted is a boot-order issue, not a dead drive.
- Sudden power-offs without a blue screen are usually heat or power supply, not software.
- A clock that resets after power loss means a CMOS battery; a clock that drifts on a domain means time sync.
- USB resource warnings are fixed by spreading devices across controllers, not by replacing cables.
