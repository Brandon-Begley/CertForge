Most organizations depend on dozens or hundreds of outside providers: cloud platforms, payroll services, managed IT, software vendors, and contractors. Each one may hold your data or have access to your network, so a weakness at a supplier can become your breach. Third-party risk management controls that exposure from the first conversation with a vendor until the contract ends.

## Vendor selection

Selection usually starts with formal documents sent to potential suppliers:

| Document | Purpose | When it is used |
|---|---|---|
| Expression of interest (EOI) | Asks vendors to signal whether they want to take part, often with basic qualifications | Very early, to build a shortlist |
| Request for information (RFI) | Gathers general information about vendors' capabilities and approaches | When you are still learning what solutions exist |
| Request for proposal (RFP) | Asks vendors to propose a detailed solution, approach, and price for defined requirements | When needs are known but the solution may vary |
| Request for quote (RFQ) | Asks for pricing on a clearly specified product or service | When you know exactly what you want and are comparing cost |

A good way to remember the flow: interest, then information, then proposals, then quotes, getting more specific at each step. Not every purchase uses every document.

Security requirements belong in these documents from the start. It is far easier to require encryption, audit rights, and breach notification before a contract is signed than to negotiate them afterward.

### Due diligence

**Due diligence** is the investigation of a vendor before committing. It can include reviewing financial stability, security policies, past breaches, certifications or audit reports, insurance, subcontractors (fourth parties), data location, and references. Security questionnaires are a common tool.

### Conflict of interest

A **conflict of interest** exists when someone involved in choosing a vendor has a personal stake, such as a family member who owns the supplier, or when a vendor's other relationships could bias its work, such as an auditor who also sells the systems it audits. Conflicts should be disclosed, and the affected person removed from the decision.

## Agreement types

| Agreement | What it does |
|---|---|
| Master services agreement (MSA) | The umbrella contract that sets general terms for an ongoing relationship: liability, confidentiality, payment terms, dispute resolution. Individual projects are added under it. |
| Statement of work (SOW) | Describes a specific piece of work under the MSA: deliverables, timeline, milestones, and cost. Some organizations call this a work order. |
| Service-level agreement (SLA) | The contractual commitment to measurable service levels, such as 99.9% uptime or a four-hour response time, often with penalties or service credits if missed. |
| Service-level objective (SLO) | A specific target value for one metric, such as "95% of tickets acknowledged within 15 minutes." SLOs are the measurable goals that make up or support an SLA, and are often used internally. |
| Memorandum of understanding (MOU) | A statement of intent and shared expectations between parties. Generally not legally binding. |
| Memorandum of agreement (MOA) | More formal than an MOU, defining specific responsibilities each party agrees to. Whether it is legally enforceable depends on its wording and jurisdiction. |
| Non-disclosure agreement (NDA) | Requires parties to keep shared confidential information private. |

A related agreement you may see is the business partners agreement (BPA), which sets out how partners share profits, losses, and responsibilities.

## Vendor monitoring

Selection is not the end. Vendors change ownership, staff, and security posture over time.

- **Right to audit**: a contract clause letting you (or an auditor you choose) inspect the vendor's controls. Without it, you may have no way to verify claims.
- **Service-level monitoring**: tracking actual performance against the SLA and SLOs, and enforcing penalties when they are missed.
- **Vendor registry**: an inventory of all third parties, what services they provide, what data and access they have, their risk tier, contract dates, and owner. Shadow vendors that nobody recorded are a common blind spot.
- **Vendor assessment**: periodic reviews of the vendor's risk, scaled to the tier. A provider holding customer records might get a detailed annual review; a stationery supplier might get none.
- **Compliance attestation**: a formal statement or independent report that the vendor meets a standard, such as a SOC 2 report or an ISO/IEC 27001 certificate. Read the scope carefully; a certificate may cover only part of the vendor's operations.
- **Penetration testing**: testing the vendor's systems, or reviewing results of tests the vendor commissioned. Testing a vendor's systems requires their written permission.

### Rules of engagement

When any test or audit touches a third party, **rules of engagement** define what is allowed: scope (systems, IP ranges, locations), permitted techniques, testing windows, who to contact if something breaks, how sensitive findings are handled, and when testing must stop. Rules of engagement protect both sides and make the testing legal.

## Limitations and constraints

Third-party risk programs never have unlimited resources. Common constraints:

- **Staffing limitations and resource availability**: a small security team cannot assess hundreds of vendors deeply, so programs tier vendors by risk.
- **Environment**: the vendor's technical environment may be shared (multi-tenant cloud) and impossible for you to inspect directly.
- **Legal and regulatory factors**: laws may require certain contract terms, or restrict what data may go to a vendor.
- **Geography and jurisdiction**: data stored in another country is subject to that country's laws, and a vendor abroad may be hard to pursue legally.
- **Financial / return on investment (ROI)**: the cost of oversight must be justified by the risk reduced.
- **Vendor lock-in**: dependence on one provider's proprietary formats or services makes switching costly, which weakens your negotiating position if the vendor's security slips. Exit plans and data portability terms help.
- **Assurance mechanisms**: you often must rely on reports, attestations, and certifications rather than direct observation, and each has limits in scope and timing.

## Exam tips

- RFI gathers information; RFP asks for a proposed solution; RFQ asks for a price on a known specification.
- MSA sets the general terms; SOW defines a specific project under it.
- SLA is the contractual commitment; SLO is a specific measurable target.
- MOU is typically non-binding intent; NDA protects confidential information.
- Right to audit must be negotiated into the contract; you cannot assume it.
- Never test a vendor's systems without written authorization and agreed rules of engagement.
