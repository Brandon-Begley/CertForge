Policies and controls on paper mean little until someone checks that they work. Audits and assessments provide that evidence, for leadership, regulators, customers, and the security team itself, and they turn vague concerns into specific findings that can be fixed.

## Audit vs. assessment

The terms overlap, but there is a useful distinction. An **audit** is a formal, evidence-based evaluation against defined criteria, usually performed by someone independent, resulting in an opinion or formal findings. An **assessment** is broader and often less formal: it measures posture, finds gaps, and recommends improvements. A penetration test is an assessment; a SOC 2 examination is an audit.

## Scoping

- **Audit charter**: a document, typically approved by the board or its audit committee, that establishes the internal audit function's purpose, authority, independence, access to records and people, and reporting lines. Without a charter, auditors may be refused access.
- **Scope**: for each engagement, which systems, processes, locations, time periods, and criteria are included. A vague scope leads to disputes and missed areas.
- **Frequency**: how often each area is audited, usually based on risk and regulatory requirements. High-risk systems may be reviewed annually or continuously; low-risk ones less often.

## Data gathering

| Technique | How it works | Strength or weakness |
|---|---|---|
| Sampling | Testing a selection of items (for example 25 of 2,000 access requests) instead of all of them | Efficient; conclusions depend on a sample that represents the population |
| Questionnaires / surveys | Structured written questions sent to staff or vendors | Scales well; answers are self-reported and may be optimistic |
| Interviews | Conversations with process owners and staff | Reveals how work is really done; must be corroborated with evidence |
| Assertion | A claim by management that a control exists and operates effectively | The auditor's job is to test the assertion, not simply accept it |

### Reference sources

Assessors use threat models and frameworks to structure what they look for.

- **MITRE ATT&CK**: a publicly available knowledge base of real-world adversary tactics (the goals, such as initial access or persistence) and techniques (how those goals are achieved). Teams map their detections against it to find coverage gaps.
- **Cyber Kill Chain**: a model developed by Lockheed Martin that describes an intrusion as a sequence of stages: reconnaissance, weaponization, delivery, exploitation, installation, command and control, and actions on objectives. Breaking any link can stop the attack.
- **Diamond Model of Intrusion Analysis**: describes each intrusion event using four connected elements: adversary, capability, infrastructure, and victim. Analysts pivot from one element to find others, such as using known infrastructure to find more victims.

## Engagement types

- **Gap analysis**: compares the current state against a target, such as a framework or regulation, and lists what is missing. Often the first step before pursuing a certification.
- **Internal engagements** are run by or for the organization itself:
  - *Compliance* reviews check adherence to laws, regulations, and internal policies.
  - The *audit committee*, a board committee, oversees the audit function, receives findings, and ensures management acts on them.
  - *Self-assessments* are performed by a team on its own controls, for example a control owner completing a checklist. Cheap and frequent, but less independent.
- **External engagements** are performed by outside parties:
  - *Examinations* are formal engagements in which an independent firm tests evidence and reports an opinion, such as a SOC 2 report.
  - *Assessments* by external consultants evaluate posture and recommend improvements.
  - *Regulatory* audits are performed by or for a regulator to check compliance with rules that apply to the industry.
  - *Independent third-party audits* give customers and partners assurance from someone without a stake in the outcome, such as an ISO/IEC 27001 certification audit.
- **Benchmarking**: comparing your controls, metrics, or maturity against peers, industry norms, or published baselines.

## Penetration testing

A penetration test simulates a real attack, with permission, to show what an attacker could actually achieve.

| Type | Tester's starting knowledge | Older name |
|---|---|---|
| Known environment | Full details: network diagrams, source code, credentials | White box |
| Partially known environment | Some information, such as a user account or IP ranges | Gray box |
| Unknown environment | Little or nothing beyond the target's name | Black box |

Other variations:

- **Physical**: testing locks, badges, tailgating, and on-site access controls.
- **Offensive**: attacking the environment, the role of a red team.
- **Defensive**: detecting and responding to the attack, the role of a blue team.
- **Integrated**: offensive and defensive teams work together and share results in real time, often called purple teaming, so detections improve during the exercise.

### Reconnaissance

- **Passive reconnaissance** gathers information without directly interacting with the target's systems: public websites, DNS records from third-party sources, job postings, social media, and breach data. The target is unlikely to notice.
- **Active reconnaissance** interacts with the target directly, such as port scanning, banner grabbing, or vulnerability scanning. It yields more accurate detail but can be detected and logged.

All penetration testing requires written authorization and rules of engagement that define scope, timing, methods, and contacts.

## Frameworks and standards

Audits measure against defined criteria, typically drawn from:

- **Industry-based standards**: apply to a sector or activity, such as PCI DSS for organizations that handle payment card data.
- **International standards**: apply across countries, such as ISO/IEC 27001 for information security management systems.
- **Region-specific standards**: apply in a particular country or region, often tied to local law, such as frameworks from a national standards body or requirements set by a regional regulator.

## Functional and behavioral testing

- **Functional testing** checks that a control does what it is designed to do. For example, does the account actually lock after the configured number of failed logins, and does the backup actually restore?
- **Behavioral testing** examines how people (or systems) act in realistic conditions, rather than whether a setting is configured. Phishing simulations, tailgating attempts, and observing whether staff follow procedures are examples.

A control can pass a configuration review yet fail in practice, which is why both kinds of testing matter.

## Exam tips

- Known = white box, partially known = gray box, unknown = black box.
- Passive recon does not touch the target's systems; active recon does, and can be detected.
- Red = offensive, blue = defensive, purple = integrated.
- The Kill Chain is a sequence of stages; the Diamond Model has four elements; ATT&CK is a matrix of tactics and techniques.
- An assertion is management's claim; auditors gather evidence to test it.
- A gap analysis shows the distance between where you are and where a framework says you should be.
