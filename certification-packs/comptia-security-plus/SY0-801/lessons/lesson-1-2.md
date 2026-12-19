Many outages and security gaps are self-inflicted: a firewall rule added in a hurry, a patch that breaks authentication, a server rebuilt without its hardening settings. Change management gives every change an owner, a review, a test, and a way back, so that security is considered before production is touched rather than after something breaks.

## Why change management is a security process

Uncontrolled change causes three security problems:

1. **New exposure.** An unreviewed port opening or a debugging account left enabled becomes an attack path.
2. **Lost visibility.** If the documentation no longer matches reality, defenders cannot tell normal from malicious.
3. **Availability incidents.** A failed change can take down a service just as effectively as an attack.

A formal process also creates a record. When an alert fires at 2 a.m., the team can check whether an approved change explains it before treating it as an incident.

## The business side of a change

| Element | What it means in practice |
|---|---|
| **Request and ownership** | Every change has a named **owner** who is accountable for planning it, carrying it out, and confirming the result |
| **Stakeholders** | Anyone affected: application owners, the help desk, customers, compliance staff. They need to know what is changing and when |
| **Impact analysis** | What could break, which systems and users are affected, what the security effect is, and what the risk of *not* making the change is |
| **Test results** | Evidence that the change worked in a test or staging environment that resembles production |
| **Change advisory board (CAB)** | A group that reviews significant changes and approves, rejects, or asks for more information |
| **Backout plan** | Step-by-step instructions to return to the previous known-good state if the change fails |
| **Maintenance window** | An agreed time slot, usually low-usage hours, when changes may be made and brief disruption is acceptable |
| **Standard operating procedures (SOPs)** | Written, repeatable steps for routine work so it is done the same safe way each time |

### The approval process

A typical flow looks like this:

1. The owner submits a change request describing what, why, when, and how.
2. Impact and risk are assessed, including security impact.
3. The change is tested and results are attached.
4. The CAB (or a delegated approver for low-risk changes) reviews and approves.
5. The change is scheduled in a maintenance window and stakeholders are notified.
6. The change is implemented; if it fails, the backout plan is executed.
7. The result is verified and documentation is updated, then the request is closed.

Many organizations define **standard changes**, pre-approved low-risk changes that follow an SOP, and **emergency changes**, which can be made quickly to fix an active problem but are still documented and reviewed afterward.

### Backout versus fail forward

A **backout** (rollback) reverses the change and restores the previous state. Sometimes rolling back is impossible or riskier than pushing on, for example after a database schema migration that new data has already been written to. **Failing forward** means fixing the problem by applying a further correction rather than reverting. Plans should say in advance which approach applies and who decides.

## Technical implications

Changes rarely touch just one thing. Before approving, think about:

- **Allow lists and deny lists.** A new application version may have a different file hash or publisher certificate, so an application allow list must be updated or the software will be blocked. A firewall or proxy change may need a new allow entry, and a careless entry can open more than intended.
- **Restricted activities.** The change request should limit the work to its approved scope. An engineer approved to patch a web server should not also reconfigure the database during the window.
- **Downtime.** Some changes require services to be unavailable. Plan for it, announce it, and keep it inside the window.
- **Service and application restarts.** Many patches and configuration changes only take effect after a service or application restarts, which can drop user sessions or interrupt dependent systems.
- **Legacy applications.** Older software may not tolerate new protocol versions, ciphers, or OS updates. Disabling an old TLS version, for instance, can break a legacy client that nobody remembered.
- **Dependencies.** Systems depend on each other. Restarting a directory server affects every application that authenticates against it; changing a certificate may affect load balancers, APIs, and mobile apps that pin it.

## Documentation

When the change is finished, the paperwork must catch up:

- **Diagrams.** Network, data flow, and architecture diagrams must reflect new subnets, firewall paths, and servers. Incident responders rely on them.
- **Policies and procedures.** If the change alters how something is done (a new remote access method, a new backup tool), update the related policy, SOPs, and runbooks.

Out-of-date documentation is a quiet risk: the next change will be planned against a picture that is no longer true.

## Version control

**Version control** tracks every revision of a file, who made it, and why, and lets you compare or restore earlier versions. It is standard for source code and increasingly used for configuration files, infrastructure-as-code templates, scripts, and even policies. Benefits for security:

- A clear history of what changed, supporting audits and investigations.
- Easy rollback to a known-good configuration.
- Review before merge, so a second person can catch a risky change.

## A scenario

A team wants to enable a new web application firewall rule set on the customer portal. Impact analysis shows the portal also serves a partner API. Testing in staging reveals the new rules block one partner's older client. The CAB approves the change with a condition: add a scoped exception for that partner, schedule it for Sunday's maintenance window, notify the partner, and keep the previous rule set ready as the backout. After the change, the diagram of the portal's traffic path and the WAF runbook are updated.

## Exam tips

- The **owner** is accountable for a specific change; **stakeholders** are those affected by it; the **CAB** approves.
- A backout plan is about returning to the previous state; failing forward means correcting forward when reverting is not practical.
- Watch for hidden **dependencies** and **legacy** systems in scenarios; they are often the reason a change needs more testing.
- Application allow lists frequently need updating after software updates, or legitimate software gets blocked.
- A change is not complete until **diagrams and documentation** are updated.
- Version control provides history, accountability, and rollback for code and configuration.
