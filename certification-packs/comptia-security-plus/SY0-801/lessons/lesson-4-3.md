New vulnerabilities are published every day, and no team can fix all of them at once. Vulnerability management is the continuous cycle of finding weaknesses, deciding which matter most, fixing them, proving they are fixed, and reporting on it.

## The cycle

1. **Identify** vulnerabilities through scanning and other methods.
2. **Prioritize** them by severity and real-world risk.
3. **Remediate** (or mitigate, or formally accept).
4. **Verify** that the fix worked.
5. **Report** to the right audiences, then repeat.

## Identification methods

### Vulnerability scanning

Scanners probe systems for missing patches, weak configurations, and known flaws.

| Choice | Option A | Option B |
|---|---|---|
| Credentials | **Credentialed** scan logs in and sees installed software and settings; more accurate, fewer false positives | **Non-credentialed** scan sees what an outsider sees; useful for the external view |
| Behavior | **Non-intrusive** checks look without trying to exploit | **Intrusive** checks attempt actions that could disrupt a system |
| Placement | **Internal** scan from inside the network | **External** scan from the internet, showing exposed services |
| Method | **Agent-based** software on each host reports continuously, even off-network | **Agentless** network scans from a central scanner |

Scan results contain **false positives** (reported issues that do not exist) and can miss real issues, which are **false negatives**. False negatives are more dangerous because nobody looks for a problem the scanner said was absent.

### IP address management (IPAM)

IPAM tracks which IP addresses and subnets are in use and what is assigned to them. For vulnerability management it helps define scan scope and reveals unknown devices: an address in use that no inventory explains is something to investigate.

### Cloud security posture management (CSPM)

CSPM tools continuously check cloud accounts against best practices and policies, flagging misconfigurations such as publicly readable storage buckets, overly broad identity permissions, disabled logging, or unencrypted resources. In the cloud, misconfiguration is often a bigger risk than unpatched software.

### Source code review

Flaws can be found before software ships, through manual peer review or automated static analysis. Fixing a flaw in code is far cheaper than fixing it in production.

Other common sources include threat intelligence feeds, vendor advisories, penetration tests, and bug bounty reports.

## Prioritization

### Severity assessment

- **CVE** (Common Vulnerabilities and Exposures) gives each publicly known vulnerability a unique identifier, such as CVE-2024-12345.
- **CVSS** (Common Vulnerability Scoring System) rates severity on a 0 to 10 scale. In CVSS v3.x the qualitative bands are None 0.0, Low 0.1 to 3.9, Medium 4.0 to 6.9, High 7.0 to 8.9, and Critical 9.0 to 10.0.

A CVSS base score describes the vulnerability in general, not your environment. Adjust priority for:

- **Exposure**: internet-facing systems before isolated ones.
- **Asset criticality**: systems that hold sensitive data or run key processes.
- **Exploitability**: is the flaw being actively exploited in the wild? Lists of known-exploited vulnerabilities, such as the one maintained by CISA, are a strong signal.
- **Compensating controls** already in place.

A medium-scored flaw on a public payment server that is being actively exploited can outrank a critical flaw on an isolated lab machine.

### Penetration test report review

A pentest report shows how vulnerabilities could actually be chained and exploited. Review it for findings that were successfully exploited, attack paths that reached sensitive systems, and root causes (such as weak credential practices) that affect many systems. Exploited findings usually move to the top of the list.

## Remediation

| Response | Example |
|---|---|
| Patching | Apply the vendor update |
| Configuration change | Disable a vulnerable service or weak protocol |
| Compensating control | Restrict access with a firewall rule or segmentation when a patch is not possible |
| Segmentation / isolation | Move a legacy device that cannot be patched into its own restricted network |
| Exception / risk acceptance | Formally document and approve the risk for a defined period, with an owner and a review date |
| Insurance | Transfer part of the financial impact; does not fix the flaw |

Patching should follow change management: test first, schedule a window, and have a rollback plan.

## Verification

After remediation, confirm the fix:

- **Rescan** the affected systems to make sure the finding is gone.
- Check that the patch actually installed and the system was restarted if required.
- For pentest findings, retest the exploit path.
- Audit that compensating controls are in place and working.

A ticket closed without verification is only an assumption.

Verification also catches regressions. A later system image, a restored backup, or a rebuilt virtual machine template can quietly reintroduce a vulnerability that was fixed months earlier. Regularly scheduled scans, rather than one-off checks, show whether fixes stay fixed, and tracking how long findings stay open by severity shows whether the process is keeping up.

## Reporting

**Internal reporting** gives technical teams lists of what to fix, and gives management trends: open critical findings, mean time to remediate, and exceptions nearing expiry.

**External** channels let outsiders report flaws to you:

- A **responsible disclosure policy** (sometimes called a vulnerability disclosure policy) tells researchers how to report a flaw, what is in scope, and that good-faith reporting will not be treated as an attack. The researcher and the organization usually agree on a timeline before details are made public.
- A **bug bounty program** goes further by paying researchers for valid, in-scope findings.

Organizations may also need to report certain vulnerabilities or breaches to regulators, customers, or partners.

## Exam tips

- Credentialed scans are more accurate and find more than non-credentialed scans.
- False negatives (missed real issues) are worse than false positives.
- CVE identifies; CVSS scores. A CVSS base score does not account for your environment.
- If a system cannot be patched, isolate it or add compensating controls, and document the exception.
- Always rescan after remediation to verify.
- CSPM is the answer for finding cloud misconfigurations; IPAM helps reveal unknown hosts on the network.
