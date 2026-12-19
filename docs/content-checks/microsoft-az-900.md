# AZ-900 check report (checked 2026-12-19, against skills measured as of July 20, 2026)

## Scope checked
- c1: 36 questions, 60 flashcards, 2 drills, 6 lessons (1-1, 1-2, 1-3, 2-1, 2-2, 2-3)
- c2: 30 questions, 50 flashcards, 2 drills, 5 lessons (2-4, 3-1, 3-2, 3-3, 3-4)
- Every answer key, distractor, matching pair, and ordering was reviewed. Both items.json files re-parse as valid JSON. No ids were changed. (The JSON files were rewritten with 2-space indentation by the fix script, so they are formatted differently but hold the same content apart from the edits below.)

## Changes

### 1. The TCO Calculator is retired (most important)
Microsoft Learn's AZ-900 unit "Explore the pricing calculator" now says the Total Cost of Ownership (TCO) calculator has been retired. The old TCO page redirects to a FinOps blog that recommends the Azure Migrate business case. The July 2026 outline names only the pricing calculator.
Sources: https://learn.microsoft.com/en-us/training/modules/describe-cost-management-azure/3-compare-pricing-total-cost-of-ownership-calculators ; https://techcommunity.microsoft.com/blog/finopsblog/understanding-the-total-cost-of-ownership/4419195/

| File | Id | What was wrong | What changed |
|---|---|---|---|
| c1/items.json | q-1.2-04 | One of the keyed answers was the TCO Calculator | Rewrote the stem to cover estimating before deployment and tracking spend after it. Choice b is now Microsoft Cost Management (cost analysis and budgets). Key stays b+e. Explanation updated. |
| c1/items.json | fc-1.2-07 | "Pricing Calculator vs TCO Calculator" | Now "Pricing Calculator vs Microsoft Cost Management" |
| c2/items.json | q-3.1-01 | Distractor a was the retired TCO calculator | Replaced it with Azure Service Health (still wrong). Explanation updated. Key unchanged (c). |
| c2/items.json | q-3.1-06 | Matching pair p1 to t3 used the TCO calculator | p1 is now "Email the finance team at 80 percent of a set monthly amount" and t3 is now "Budgets in Microsoft Cost Management". The pairs are unchanged. |
| c2/items.json | fc-3.1-04 | "Pricing calculator vs TCO calculator" | Now "Pricing calculator vs cost analysis", with a note that TCO is retired. The tag changed from tco to pricing-calculator. |
| c2/items.json | drill-az900-governance-tool-picker | The item "compare on-premises costs with Azure" had the answer TCO calculator | The item is now "break down last month's actual spending by resource group", with the answer Cost analysis. It is distinct from the Budgets item. |
| c1/lessons/lesson-1-2.md | - | Listed the TCO Calculator as a current tool (bullet and exam tip) | Replaced with the Azure Migrate business case and a note that TCO is retired. The exam tip was updated. |
| c2/lessons/lesson-3-1.md | - | A TCO paragraph and an exam tip | Rewrote both to say TCO is retired, the outline names only the pricing calculator, and the Azure Migrate business case covers on-premises comparison |

### 2. The Cost Management AWS connector is retired
- c2/lessons/lesson-3-1.md said "Cost Management can also bring in AWS cost data." That connector was retired on March 31, 2025. The line now says this.
- Sources: https://learn.microsoft.com/en-us/lifecycle/end-of-support/end-of-support-2025 ; https://azure.microsoft.com/en-us/blog/microsoft-cost-management-updates-march-2025/

### 3. Data Migration Assistant is retired, and Azure Migrate has been renamed
- c1/lessons/lesson-2-3.md listed Data Migration Assistant as a current Azure Migrate tool. DMA was retired on July 16, 2025. The bullet now covers SQL Server database assessment and Azure Database Migration Service, with a note about the retirement.
- I added a note that current Learn documentation brands Azure Migrate as "Azure Catalyst (formerly Azure Migrate)". The exam outline still says Azure Migrate, so the lesson keeps that name.
- Sources: https://learn.microsoft.com/en-us/sql/dma/dma-overview ; https://learn.microsoft.com/en-us/azure/migrate/migrate-services-overview

### 4. Region pairs wording
- c1/lessons/lesson-2-1.md had an unsupported claim that region pairs are "mostly active-passive by default". It also said only "some" newer regions are unpaired. I replaced this with what Learn says: pairing alone does not give resilience or automatic failover, many newer regions have no pair, and you can design across any regions. The Brazil South exception was already correct (its pair is South Central US, and the pairing is asymmetric).
- Source: https://learn.microsoft.com/en-us/azure/reliability/regions-paired

### 5. Drill ambiguity
- In c1/items.json drill-az900-storage-choice, the Cool tier prompt said "rarely read". That is Microsoft's wording for the Cold tier, so the prompt also fit Cold. It now says "read only occasionally".
- Source: https://learn.microsoft.com/en-us/azure/storage/blobs/access-tiers-overview

## FLAGS verified (no change needed)
- Default account access tier: content says it must be an online tier and Archive is per-blob only. Correct: the default can be Hot, Cool, or Cold, and Archive is not allowed. Minimum retention 30/90/180 days is correct. Source: access-tiers-overview (above).
- Management groups: 10,000 per directory, and depth of six excluding the root and subscription levels. Correct. https://learn.microsoft.com/en-us/azure/governance/management-groups/overview
- Availability sets: up to 3 fault domains and up to 20 update domains, with 5 as the default. Correct. https://learn.microsoft.com/en-us/azure/virtual-machines/availability-set-overview
- 50 tags per resource, resource group, or subscription. Tags are not inherited. Correct. https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/tag-resources
- Entra External ID replaces Azure AD B2C for new customers. Correct: B2C has been unavailable to new customers since May 1, 2025. https://learn.microsoft.com/en-us/azure/active-directory-b2c/overview
- Cost Management alert types (budget, credit, department spending quota) match the AZ-900 Learn unit. https://learn.microsoft.com/en-us/training/modules/describe-cost-management-azure/6-describe-azure-tool
- Defense-in-depth order (physical, identity and access, perimeter, network, compute, application, data). Matches Microsoft Learn's seven layers.
- Azure Arc VM management targets (VMware vSphere, SCVMM, Azure Local) and Purview Unified Catalog / Data Map naming: consistent with current naming. No change.
- Data Box wording ("tens of terabytes and more") is general and safe. The 300 TB scenario in q-2.3-05 correctly points to the Data Box family.

## Left uncertain / notes for maintainers
- The Azure Migrate to Azure Catalyst rename is recent. If a future AZ-900 outline adopts the new name, update lesson 2-3, fc-2.3-10, and q-2.3-05's distractors to match.
- Learn's AZ-900 module for cost optimization lists Reservations, savings plans, and Spot. The content already covers all three, plus Azure Hybrid Benefit.
- I found no other incorrect answer keys. All remaining questions, matchings, orderings, flashcards, and drills were checked and left as written.
