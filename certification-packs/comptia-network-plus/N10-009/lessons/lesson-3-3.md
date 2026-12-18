Every network eventually faces a fire, flood, ransomware attack, or plain hardware failure. Disaster recovery (DR) planning decides in advance how much data you can afford to lose, how fast you must be back, and where you will run while the primary site is down.

## DR metrics

DR conversations revolve around four metrics. Two are business targets you set; two describe how reliable and repairable your equipment is.

| Metric | Stands for | Question it answers | Example |
|---|---|---|---|
| RPO | Recovery point objective | How much data loss, measured in time, is acceptable? | RPO of 4 hours means backups or replication must occur at least every 4 hours |
| RTO | Recovery time objective | How long can the service be down before it must be restored? | RTO of 2 hours means the service must be running within 2 hours of the outage |
| MTTR | Mean time to repair (or restore) | On average, how long does it take to fix a failure? | Average of 45 minutes to replace and configure a failed switch |
| MTBF | Mean time between failures | On average, how long does a repairable system run between failures? | A power supply rated at a very high MTBF fails rarely |

### Reading the metrics correctly

- **RPO looks backward** from the moment of disaster: "How far back is our last good copy?" It drives backup frequency and replication choices.
- **RTO looks forward**: "How long until we are running again?" It drives the choice of recovery site, automation, and staffing.
- **MTTR** should be lower than your RTO. If it routinely takes six hours to repair a device but your RTO is two hours, you need redundancy, not faster technicians.
- **MTBF** is a reliability statistic. Higher is better. It is an average across many units, so it does not predict when one specific device will fail.

A useful memory aid: RPO is about **P**oint in time of data; RTO is about **T**ime to get back online.

### Why the numbers matter

Shorter RPO and RTO cost more. An RPO near zero requires continuous replication; an RTO of minutes requires standby infrastructure that is already running. The business sets these targets per system based on the cost of downtime, so a payroll system and a public website may have very different values.

## DR sites

When the primary location is unusable, operations move to an alternate site. The three classic options trade cost against recovery speed.

| Site type | Readiness | Recovery speed | Relative cost |
|---|---|---|---|
| Cold site | Space, power, and connectivity only; little or no equipment, no current data | Slowest (days to weeks) | Lowest |
| Warm site | Some equipment and connectivity in place; data may be restored from backups and systems must be brought up to date | Moderate (hours to days) | Medium |
| Hot site | Fully equipped, running, and synchronized or nearly synchronized with production | Fastest (minutes to hours) | Highest |

Choosing a site type follows directly from RTO and RPO. A system with an RTO of 15 minutes cannot rely on a cold site. A low-priority archive system may be perfectly fine with one.

Cloud services are often used as DR sites because capacity can be kept minimal until a disaster and then scaled up. Whether that behaves like a warm or hot site depends on how much is kept running and replicated.

## High-availability approaches

High availability (HA) reduces downtime by removing single points of failure, so that a failure is absorbed rather than triggering a full disaster recovery.

### Active-active

All members of the cluster or pair handle traffic at the same time, sharing the load.

- Capacity from every node is used during normal operation.
- If one node fails, the others continue, but the survivors must have enough headroom to carry the full load.
- Typically more complex: session state and configuration must stay consistent across nodes.

### Active-passive

One node handles traffic while the other waits in standby, ready to take over.

- Simpler to design and reason about.
- Failover can take a short time while the standby detects the failure and assumes the role.
- The standby's capacity sits idle during normal operation.

| Approach | Normal operation | On failure | Trade-off |
|---|---|---|---|
| Active-active | All nodes carry traffic | Remaining nodes absorb load | Better use of hardware, more complexity |
| Active-passive | One node carries traffic | Standby takes over | Simpler, idle capacity |

First-hop redundancy protocols such as VRRP, HSRP, or GLBP, firewall pairs, and redundant power supplies are all common ways HA appears in networks.

## Testing the plan

A DR plan that has never been tested is a guess. Two common testing approaches:

### Tabletop exercises

Key staff gather and walk through a scenario verbally: "The data center lost power and the generator failed. What do we do first?" No systems are touched. Tabletops are cheap, low-risk, and excellent for finding gaps in communication, roles, and documentation.

### Validation tests

Validation tests actually exercise the recovery process: restoring backups to confirm they are usable, failing over to a standby system, or bringing up services at the DR site. These tests prove that RTO and RPO can really be met and often reveal technical problems such as expired credentials, missing dependencies, or backups that cannot be restored.

After any test, record what worked, what did not, and how long each step took, then update the plan.

### Backups in the DR picture

Backups support the RPO. A few practical rules:

- Keep at least one copy off-site or logically isolated so a single event cannot destroy everything.
- Test restores regularly; a backup you cannot restore is worthless.
- Back up network device configurations as well as server data, so replacement hardware can be configured quickly.

## Exam tips

- RPO is about acceptable data loss (time since last good copy); RTO is about acceptable downtime.
- MTBF is a reliability measure (higher is better); MTTR is a repair-speed measure (lower is better).
- Hot site is fastest and most expensive; cold site is slowest and cheapest; warm is in between.
- Active-active shares load across all nodes; active-passive keeps a standby idle until failover.
- Tabletop exercises are discussion-based; validation tests actually run recovery steps.
- A scenario that demands recovery in minutes points to a hot site or active-active HA.

## Check yourself

1. A company backs up its database every night at midnight. What is the worst-case data loss if the server fails at 11 p.m.?
**Answer:** About 23 hours of data, which means the effective RPO is roughly 24 hours.

2. Which DR site type provides space and power but no ready equipment?
**Answer:** A cold site.

3. In an active-passive firewall pair, what does the passive unit do during normal operation?
**Answer:** It stays in standby, monitoring the active unit, and takes over only if the active unit fails.

4. What does a tabletop exercise test that a restore test does not?
**Answer:** People, roles, decisions, and communication, through a discussion of the scenario without touching systems.
