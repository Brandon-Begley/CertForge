No organization can eliminate every risk, and no budget can pay for every control. Risk management is the process that decides where security money and effort go, and it gives leadership a defensible record of what risks they knowingly chose to live with.

## The risk management cycle

Risk management is a loop, not a one-time project:

1. **Identify** assets and the risks to them.
2. **Assess and analyze** each risk's likelihood and impact.
3. **Treat** the risk by choosing a response.
4. **Record** everything in a risk register.
5. **Monitor and review** as threats, assets, and the business change.

## Risk identification

You cannot protect what you do not know you have. **Asset identification** builds an inventory of hardware, software, data, people, facilities, and services, along with how valuable or critical each is.

Each asset and each risk also needs **stakeholder ownership**. A risk owner is a person, usually a business leader rather than an IT technician, who is accountable for the risk and has authority to approve how it is treated. If nobody owns a risk, nobody funds the fix.

## Risk assessment and analysis

For every identified risk, the team works out:

- **Likelihood (probability)**: how likely the threat is to exploit the weakness in a given period.
- **Impact**: how bad the outcome would be, in money, downtime, safety, legal exposure, or reputation.
- **Current mitigations**: controls already in place that reduce likelihood or impact.
- **Owner**: who is accountable.

Results are **scored** (for example likelihood times impact on a 1 to 5 scale) and **categorized** (for example by type such as operational, financial, compliance, or technical, or by severity bands such as low, medium, high, critical). A heat map plotting likelihood against impact is a common way to show the results.

### Qualitative vs. quantitative

| | Qualitative | Quantitative |
|---|---|---|
| Expresses risk as | Ratings such as low/medium/high or 1 to 5 | Money and numeric frequencies |
| Strengths | Fast, works when data is scarce, easy for non-specialists | Supports cost/benefit decisions and budget justification |
| Weaknesses | Subjective; two assessors may disagree | Needs reliable data on value and frequency, which is often hard to get |

Many organizations use both: qualitative scoring for the whole register, then quantitative analysis for the largest risks.

### The quantitative formulas

- **Asset value (AV)**: what the asset is worth.
- **Exposure factor (EF)**: the percentage of the asset's value lost in one occurrence.
- **Single loss expectancy (SLE)** = AV × EF. The expected loss from one event.
- **Annualized rate of occurrence (ARO)**: how many times per year the event is expected. Once every four years is 0.25; three times a year is 3.
- **Annualized loss expectancy (ALE)** = SLE × ARO. The expected loss per year.

**Worked example**: a warehouse is worth $2,000,000. A flood would damage 25% of it, so EF = 0.25 and SLE = $500,000. Floods severe enough to cause that damage are expected about once every 20 years, so ARO = 0.05. ALE = $500,000 × 0.05 = $25,000 per year.

ALE helps judge controls. If flood barriers cost $10,000 per year and reduce ALE from $25,000 to $5,000, they save $20,000 in expected loss for $10,000 of spending, which is a good deal. If they cost $40,000 per year, they cost more than the risk they remove.

## Risk treatment

| Treatment | What it means | Example |
|---|---|---|
| Mitigate (reduce) | Apply controls to lower likelihood or impact | Patch a server, add MFA, install a firewall rule |
| Transfer (share) | Shift the financial impact to another party | Buy cyber insurance; contract a provider who takes on liability |
| Avoid | Stop the activity that creates the risk | Decide not to launch a feature that stores card numbers |
| Accept | Knowingly take the risk without further action | A low-impact risk where the fix costs more than the loss |

Two points worth remembering. Transferring risk moves the financial burden, but not the accountability: if a vendor loses your customers' data, your organization's reputation still suffers. And acceptance must be a documented decision by someone with authority, not simply ignoring the risk. Some organizations also grant time-limited exceptions or exemptions to a policy, which are a form of formally accepted risk.

## The risk register

A risk register is the central record of risks. A typical entry includes a description, the affected asset, owner, likelihood, impact, score, current controls, chosen treatment, action items with due dates, residual risk, and status.

The register supports **communication**: it shows leadership, auditors, and teams the same picture of risk. It also needs regular **reviews**, because a risk that was low last year may be high after a new threat emerges or a system changes.

## Business-level considerations

- **Business impact analysis (BIA)** identifies the organization's critical functions and what happens if each is disrupted. It produces recovery targets such as the recovery time objective (RTO, how fast a function must be restored) and recovery point objective (RPO, how much data loss, measured in time, is tolerable). The BIA feeds the continuity and recovery plans.
- **Risk appetite** is the amount and type of risk the organization is willing to pursue or hold to meet its goals. A startup may have an expansionary appetite; a hospital is usually conservative. Risk tolerance is a related term for the acceptable variation around that appetite for a specific risk.
- **Residual risk** is what remains after controls are applied. Inherent risk is the level before any controls. Residual risk should fall within the risk appetite; if not, more treatment is needed.
- **Stakeholder involvement and management oversight**: business units help judge impact, while senior management or the board sets appetite, approves treatment of major risks, and reviews reports.
- **Regulatory and legal factors**: laws and regulations can make certain risks unacceptable regardless of cost, and contractual or legal liability adds to impact.

## Exam tips

- SLE = AV × EF. ALE = SLE × ARO. An event every 10 years has an ARO of 0.1, not 10.
- Insurance is transference. Turning off the risky service is avoidance. Adding a control is mitigation.
- Residual risk is what is left after controls; inherent risk is before controls.
- Risk owners are business leaders accountable for the risk, not necessarily the people who implement controls.
- Qualitative uses ratings; quantitative uses dollar values and frequencies.
- A BIA identifies critical functions and recovery targets; it does not itself restore anything.
