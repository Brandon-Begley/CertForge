Linux runs a large share of servers, network appliances and developer workstations, and a support technician is often handed a terminal and asked to "just check something." Knowing a core set of commands and configuration files lets you move around, read logs, fix permissions and test the network with confidence.

## Moving around and managing files

| Command | Purpose | Example |
|---|---|---|
| `pwd` | Print the current (working) directory | `pwd` shows `/home/maria` |
| `ls` | List directory contents | `ls -l` (long format with permissions), `ls -a` (include hidden dot files) |
| `cp` | Copy files or folders | `cp report.txt /tmp/` ; `cp -r docs/ backup/` |
| `mv` | Move or rename | `mv old.txt new.txt` |
| `rm` | Remove files | `rm temp.log` ; `rm -r olddir` removes a folder and its contents, with no recycle bin |
| `grep` | Search for text inside files or output | `grep -i error /var/log/syslog` |
| `find` | Search for files by name, size, age and more | `find /home -name "*.pdf"` |

Linux file names are **case-sensitive**, paths use forward slashes, and the filesystem has a single root, `/`, rather than drive letters. The `~` character means the current user's home directory.

## Permissions and ownership

`ls -l` shows a permission string such as `-rwxr-x---`. After the first character (file type), there are three sets of three: **owner**, **group**, **others**, each with **r**ead, **w**rite and e**x**ecute.

- `chmod` changes permissions. In numeric form r=4, w=2, x=1, summed per set: `chmod 750 script.sh` gives the owner rwx (7), the group r-x (5) and others nothing (0). Symbolic form works too: `chmod u+x script.sh` adds execute for the owner.
- `chown` changes ownership: `chown maria:sales plan.txt` makes maria the owner and sales the group. Changing ownership normally requires root privileges.

## Root, su and sudo

The **root** account (user ID 0) can do anything, which is exactly why you should not use it for everyday work.

- `su` (substitute user) switches to another account, root by default, and requires **that account's** password. `su -` also loads the target user's environment.
- `sudo` runs a **single command** with elevated rights after asking for **your own** password, provided you are allowed in the sudoers configuration. Every use is logged.

Many distributions lock or discourage direct root login and expect administrators to use `sudo`.

## Information and monitoring

- `man ls` opens the manual page for a command (press `q` to quit).
- `cat file` prints a file's contents to the screen; it is also used to join files together.
- `top` shows a live, updating view of processes sorted by CPU use, plus load and memory.
- `ps` lists processes; `ps aux` shows all processes for all users.
- `df -h` reports free and used space **per mounted filesystem** in human-readable units.
- `du -sh folder` reports how much space a **directory** uses. Remember: df is for disks, du is for directories.

## Filesystems

- `mount` attaches a filesystem to a directory (the **mount point**), for example `mount /dev/sdb1 /mnt/usb`. Running `mount` alone lists what is mounted. `umount` detaches it.
- `fsck` checks and repairs a filesystem. Run it on an **unmounted** filesystem (or let the system run it at boot), because repairing a mounted, active filesystem can cause corruption.

## Package management

Linux software normally comes from signed **repositories** through a package manager that also resolves dependencies.

| Tool | Distribution family | Examples |
|---|---|---|
| `apt` | Debian, Ubuntu, Linux Mint | `sudo apt update` (refresh package lists), `sudo apt upgrade`, `sudo apt install htop`, `sudo apt remove htop` |
| `dnf` | Fedora, Red Hat Enterprise Linux, Rocky, AlmaLinux | `sudo dnf install htop`, `sudo dnf upgrade`, `sudo dnf remove htop` |

`dnf` replaced the older `yum` tool on Red Hat-family systems. Installing software requires root rights, so these commands are usually run with sudo.

## Network commands

| Command | Use |
|---|---|
| `ip` | View and change interfaces, addresses and routes: `ip addr` (or `ip a`) shows addresses, `ip route` shows the routing table. It replaces the older `ifconfig` |
| `ping` | Test reachability; on Linux it runs until you press Ctrl+C unless you add `-c 4` |
| `traceroute` | Show each router hop to a destination |
| `dig` | Query DNS servers directly: `dig example.com`, `dig example.com MX` |
| `curl` | Transfer data to or from a URL; handy for testing a web service: `curl -I https://intranet.local` shows only headers |

## Editing text

`nano` is a simple terminal text editor: `sudo nano /etc/hosts`, edit, then **Ctrl+O** to write (save) and **Ctrl+X** to exit. The shortcuts are listed at the bottom of the screen. More powerful editors such as vi or vim exist, but nano is the friendliest for quick configuration changes.

## Important configuration files

| File | What it holds |
|---|---|
| `/etc/passwd` | One line per user account: username, user ID, group ID, home directory and login shell. Readable by everyone; it no longer stores password hashes |
| `/etc/shadow` | Hashed passwords and password-aging settings; readable only by root |
| `/etc/hosts` | Static hostname-to-IP mappings checked before DNS on a typical setup |
| `/etc/fstab` | Filesystems to mount automatically at boot, with their mount points and options |
| `/etc/resolv.conf` | DNS servers (nameserver lines) and search domains the system uses; on many modern systems it is generated automatically |

## OS components

- **Bootloader**: the first software that runs from disk after firmware; it loads the kernel. GRUB is the most common Linux bootloader.
- **Kernel**: the core of the OS. It manages memory, processes, hardware drivers and system calls.
- **systemd**: on most current distributions, the first process started by the kernel (process ID 1). It starts and supervises services and manages logging. `systemctl status sshd`, `systemctl restart nginx` and `systemctl enable` are common commands.

## Exam tips

- `su` asks for the target account's password; `sudo` asks for your own and runs one command.
- `df` shows free space per filesystem; `du` shows how much a directory uses.
- `apt` belongs to Debian/Ubuntu; `dnf` to Fedora/Red Hat.
- Password hashes are in `/etc/shadow`, not `/etc/passwd`.
- `/etc/fstab` controls automatic mounts at boot; `/etc/resolv.conf` lists DNS servers.
- In `chmod 754`, owner = rwx, group = r-x, others = r--.
