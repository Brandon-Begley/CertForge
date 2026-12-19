The command line is often faster than the graphical tools, works over remote sessions, and is the only option when Windows will not fully start. Knowing a core set of commands and their most useful switches lets you diagnose networks, repair disks, and check policy in seconds.

## Getting help and running as administrator

Add `/?` to almost any command, such as `robocopy /?`, to see its syntax and switches. Many commands that change the system or read protected information (`sfc`, `chkdsk` with repair switches, `diskpart`, `netstat -b`) need an elevated prompt: right-click Command Prompt or Terminal and choose **Run as administrator**.

## Navigation

| Command | What it does | Example |
|---|---|---|
| `cd` | Change directory; `cd ..` goes up one level, `cd \` goes to the root of the drive | `cd C:\Users\Public` |
| `dir` | List files and folders; `/a` includes hidden and system files, `/s` includes subfolders | `dir /a` |

To switch drives, type the drive letter and a colon, such as `D:`.

## File management

| Command | What it does | Example |
|---|---|---|
| `md` (or `mkdir`) | Make a directory | `md Reports` |
| `rmdir` (or `rd`) | Remove a directory; `/s` removes everything inside it, `/q` skips the confirmation | `rmdir /s /q OldLogs` |
| `robocopy` | Robust file copy for large jobs; can resume, retry, copy subfolders (`/e`), and mirror a folder (`/mir`) | `robocopy C:\Data \\nas01\backup\Data /e` |

`/mir` makes the destination an exact copy, which means it also **deletes** files in the destination that no longer exist in the source. Double-check paths before using it.

## Disk management

| Command | What it does |
|---|---|
| `chkdsk` | Check a volume's filesystem. `/f` fixes errors; `/r` also locates bad sectors and recovers readable data (and implies `/f`). Checking the system drive with repair is scheduled for the next restart |
| `format` | Create a new filesystem on a volume, for example `format E: /fs:ntfs /q` for a quick NTFS format. All data on the volume is lost |
| `diskpart` | Interactive tool for disks, partitions, and volumes |

A typical diskpart session to prepare a new data disk:

```
diskpart
list disk
select disk 1
clean
convert gpt
create partition primary
format fs=ntfs quick label=Data
assign letter=E
exit
```

`clean` wipes the partition table of the selected disk, so always confirm the disk number with `list disk` first.

## Network commands

| Command | What it does | Useful switches |
|---|---|---|
| `ipconfig` | Show IP configuration | `/all` (MAC, DHCP and DNS servers, lease times), `/release` and `/renew` (DHCP), `/flushdns` (clear the local DNS cache) |
| `ping` | Test reachability with ICMP echo | `-t` keeps pinging until stopped, `-n 10` sends 10 requests |
| `tracert` | Show each router hop to a destination | `-d` skips name lookups for speed |
| `pathping` | Combines tracert and ping: finds the path, then measures loss at each hop over a period of time | |
| `netstat` | Show network connections and listening ports | `-a` all connections and listening ports, `-n` numeric addresses, `-b` the program behind each connection (admin) |
| `nslookup` | Query DNS to test name resolution | `nslookup intranet.example.com` |
| `net use` | Connect, list, or remove mapped network drives | `net use Z: \\files01\sales /persistent:yes` |

A logical flow for "I can't reach the internet": `ipconfig /all` to check for a valid address (a 169.254.x.x address means DHCP failed), `ping` the default gateway, `ping` a public IP address, then `nslookup` a hostname. If pinging an IP works but names fail, the problem is DNS.

### Reading the results

- **Request timed out** from `ping` means no reply came back. The host may be down, the path may be broken, or a firewall may simply be blocking ICMP, so a failed ping is a clue rather than proof.
- **Destination host unreachable** usually comes from your own PC or a router along the way that has no route to the target.
- Asterisks (`*`) in `tracert` output mean a hop did not answer in time. One quiet hop in the middle is often just a router that ignores these probes; if every hop after a certain point is silent, the problem is likely at or just beyond the last responding hop.
- In `netstat`, **LISTENING** means a local service is waiting for connections and **ESTABLISHED** means an active session.

## Informational commands

| Command | What it does |
|---|---|
| `hostname` | Print the computer's name |
| `whoami` | Show the signed-in account as domain\user; `/groups` lists group memberships |
| `winver` | Open a small window showing the Windows version and build |
| `net user` | List local accounts, show details for one account, or create one, such as `net user jsmith /add`; add `/domain` to query domain accounts |
| `[command] /?` | Show help for a command |

## OS management

| Command | What it does |
|---|---|
| `gpupdate` | Refresh Group Policy now instead of waiting for the next background refresh; `/force` reapplies all settings, not just changed ones |
| `gpresult` | Show which policies applied to the computer and user; `/r` gives a summary report |
| `sfc` | System File Checker; `sfc /scannow` scans protected system files and replaces corrupted ones from a cached copy |

If `sfc` reports that it cannot repair some files, the related tool `DISM /Online /Cleanup-Image /RestoreHealth` can repair the Windows component store, after which you run `sfc /scannow` again.

## Scenarios

- A user's new drive mapping does not appear after an administrator changed a policy. Run `gpupdate /force`, then `gpresult /r` to confirm the policy applied.
- Windows shows odd errors after a failed update. Run `sfc /scannow` from an elevated prompt.
- A technician needs to copy 300 GB of project files to a NAS, and the network sometimes drops. Use `robocopy`, which retries and can resume.
- Malware is suspected of talking to an outside server. `netstat -anb` shows each connection, its state, and the executable behind it.

## Exam tips

- `ipconfig /flushdns` clears the client's DNS cache; `/release` and `/renew` only matter for DHCP addresses.
- `tracert` shows the path once; `pathping` also measures packet loss per hop over time.
- `chkdsk /r` finds bad sectors; `chkdsk /f` fixes filesystem errors only.
- `gpupdate` applies policy; `gpresult` reports on policy.
- `sfc /scannow` needs an administrator prompt.
- `rmdir` will not remove a folder that still contains files unless you add `/s`.
