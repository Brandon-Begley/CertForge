Good documentation is what turns a help desk from a group of people fixing things into a team that fixes things once. Tickets, asset records, and knowledge articles let the next technician pick up where you left off, prove what was done, and spot patterns before they become outages.

## Ticketing systems

A ticketing system (also called a help desk or service desk tool) records every request and problem from the moment it is reported until it is closed. A useful ticket captures:

| Field | What to record | Why it matters |
|---|---|---|
| User information | Name, department, contact method, location | So anyone can reach the person and confirm the fix |
| Device information | Asset tag, hostname, model, OS version | Ties the issue to a specific machine and its history |
| Description of the issue | What happens, when it started, error text, what changed | Lets the next tech reproduce the problem without re-interviewing |
| Category | Hardware, software, network, account, printer, and so on | Routes the ticket to the right queue and enables reporting |
| Severity | How badly the business is affected | Drives response time and who gets involved |
| Escalation level | Which tier currently owns it | Shows accountability and history of hand-offs |

### Severity and priority

Severity describes impact: one user cannot print a draft versus the whole sales floor cannot take orders. Many organizations combine impact (how many people or how critical a system) with urgency (how soon it hurts) to calculate a priority. The exact scale (P1 to P4, critical/high/medium/low) varies by organization, so learn your own matrix.

### Escalation levels

Most support teams are tiered:

- **Tier 1** handles common, well-documented issues such as password resets and basic connectivity, often working from scripts and knowledge articles.
- **Tier 2** takes problems that need deeper skills or administrative rights, such as reimaging, application configuration, or group policy problems.
- **Tier 3** is usually engineers or specialists who own the underlying systems and can change designs or work with the vendor.

Escalate when an issue is beyond your access or skill, when it affects many users, or when it is about to breach a service target. Escalating is not failure; sitting on a ticket you cannot solve is.

### Clear, concise written communication

Write every ticket as if a stranger will read it at 2 a.m. Three parts deserve particular care:

1. **Issue description**: the symptom in the user's terms plus the facts you verified. "Outlook shows 'Disconnected' on PC SALES-114 since this morning; webmail works" beats "email broken."
2. **Progress notes**: timestamped entries of what you tried and the result, including things that did not work. These save the next person from repeating your steps.
3. **Issue resolution**: the root cause if known, the exact fix, and how you confirmed it with the user. A vague "fixed" makes the ticket useless for future searches and reporting.

Avoid slang, blame, and opinions about the user. Tickets can be read by managers, auditors, and sometimes the users themselves.

## Asset management

Asset management tracks what the organization owns, where it is, who has it, and what it cost.

- **Inventory lists** record hardware and software items with serial numbers, models, locations, and status (in use, in stock, in repair, retired).
- **Asset tags and IDs** are unique labels, often barcodes or QR codes, fixed to each device so it can be scanned and matched to its record.
- **Assigned users** link a device to the person responsible for it, which matters for offboarding, audits, and lost-device reports.
- **Warranty and licensing** information tells you whether a failed laptop can go back to the manufacturer and whether you are allowed to install another copy of a program.
- A **configuration management database (CMDB)** goes further than an inventory. It stores configuration items (servers, applications, network devices, services) and the relationships between them, so you can see that a database server supports the payroll application before you reboot it.

### Procurement life cycle

Assets move through a predictable life:

1. Identify the need and get approval or budget.
2. Purchase from an approved vendor.
3. Receive, tag, and record the asset.
4. Deploy and configure it for a user.
5. Maintain, patch, and repair it, tracking warranty status.
6. Retire it: wipe or destroy data, update the records, and dispose of or recycle the hardware properly.

Records that stop at step 4 lead to ghost assets, expired warranties nobody noticed, and data leaving the building on a forgotten drive.

## Types of documents

| Document | Purpose | Example |
|---|---|---|
| Incident report | A formal record of an unusual or harmful event: what happened, when, who was involved, impact, and actions taken | A workstation infected with malware, a server room water leak, an injury while moving equipment |
| Standard operating procedure (SOP) | Step-by-step instructions so a routine task is done the same way every time | Installing a custom software package with the required switches, license key handling, and post-install checks |
| New user / onboarding checklist | Everything a new hire needs on day one | Account creation, group membership, email, laptop, phone, badge, required training |
| User offboarding checklist | Everything that must be removed or recovered when someone leaves | Disable accounts, revoke remote access and MFA tokens, collect devices and badge, transfer file ownership |
| Service-level agreement (SLA) | A documented commitment about service levels, such as response and resolution times or uptime | "Priority 1 tickets get a response within 15 minutes" |
| Knowledge base article | A searchable answer to a known problem or how-to | "Mapping the shared finance drive on a new laptop" |

### Internal and external SLAs

An **internal** SLA is between IT and the rest of the organization, for example the help desk promising other departments a response time. An **external or third-party** SLA is a contract with a vendor or provider, such as an internet service provider guaranteeing uptime or a hardware vendor promising next-business-day parts. External SLAs often carry penalties or service credits when missed; internal ones are usually enforced through management reporting.

### Knowledge base articles

A knowledge base (KB) can be internal (for technicians, possibly containing admin steps and system names) or external (for end users or customers, written in plain language with no sensitive details). Good articles state the symptom, the cause, the steps, and the date and version they apply to. When you solve something new, write or update the article so the next ticket is shorter.

### Why checklists matter

Onboarding and offboarding are repeated constantly and are easy to get wrong under time pressure. Offboarding is especially security-sensitive: an account left enabled after an employee departs is an open door. A checklist with sign-offs from HR, IT, and the manager closes those gaps and creates an audit trail.

## Exam tips

- Severity is about business impact; the escalation level is about which support tier currently owns the ticket. Do not mix them up.
- A CMDB tracks configuration items and their relationships; a simple inventory list just tracks what exists and where.
- Document the resolution and how it was verified before closing a ticket. "Fixed" alone is not acceptable documentation.
- Offboarding scenarios usually want the account disabled promptly and access revoked, not deleted immediately, so data and audit history are preserved.
- An SOP is for repeatable tasks; an incident report is for a specific event that already happened.
- Internal SLAs are between IT and the business; external SLAs are contracts with vendors or providers.
