Drives fail, laptops get stolen, users delete the wrong folder, and ransomware encrypts everything it can reach. A backup you can actually restore is the difference between an annoying afternoon and a lost business, so a technician needs to know how backup types differ, how to rotate and store copies, and how to prove a backup works.

## Backup types

Backup software decides what to copy by comparing files to the last backup. On Windows the traditional signal is the **archive bit**, a file attribute that is set when a file is created or changed; some backup types clear it after copying. Modern tools may use timestamps or change journals instead, but the logic is the same.

| Type | What it copies | Clears "changed" flag? | Backup speed and size | To restore you need |
|---|---|---|---|---|
| Full | Everything selected | Yes | Slowest, largest | Just the latest full |
| Incremental | Changes since the last backup of any type | Yes | Fastest, smallest | Last full plus every incremental since, in order |
| Differential | Changes since the last full backup | No | Grows each day until the next full | Last full plus the most recent differential |
| Synthetic full | Nothing new from the source; builds a new full by combining the last full with later incrementals on the backup system | n/a | Light on the source machine and network | Just the synthetic full |

### Incremental versus differential, with numbers

Suppose a full backup runs Sunday, and 2 GB of data changes each weekday.

- **Incremental**: Monday through Friday each copy about 2 GB. If the disk dies Friday afternoon after that day's backup, you restore Sunday's full, then Monday, Tuesday, Wednesday, Thursday, and Friday in order. Lose one of those and everything after it is incomplete.
- **Differential**: Monday copies 2 GB, Tuesday about 4 GB, Wednesday about 6 GB, and so on, because each one includes everything since Sunday. Friday's restore needs only Sunday's full and Friday's differential.

Incremental wins on backup time and storage. Differential wins on restore simplicity and speed. That is the trade-off exam scenarios like to test.

### Synthetic full

A synthetic full is useful when the source is a busy server or a laptop on a slow link. Instead of reading every file again, the backup server merges the previous full with the incrementals it already has to produce a new, complete full. Restores then start from that single recent full, while the client only ever sends small incrementals.

## Recovery options

When restoring, you choose where the data goes:

- **In-place (overwrite)**: restore to the original location, replacing what is there. Fast and simple when the current data is corrupt or encrypted, but it destroys whatever is currently in that location, including any newer changes.
- **Alternative location**: restore to a different folder, drive, or machine. Safer when you are not sure which version the user needs, when you want to compare files, or when the original hardware is gone. The user or technician then copies the needed files into place.

Example: a user overwrote a spreadsheet this morning and wants yesterday's version. Restoring to an alternative folder lets them keep today's work and pull back only what they need.

## Backup testing

A backup that has never been restored is unproven. Testing means actually restoring files, or a whole system, and confirming the data opens and is complete.

- Test on a schedule (the **frequency** should reflect how critical the data is and how often the backup configuration changes), and after any change to the backup system.
- Test different scenarios: a single file, a folder, a full machine or virtual machine.
- Record the result and how long the restore took. Restore time matters when the business is waiting.
- Watch backup job reports daily for failures or warnings; a job that has quietly failed for weeks is a common surprise.

## Rotation schemes and storage

### Onsite versus offsite

| Location | Strengths | Weaknesses |
|---|---|---|
| Onsite (same building) | Fast restores, easy access | Lost along with the original in a fire, flood, or theft; may be reachable by ransomware on the same network |
| Offsite (another site, a vault, or cloud) | Survives a site disaster | Slower to restore, depends on transport or bandwidth |

Many organizations use both: a local copy for quick everyday restores and an offsite copy for disasters.

### Grandfather-father-son (GFS)

GFS is a rotation scheme that keeps several generations of backups without keeping every single one:

- **Son**: daily backups, reused on a short cycle (for example, each weekday's media is reused the next week).
- **Father**: weekly backups, often the last full of each week, kept for a month or so.
- **Grandfather**: monthly backups, kept longer, possibly a year or more, and often stored offsite.

The exact retention periods are set by the organization and any legal requirements. The point is that you can go back a few days in fine detail, a few weeks at weekly granularity, and months at monthly granularity.

### The 3-2-1 rule

A widely used guideline:

- **3** copies of the data (the original plus two backups)
- **2** different types of storage media or systems
- **1** copy offsite

Some variations add a requirement that one copy be offline or immutable, which protects against ransomware that tries to encrypt or delete backups it can reach.

## Exam tips

- Incremental: fastest backups, slowest and most fragile restores (full plus every incremental). Differential: bigger backups each day, faster restores (full plus the latest differential).
- Differential does not clear the archive bit; full and incremental do.
- A synthetic full is assembled on the backup side from existing backups, reducing load on the source.
- Restore to an alternative location when you need to compare or keep the current data; overwrite in place when the current data is clearly bad.
- 3-2-1 means three copies, two media types, one offsite. GFS means daily, weekly, and monthly generations.
- Untested backups do not count. Scenarios that mention "we have never restored" are pointing at backup testing.
