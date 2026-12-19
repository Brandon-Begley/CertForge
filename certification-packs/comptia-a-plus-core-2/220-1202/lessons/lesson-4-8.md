A script turns a task you would do by hand twenty times into one command you run once. You do not need to be a programmer for A+, but you should recognize common script types, know what scripts are used for, and understand how a careless script can cause damage.

## What a script is

A **script** is a plain-text file of instructions run by an **interpreter** rather than compiled into a standalone program first. The file extension usually tells the operating system (or you) which interpreter should run it.

## Script file types

| Extension | Language | Where it runs | Notes |
|---|---|---|---|
| .bat | Windows batch | Windows Command Prompt (cmd.exe) | Oldest and simplest Windows scripting; runs cmd commands in sequence. .cmd files are similar |
| .ps1 | PowerShell | Windows PowerShell and PowerShell 7 (which also runs on Linux and macOS) | Object-based and powerful; the standard for modern Windows administration |
| .vbs | VBScript | Windows Script Host (wscript/cscript) | Legacy Windows automation; Microsoft has deprecated VBScript, so expect it to disappear over time |
| .sh | Shell script (often Bash) | Linux, macOS, and other Unix-like shells | Usually starts with a "shebang" line such as `#!/bin/bash`; needs execute permission (`chmod +x`) to run directly |
| .js | JavaScript | Web browsers, Node.js, and Windows Script Host | The language of web pages, also used for server and desktop automation |
| .py | Python | Python interpreter on any major OS | Popular general-purpose language with a huge library ecosystem; the interpreter must be installed |

PowerShell has a safety feature worth knowing: the **execution policy** controls whether scripts may run and whether they must be signed. On Windows client editions the default prevents running .ps1 files until an administrator changes the policy (for example, to RemoteSigned). This is a guard against accidental execution, not a strong security boundary.

## Building blocks you will see

Whatever the language, most scripts use the same ideas:

- **Variables** store values, such as a computer name or a file path.
- **Conditions** (`if ... then ... else`) make decisions: if the backup folder exists, copy the files; otherwise create it.
- **Loops** repeat actions: for every computer in a list, restart it.
- **Comments** explain the script to humans. Batch uses `REM` or `::`, PowerShell, Bash, and Python use `#`, and JavaScript uses `//`.
- **Environment variables** supply system values, such as the current user's profile path.

A tiny example of each style doing the same job, mapping a network drive:

```
REM Batch
net use Z: \\fileserver\shared /persistent:yes
```

```
# PowerShell
New-PSDrive -Name Z -PSProvider FileSystem -Root \\fileserver\shared -Persist
```

## Use cases for scripting

| Use case | Example |
|---|---|
| Basic automation | Cleaning out temp folders every night |
| Restarting machines | Rebooting a list of lab PCs after hours (`Restart-Computer` in PowerShell, `shutdown /r` in cmd) |
| Remapping network drives | A logon script that maps department shares for every user |
| Installing applications | Silent installs of a standard software set on new PCs (for example, with `winget install` or an installer's silent switch) |
| Automated backups | Copying a folder to a server on a schedule, often with `robocopy` on Windows or `rsync` on Linux |
| Gathering information | Collecting serial numbers, disk space, or installed software from every machine into a report |
| Initiating updates | Triggering OS or application updates outside business hours |

Scripts pair naturally with **schedulers** such as Windows Task Scheduler or cron on Linux, so the work happens automatically at a set time or event.

## Risks and considerations

Scripts run with the permissions of whoever runs them, and they do exactly what they say, very quickly, on every machine they touch. That speed is the benefit and the danger.

### Unintentionally introducing malware

Downloading a "handy fix" script from a forum and running it as administrator is the same as installing unknown software. Malicious or compromised scripts are a common attack vector.
- Only run scripts from trusted sources, and read them before running.
- Prefer signed scripts where supported.
- Store approved scripts in a controlled location, ideally with version control.

### Inadvertently changing system settings

A typo in a path or a missing condition can delete the wrong folder, change the wrong registry key, or apply a setting to every computer instead of one test group.
- Test in a lab or on a single non-critical machine first.
- Run with the least privilege the task needs.
- Back up or snapshot before running scripts that make changes.
- Include logging so you can see what the script actually did.

### Crashes from mishandled resources

Poorly written scripts can consume resources until something fails:
- An **infinite loop** that never meets its exit condition keeps a CPU core busy.
- A script that keeps opening files, browser tabs, or connections without closing them can exhaust memory or handles (a **memory leak**), eventually crashing the browser or the whole system.
- Launching too many jobs at once against a server can overload it.

Build in exit conditions, close what you open, and watch resource usage when testing.

## Exam tips

- Match extensions to environments: .bat for cmd, .ps1 for PowerShell, .sh for Linux/macOS shells, .vbs for legacy Windows Script Host, .py for Python, .js for JavaScript.
- A .sh script on Linux usually needs execute permission before it can run directly.
- If a PowerShell script will not run on a fresh Windows PC, think execution policy.
- Remapping drives, restarting machines, installing apps, backups, gathering info, and updates are all classic scripting use cases.
- The main risks are malware from untrusted scripts, accidental system changes, and crashes from loops or leaks. Testing first and least privilege are the usual mitigations.
