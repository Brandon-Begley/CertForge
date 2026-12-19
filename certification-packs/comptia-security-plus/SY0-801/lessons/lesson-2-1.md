Security teams never have enough time to fix everything, so they need a way to understand which threats are real for their organization and which weaknesses matter most. This objective is about that reasoning: how threats are described and tracked, and how vulnerabilities are identified, scored, and ranked.

## Threats, vulnerabilities, and risk

- A **threat** is anything that could cause harm: an attacker, malware, a flood, a careless employee.
- A **vulnerability** is a weakness that a threat could exploit: unpatched software, a weak password policy, an open storage bucket.
- **Risk** combines the two with consequences. A common way to express it is **likelihood** (how probable it is that a threat exploits a vulnerability) multiplied by **impact** (how bad the outcome would be).

A critical flaw in a server that is powered off and unreachable has low likelihood. A moderate flaw in an internet-facing login page used by every customer may be high likelihood and high impact.

### Likelihood

Things that raise likelihood include: the system is exposed to the internet, exploit code is publicly available, attackers are already using the flaw, the vulnerable feature is enabled, and no compensating controls are in place.

### Impact

Impact considers the value and sensitivity of the asset, how many users or processes depend on it, legal and regulatory consequences, financial loss, and reputational harm. Impact is usually described in terms of the CIA triad: what happens to confidentiality, integrity, and availability if the weakness is exploited.

## Threat intelligence

Threat intelligence is information about adversaries, their tools, and their behavior, processed so that defenders can act on it.

### Intelligence sources

| Source | Description |
|---|---|
| **Open-source intelligence (OSINT)** | Publicly available information: vendor advisories, security blogs, social media, public reports, code repositories |
| **Commercial / proprietary** | Paid services that curate and enrich indicators and adversary profiles |
| **Government** | National agencies publish advisories and alerts; in the US, CISA maintains the Known Exploited Vulnerabilities (KEV) catalog |
| **Information sharing communities** | Industry groups such as ISACs (Information Sharing and Analysis Centers) where peers in the same sector exchange intelligence |
| **Internal** | Your own logs, incident records, and detections, often the most relevant source of all |
| **Dark web monitoring** | Watching criminal forums and marketplaces for leaked credentials or mentions of the organization |

### Threat feeds

A **threat feed** is a continuously updated stream of indicators such as malicious IP addresses, domains, URLs, and file hashes. Feeds are commonly loaded into firewalls, SIEMs, and endpoint tools to block or flag known-bad activity automatically. Structured formats help: **STIX** describes threat information in a standard way and **TAXII** is a protocol for exchanging it. Feeds go stale quickly and can contain false positives, so their quality and relevance matter more than their size.

### The intelligence life cycle

Intelligence is produced in a repeating cycle:

1. **Requirements (direction):** decide what questions need answering, such as "Which groups target hospitals like ours?"
2. **Collection:** gather data from the relevant sources.
3. **Processing:** normalize, de-duplicate, and translate raw data into a usable form.
4. **Analysis:** interpret the data and draw conclusions.
5. **Dissemination:** deliver the results to the people or tools that need them, in a suitable format.
6. **Feedback:** consumers say what was useful, which refines the next round of requirements.

## Vulnerabilities

### Common vulnerability types

Vulnerabilities come in many forms. Broad groups include:

- **Software flaws:** injection weaknesses, memory errors such as buffer overflows, broken authentication, insecure deserialization.
- **Misconfigurations:** default credentials, unnecessary services, overly permissive access, public cloud storage.
- **Missing patches** and **end-of-life** products that no longer receive fixes.
- **Weak cryptography:** outdated protocols or algorithms, poor key management.
- **Process and human weaknesses:** no MFA, poor offboarding, susceptibility to social engineering.
- **Zero-day vulnerabilities:** flaws unknown to the vendor or without a fix yet.

### CVE

**Common Vulnerabilities and Exposures (CVE)** is a public catalog that gives each disclosed vulnerability a unique identifier in the form `CVE-YEAR-NUMBER`, for example `CVE-2021-44228`. The program has long been operated by MITRE under US government sponsorship, and many vendors and researchers act as CVE Numbering Authorities that assign IDs. A CVE ID lets scanners, advisories, and patch notes all refer to the same issue unambiguously. The US National Vulnerability Database (NVD) enriches CVE entries with details such as scores.

### CVSS scoring

The **Common Vulnerability Scoring System (CVSS)**, maintained by FIRST, rates the severity of a vulnerability from 0.0 to 10.0.

| Score | Qualitative rating |
|---|---|
| 0.0 | None |
| 0.1 to 3.9 | Low |
| 4.0 to 6.9 | Medium |
| 7.0 to 8.9 | High |
| 9.0 to 10.0 | Critical |

The **base score** reflects characteristics of the flaw itself, such as attack vector (network, adjacent, local, physical), attack complexity, privileges required, user interaction, and the effect on confidentiality, integrity, and availability. Other metric groups let you adjust for current exploit activity and for your own environment. Version 3.1 calls these temporal and environmental metrics; version 4.0, released in 2023, renames and reorganizes them (threat, environmental, and supplemental). Whatever the version, the base score alone describes severity, not your actual risk.

### Prioritization

A sensible prioritization combines several inputs instead of sorting by CVSS alone:

- **Severity** (CVSS base score).
- **Exploitation status:** is it on a known-exploited list or being used in the wild? Scores such as EPSS estimate the probability of exploitation.
- **Exposure:** internet-facing systems before internal ones.
- **Asset criticality:** systems holding sensitive data or supporting key business functions first.
- **Compensating controls** already in place.
- **Regulatory or contractual deadlines.**

Example: a CVSS 9.8 flaw in a lab server with no network access may wait behind a CVSS 7.5 flaw on the public VPN gateway that attackers are actively exploiting.

## Exam tips

- Risk is about likelihood and impact together; a high severity score does not automatically mean high risk.
- CVE identifies a vulnerability; CVSS rates its severity. They are different things.
- CVSS 7.0 to 8.9 is High and 9.0 to 10.0 is Critical.
- OSINT is public information; ISACs are sector-specific sharing groups; threat feeds are machine-readable indicator streams.
- The intelligence life cycle ends with feedback, which drives new requirements.
- Prioritize actively exploited, internet-facing, business-critical vulnerabilities first.
