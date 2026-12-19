Most Windows troubleshooting starts in a handful of built-in tools. Knowing which tool answers which question, and how to open it quickly by name, is what separates a fast fix from clicking around menus.

## Task Manager

Open it with **Ctrl+Shift+Esc** (or Ctrl+Alt+Del, then Task Manager). If it opens in a small view, choose More details. In Windows 11 the sections are in a menu on the left; in Windows 10 they are tabs across the top.

| Section | Use it to |
|---|---|
| Processes | See which apps and background processes use CPU, memory, disk, and network; end a frozen app |
| Performance | Watch live graphs for CPU, memory, disks, network, and GPU; see uptime and hardware details |
| Users | See who is signed in and what each session is using; sign a user out |
| Startup (Startup apps) | Enable or disable programs that launch at sign-in, with an estimated impact rating |
| Details | Per-process view with process IDs (PIDs), priority, and more columns |
| Services | Start, stop, or restart services, and jump to the full Services console |

Example: a laptop is slow right after sign-in. The Startup section shows six high-impact updaters and chat apps. Disabling the unneeded ones speeds up the next boot without uninstalling anything.

## Microsoft Management Console snap-ins

The Microsoft Management Console (MMC) is a framework that hosts administrative tools called snap-ins. Each has a `.msc` file you can run from the Start menu search or the Run box (Win+R). You can also run `mmc` and build a custom console with several snap-ins.

| Tool | Command | Use it to |
|---|---|---|
| Event Viewer | `eventvwr.msc` | Read logs. Key Windows logs are Application, Security, Setup, and System. Look for Error and Critical events around the time a problem occurred |
| Disk Management | `diskmgmt.msc` | Initialize disks, create, extend, shrink, and format partitions, change drive letters |
| Task Scheduler | `taskschd.msc` | Run programs or scripts on a schedule or in response to events, such as at startup or logon |
| Device Manager | `devmgmt.msc` | View hardware; update, roll back, disable, or uninstall drivers. A yellow warning icon means a device has a problem |
| Certificate Manager | `certmgr.msc` | View and manage the current user's certificates, such as trusted root authorities and personal certificates |
| Local Users and Groups | `lusrmgr.msc` | Create local accounts, reset passwords, manage group membership (not available on Home editions) |
| Performance Monitor | `perfmon.msc` | Graph and log detailed counters over time; data collector sets let you record performance for later analysis |
| Group Policy Editor | `gpedit.msc` | Configure local policies such as password rules or software restrictions (Pro and higher) |

Event Viewer and Performance Monitor answer "what happened and when"; Device Manager answers "is the hardware and driver healthy"; Disk Management answers "how is the storage laid out."

## Additional tools

| Tool | Command | Use it to |
|---|---|---|
| System Information | `msinfo32.exe` | Get a full inventory of hardware, firmware (BIOS mode and version), drivers, and software environment. Great for documenting a machine |
| Resource Monitor | `resmon.exe` | Drill deeper than Task Manager: see which process is using which file, network connection, or port, and what is waiting on disk |
| System Configuration | `msconfig.exe` | Set boot options such as Safe boot, choose a diagnostic or selective startup, and hide Microsoft services to isolate third-party ones |
| Disk Cleanup | `cleanmgr.exe` | Remove temporary files, emptied Recycle Bin contents, old update files, and previous Windows installations to free space |
| Disk Defragment / Optimize Drives | `dfrgui.exe` | Defragment hard disk drives; on SSDs Windows instead sends TRIM to help the drive manage free blocks |
| Registry Editor | `regedit.exe` | View and edit the registry, the database of Windows and application settings |

### A note on msconfig

In older Windows versions, msconfig had a Startup tab listing startup programs. Since Windows 8 that tab just points you to Task Manager. Use msconfig for **boot** settings and **services**; use Task Manager for **startup apps**. A common technique for hunting a troublesome background service is a clean boot: in msconfig, check "Hide all Microsoft services," disable the rest, restart, and re-enable services in groups until the problem returns.

### A note on the registry

The registry is organized into hives. The two you will meet most often are **HKEY_LOCAL_MACHINE (HKLM)**, which holds settings for the whole computer, and **HKEY_CURRENT_USER (HKCU)**, which holds settings for the signed-in user. Editing the registry takes effect immediately and there is no undo button, so export the key (File > Export) before making a change.

## Picking the right tool: quick scenarios

- A program crashes every afternoon. Open **Event Viewer**, filter the Application log for errors, and read the faulting module.
- A new USB barcode scanner does not work. Check **Device Manager** for an unknown device or warning icon, then install or roll back the driver.
- A second internal drive does not appear in File Explorer. Open **Disk Management**; the disk may need to be initialized, partitioned, and formatted, or it may just need a drive letter.
- A nightly script should run at 2:00 a.m. Use **Task Scheduler**.
- The C: drive is nearly full. Run **Disk Cleanup**, including system files.
- Users report the PC slows down mid-morning. Use **Performance Monitor** to record counters over several hours instead of watching Task Manager live.
- Something is holding a file open and blocking deletion. **Resource Monitor's** associated handles search can find the process.
- A technician needs the BIOS version and installed RAM for a ticket. **System Information** shows both on one page.

## Exam tips

- Memorize the command names: eventvwr.msc, diskmgmt.msc, taskschd.msc, devmgmt.msc, certmgr.msc, lusrmgr.msc, perfmon.msc, gpedit.msc, msinfo32, resmon, msconfig, cleanmgr, dfrgui, regedit.
- Startup apps are managed in Task Manager; msconfig handles boot options and services.
- Task Manager shows the present moment; Performance Monitor can log over time.
- lusrmgr.msc and gpedit.msc are not available on Home editions.
- Back up a registry key before editing it.
- Don't defragment SSDs; Optimize Drives sends TRIM instead.
