Moving to the cloud changes how you pay for IT. Instead of buying hardware up front (capital expenditure), you pay for what you use as an operating expense. That flexibility is useful, but it also means costs can rise quietly if no one is watching. This lesson covers what drives Azure costs, how to estimate them before you deploy, how to track and control them afterward with Microsoft Cost Management, and how tags help you see who is spending what.

## Factors that affect cost

| Factor | How it affects your bill |
|---|---|
| **Resource type** | Each service has its own billing meters. A storage account is billed differently from a VM, and settings such as tier, size, and redundancy level change the price. |
| **Consumption** | Most services are pay-as-you-go: more usage, more cost. Committing to usage in advance can lower the rate (see below). |
| **Maintenance** | Leftover resources keep costing money. Deleting a VM may leave its disks, public IP address, or network interface behind, each still billed. |
| **Geography (region)** | The same service can cost different amounts in different regions because of local power, labor, and tax costs. |
| **Network traffic** | Data coming into Azure (ingress) is generally free. Data leaving Azure (egress) and traffic between regions or availability zones is usually charged, often by billing zone. |
| **Subscription type** | Some subscriptions, such as free trials or credits, include allowances that change what you pay. |
| **Azure Marketplace** | Third-party solutions bought through the Marketplace may include the vendor's software charges on top of the Azure infrastructure cost. |

### Ways to lower cost

- **Azure reservations (reserved instances)**: commit to a specific resource type and region for one or three years in exchange for a significant discount over pay-as-you-go.
- **Azure savings plan for compute**: commit to a fixed hourly spend on compute for one or three years; the discount applies flexibly across VM sizes and regions.
- **Azure Hybrid Benefit**: reuse existing Windows Server and SQL Server licenses with Software Assurance (or qualifying subscriptions) so you do not pay for those licenses again in Azure.
- **Spot virtual machines**: use spare Azure capacity at a deep discount for workloads that can tolerate being evicted.
- **Right-sizing and shutting down**: pick the smallest size that meets the need, and stop or deallocate dev/test VMs outside working hours.

## Estimating costs: the pricing calculator

The **Azure pricing calculator** is a free web tool for estimating the cost of resources you plan to deploy. You do not need an Azure account to use it. You add products to an estimate and configure:

- Region
- Tier or SKU (for example, VM size or storage performance tier)
- Billing option (pay-as-you-go, one-year or three-year reservation, savings plan)
- Licensing (for example, whether Azure Hybrid Benefit applies)
- Support plan and program or offer
- Dev/test pricing, where available

The result is an estimate only. Real bills depend on actual usage, and prices shown are list prices that can differ from your agreement.

The pricing calculator answers "what will these Azure resources cost?" Older study material also describes a separate **total cost of ownership (TCO) calculator** for comparing on-premises costs with Azure. Microsoft has retired that standalone tool, and the current AZ-900 skills outline names only the pricing calculator. For an on-premises versus Azure comparison during a migration, Microsoft now points to the business case feature in Azure Migrate. If a question asks about estimating the cost of Azure resources before deployment, think pricing calculator.

## Microsoft Cost Management

**Microsoft Cost Management** (often still called Azure Cost Management, and part of the Cost Management + Billing area of the portal) helps you understand, monitor, and control spending after resources are deployed. Main capabilities:

- **Cost analysis**: interactive charts that break down actual and forecast costs by subscription, resource group, service, region, tag, and time period.
- **Budgets**: set a spending amount for a scope (such as a subscription or resource group) over a period. Budgets do not stop spending by themselves, but they trigger alerts and can launch automation through action groups, for example to shut down VMs.
- **Alerts**: three types appear in Cost Management.
  - *Budget alerts* fire when spending reaches a threshold you set (for example 80% of the budget).
  - *Credit alerts* warn when Azure prepaid credits are being consumed.
  - *Department spending quota alerts* apply to Enterprise Agreement departments reaching a quota.
- **Recommendations**: cost suggestions surfaced from Azure Advisor, such as resizing underused VMs or buying reservations.
- **Exports**: schedule cost data to be written to a storage account for reporting in other tools such as Power BI.

Cost Management focuses on Microsoft Cloud costs. Its former connector for AWS cost data was retired on March 31, 2025.

A typical workflow looks like this:

```
1. Estimate with the pricing calculator before deployment
2. Deploy and tag resources (costCenter, environment, owner)
3. Create a budget on the subscription with alerts at 50%, 80%, 100%
4. Review cost analysis weekly, grouped by the costCenter tag
5. Act on Advisor cost recommendations
```

## Tags

A **tag** is a name-value pair you attach to a resource, resource group, or subscription, such as `environment = production` or `costCenter = 4471`. Tags are metadata; they do not change how a resource works. Azure allows up to 50 tags per resource at the time of writing.

Why tags matter:

| Purpose | Example |
|---|---|
| **Cost management and chargeback** | Group cost analysis by `department` to bill each team for its usage. |
| **Resource management** | Find every resource belonging to `project = website-redesign`. |
| **Operations** | Mark resources by criticality (`sla = high`) to prioritize during incidents. |
| **Security and compliance** | Label data sensitivity (`confidentiality = restricted`). |
| **Automation** | A script shuts down every VM tagged `autoshutdown = true` at 7 p.m. |

Important behaviors:

- Tags are **not automatically inherited**. A tag on a resource group does not appear on the resources inside it unless you use Azure Policy (for example, a built-in policy that inherits a tag from the resource group) or apply it yourself.
- **Azure Policy** can require tags (deny resources created without a `costCenter` tag) or add them automatically.
- Not every resource type supports tags, and some cost records may not carry tags, so plan for a small amount of untagged spend.

Tags can be added in the portal, Azure CLI, PowerShell, or ARM/Bicep templates. For example, with the Azure CLI:

```bash
az group update --name rg-web --tags environment=production costCenter=4471
```

## Exam tips

- Ingress (data into Azure) is generally free; egress and cross-region traffic are what usually cost money.
- Pricing calculator = estimate the cost of Azure resources you plan to deploy. Cost analysis = see what you actually spent. (The standalone TCO calculator has been retired.)
- Budgets alert you; they do not automatically block spending unless you attach automation.
- Reservations and savings plans trade a one- or three-year commitment for a lower rate; Azure Hybrid Benefit reuses licenses you already own.
- Tags are not inherited by default. Use Azure Policy to enforce or inherit them.
- Deleting a VM can leave billable disks and public IP addresses behind; cleaning up is part of cost control.
