Networks rarely fail because someone forgot how a protocol works; they fail because nobody knew what was installed, who changed it, or what "normal" looked like. Organizational processes and procedures turn a pile of equipment into something a team can support, audit, and hand over to the next person.

## Documentation: the network's memory

Good documentation lets someone who has never seen your network find a device, understand how traffic flows, and fix a problem at 2 a.m. without guessing.

### Physical vs. logical diagrams

| Diagram type | What it shows | Typical contents |
|---|---|---|
| Physical diagram | Where things actually are and how they are cabled | Rooms, racks, patch panels, cable runs, port numbers |
| Logical diagram | How traffic and addressing work | Subnets, VLANs, routing, IP ranges, security zones |
| Rack diagram | A front (and often rear) elevation of a rack | Device position by rack unit (U), power strips, cable managers |
| Cable map | Which cable connects which endpoints | Cable IDs, patch panel port to switch port, wall jack labels |

A useful habit is to think in layers when drawing:

- **Layer 1 view** focuses on physical media: fiber vs. copper runs, patch panels, and which port lands where.
- **Layer 2 view** shows switches, VLANs, trunks, and spanning tree roots.
- **Layer 3 view** shows routers, subnets, gateways, and routing boundaries.

Mixing everything into one giant drawing usually makes it unreadable. Separate views that reference each other are easier to keep current.

### Asset inventory

An asset inventory is a list of everything the organization owns and supports. For each item, track at least:

- **Hardware**: make, model, serial number, location, owner.
- **Software**: what is installed and which version.
- **Licensing**: how many seats or features are licensed and when the licenses renew.
- **Warranty and support**: contract numbers, coverage level, and expiry dates.

Inventory answers questions like "How many switches are still on the old firmware?" or "Which access points lose vendor support next year?"

### IP address management (IPAM)

IPAM is the practice (and usually a tool) for tracking which subnets exist, which addresses are assigned, reserved, or free, and how they relate to DHCP scopes and DNS records. Without it, teams fall back on spreadsheets that drift out of date and cause duplicate address conflicts.

### Service-level agreement (SLA)

An SLA is a formal commitment between a service provider and its customer. It defines measurable targets such as uptime percentage, response time for support tickets, and time to restore service, plus what happens if the provider misses them (often service credits). When you evaluate an ISP or cloud provider, the SLA tells you what you can actually hold them to.

### Wireless survey and heat map

A wireless site survey measures signal strength, interference, and coverage in the real building. The results are often shown as a **heat map**: a floor plan colored by signal strength. Surveys are done before deployment (to plan AP placement) and after changes (to validate coverage).

## Life-cycle management

Every device and software product moves through a life cycle: procurement, deployment, operation, maintenance, and retirement. Two vendor milestones matter a lot:

| Term | Meaning | Practical impact |
|---|---|---|
| End-of-life (EOL) | The vendor stops selling or actively developing the product | Plan replacements; no new features |
| End-of-support (EOS) | The vendor stops providing patches, fixes, and technical support | Running it becomes a security and operational risk |

Vendors use these terms slightly differently, so always read the vendor's own announcement for exact dates.

### Software management

Keeping software current is part of the life cycle:

- **Patches and bug fixes** close vulnerabilities and correct defects.
- **Operating system updates** for servers and network appliances.
- **Firmware** updates for switches, routers, APs, and other hardware.

Updates should be tested, scheduled in a maintenance window, and have a rollback plan. Firmware upgrades in particular can fail in ways that leave a device unbootable, so keep the previous image and a console path available.

### Decommissioning

Retiring equipment is a process, not just unplugging it:

1. Confirm nothing still depends on the device (check diagrams, monitoring, and traffic).
2. Back up its configuration for records.
3. Wipe or destroy storage that could hold configuration, keys, or data.
4. Update inventory, IPAM, DNS, and diagrams.
5. Dispose of or recycle hardware according to policy.

## Change management

Change management controls how modifications reach the production network. The goal is to reduce surprise outages and keep a record of who changed what, and why.

A typical change request process:

1. **Submit a request** describing the change, the reason, affected systems, and the risk.
2. **Review and approve** by the appropriate people (often a change advisory board for significant changes).
3. **Schedule** the work in an agreed maintenance window.
4. **Implement** following the documented plan, with a rollback plan ready.
5. **Validate** that the change worked and nothing else broke.
6. **Document and close** the request, updating diagrams and configuration records.

Service requests and change tickets are usually **tracked** in a ticketing system so that there is a searchable history. When an outage happens, one of the first questions is "What changed recently?" and the change log answers it.

## Configuration management

Configuration management keeps device settings known, consistent, and recoverable.

| Term | What it is |
|---|---|
| Production configuration | The configuration currently running on the device |
| Backup configuration | A saved copy used to restore a device after failure or a bad change |
| Baseline / golden configuration | An approved standard configuration that devices of a given type should match |

Tools can compare each device's running configuration against the golden configuration and flag drift, such as a port someone enabled without approval. Backups should be automated and stored off the device, ideally with version history so you can see exactly what changed between two dates.

On many network devices the running configuration lives in memory and the startup configuration is stored separately. If you change the running configuration but do not save it, the change disappears after a reboot. This is a common cause of "it worked yesterday" problems.

## Exam tips

- Physical diagrams show where things are and how they are cabled; logical diagrams show addressing, VLANs, and traffic flow.
- EOS is the milestone that ends patches and support, which makes it the bigger security concern.
- A golden (baseline) configuration is the approved standard; comparing devices against it detects configuration drift.
- Change management always includes approval, a scheduled window, a rollback plan, and documentation afterward.
- An SLA defines measurable commitments such as uptime and response times.
- A heat map is the visual output of a wireless survey.

## Check yourself

1. Which type of diagram would you consult to find which patch panel port connects to switch port 24?
**Answer:** A physical diagram or cable map, because it documents actual cabling and port connections.

2. What is the main operational risk of running a device past its end-of-support date?
**Answer:** It no longer receives security patches or vendor support, so new vulnerabilities stay unfixed.

3. Why should every change request include a rollback plan?
**Answer:** So the team can quickly return to a known-good state if the change causes problems.

4. What is the purpose of comparing a running configuration to a golden configuration?
**Answer:** To detect unauthorized or accidental drift from the approved standard.
