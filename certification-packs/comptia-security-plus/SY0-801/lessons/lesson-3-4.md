Availability is one third of the CIA triad, and attacks such as ransomware are really availability attacks. Resilience is the ability to keep working through a failure; recovery is how quickly and completely you get back when you cannot.

## Recovery sites

| Site | What is ready | Time to operate | Cost |
|---|---|---|---|
| Hot | Hardware, software, network, and current or near-current data; can take over almost immediately | Minutes to hours | Highest |
| Warm | Power, network, and some hardware; data and systems must be restored or updated | Hours to days | Medium |
| Cold | Space, power, and basic connectivity only; equipment must be brought in and configured | Days to weeks | Lowest |

Choose the site from the business requirement, not the other way around: a system that can be down for a week does not need a hot site.

**Environmental and geographic considerations** matter too. A recovery site close to headquarters may be hit by the same flood, storm, earthquake, or power outage. Sites should be far enough apart to avoid shared disasters but close enough for staff to reach if needed, and the legal jurisdiction of the site affects where data may lawfully be stored. In the cloud, the same idea appears as spreading workloads across availability zones and regions.

## Platform diversity

Running everything on one vendor, one hardware model, or one hypervisor means one flaw or one bad update can take out everything at once. **Platform diversity** reduces that common-mode failure:

- **Vendor diversity**: for example, firewalls from two different vendors in layers, so a single vulnerability does not open both.
- **Hardware diversity**: different models or suppliers so one firmware bug or supply shortage does not affect every system.
- **Virtualization diversity**: not putting every critical workload on a single hypervisor platform or cluster.

The trade-off is complexity: more platforms mean more skills, patches, and configurations to manage.

## Redundancy strategies

| Technique | What it does |
|---|---|
| Load balancing | Spreads requests across multiple servers; if one fails, others keep serving |
| Clustering | Multiple servers act as one system; in active/passive a standby takes over, in active/active all nodes serve |
| Autoscaling | Automatically adds or removes instances as demand changes, common in cloud |
| High availability (HA) | A design goal of removing single points of failure so a service stays up, often expressed as a percentage of uptime |
| Multicloud | Using more than one cloud provider so a provider-wide outage or lock-in does not stop the business |

## Power

| Device | Purpose |
|---|---|
| Surge protector | Absorbs voltage spikes; does not keep equipment running during an outage |
| UPS (uninterruptible power supply) | Batteries that provide power instantly during an outage, long enough for a clean shutdown or for a generator to start |
| Generator | Provides power for long outages; takes time to start, which is why a UPS bridges the gap |
| Redundant power supply (RPS) | Two or more power supplies in one server, ideally fed from separate circuits, so one failed supply or circuit does not stop it |

## Storage and backups

Storage resilience starts with RAID, which keeps a server running when a disk fails. RAID is **not** a backup: deleting or encrypting a file on a RAID array changes every copy.

Backups need a plan for:

- **Scope**: what is backed up, from full system images to selected files and databases. Full backups copy everything; incremental backups copy changes since the last backup of any kind; differential backups copy changes since the last full backup.
- **Retention**: how long each backup is kept and how many versions exist, driven by business and legal requirements.
- **Immutability**: backups that cannot be changed or deleted for a set period, even by administrators. This is a key defense against ransomware that deliberately seeks out and destroys backups. Offline (air-gapped) copies give similar protection.
- **Restoration testing**: a backup is only proven when you restore it. Regular test restores catch corrupt media, missing data, and undocumented steps.

A widely used rule of thumb is 3-2-1: at least three copies, on two types of media, with one copy offsite.

## Testing resilience

| Test type | Description | Disruption |
|---|---|---|
| Tabletop exercise | Staff talk through a scenario around a table | None |
| Simulation | A realistic scenario is played out, possibly with technical actions, without a real outage | Low |
| Parallel processing | The recovery systems run alongside production using the same inputs, and results are compared | Low, but needs spare capacity |
| Failover | Production is deliberately switched to the backup system or site | Highest, but the most realistic |

## Continuity, recovery, and capacity

- **Business continuity (BC)** keeps essential business functions going during and after a disruption, including manual workarounds, people, and facilities.
- **Disaster recovery (DR)** is the IT subset: restoring systems and data after a major event.
- **Capacity planning** makes sure there are enough people, technology, and infrastructure to handle both normal growth and a crisis. A DR site that cannot handle the production load is not really a recovery site.

## Recovery metrics

| Metric | Question it answers |
|---|---|
| RTO (recovery time objective) | How long can this system be down before the impact is unacceptable? |
| RPO (recovery point objective) | How much data, measured in time, can we afford to lose? |
| MTTR (mean time to repair) | On average, how long does it take to fix a failure? |
| MTBF (mean time between failures) | On average, how long does a repairable system run between failures? |

RPO drives backup frequency: an RPO of one hour means you need a backup or replica at least hourly. RTO drives the recovery method and site type: a 15-minute RTO rules out restoring from tape at a cold site. A higher MTBF means more reliable equipment; a lower MTTR means faster repairs.

## Exam tips

- RPO is about data loss, RTO is about downtime. Read the question for "how much data" versus "how long".
- A UPS bridges the gap until a generator starts; a surge protector does nothing during a blackout.
- RAID and replication protect against hardware failure, not against deletion, corruption, or ransomware.
- Immutable or offline backups are the usual answer for ransomware resilience.
- Failover testing is the most realistic and the most disruptive; tabletop is the least.
- Hot site is fastest and most expensive; cold site is cheapest and slowest.
